// Image Storage Service - Download and store images permanently in Supabase Storage
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface ImageStorageResult {
  success: boolean;
  permanentUrl?: string;
  errorMessage?: string;
  storagePath?: string;
}

export class ImageStorageService {
  private readonly BUCKET_NAME = 'generated-images';
  private readonly MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
  private readonly ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

  /**
   * Download image from temporary URL and store permanently in Supabase Storage
   */
  async storeImagePermanently(
    temporaryUrl: string, 
    userId: string, 
    prompt: string
  ): Promise<ImageStorageResult> {
    try {
      console.log('📥 Starting permanent image storage:', {
        temporaryUrl: temporaryUrl.substring(0, 50) + '...',
        userId,
        prompt: prompt.substring(0, 50) + '...'
      });

      // Step 1: Download image from temporary URL
      const imageData = await this.downloadImage(temporaryUrl);
      if (!imageData.success) {
        return {
          success: false,
          errorMessage: `Failed to download image: ${imageData.error}`
        };
      }

      // Step 2: Generate unique filename
      const fileName = this.generateFileName(userId, prompt);
      const storagePath = `${userId}/${fileName}`;

      // Step 3: Upload to Supabase Storage
      const uploadResult = await this.uploadToStorage(
        imageData.blob!, 
        storagePath, 
        imageData.contentType!
      );

      if (!uploadResult.success) {
        return {
          success: false,
          errorMessage: `Failed to upload image: ${uploadResult.error}`
        };
      }

      // Step 4: Get permanent public URL
      const permanentUrl = await this.getPublicUrl(storagePath);
      if (!permanentUrl) {
        return {
          success: false,
          errorMessage: 'Failed to generate permanent URL'
        };
      }

      console.log('✅ Image stored permanently:', {
        storagePath,
        permanentUrl: permanentUrl.substring(0, 50) + '...',
        fileSize: imageData.blob!.size,
        contentType: imageData.contentType
      });

      return {
        success: true,
        permanentUrl,
        storagePath
      };

    } catch (error) {
      const errorMessage = `Image storage failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      logger.error('Image storage error:', { error, temporaryUrl, userId });
      
      return {
        success: false,
        errorMessage
      };
    }
  }

  /**
   * Download image from temporary URL
   */
  private async downloadImage(url: string): Promise<{
    success: boolean;
    blob?: Blob;
    contentType?: string;
    error?: string;
  }> {
    try {
      console.log('⬇️ Downloading image from temporary URL...');
      
      const response = await fetch(url, {
        method: 'GET',
        // Add timeout to prevent hanging
        signal: AbortSignal.timeout(30000) // 30 seconds
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const contentType = response.headers.get('content-type') || 'image/png';
      const contentLength = response.headers.get('content-length');
      
      // Validate content type
      if (!this.ALLOWED_TYPES.includes(contentType)) {
        throw new Error(`Unsupported content type: ${contentType}`);
      }

      // Check file size
      if (contentLength && parseInt(contentLength) > this.MAX_FILE_SIZE) {
        throw new Error(`File too large: ${contentLength} bytes`);
      }

      const blob = await response.blob();
      
      // Double-check blob size
      if (blob.size > this.MAX_FILE_SIZE) {
        throw new Error(`File too large: ${blob.size} bytes`);
      }

      console.log('✅ Image downloaded successfully:', {
        size: blob.size,
        type: contentType
      });

      return {
        success: true,
        blob,
        contentType
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown download error';
      console.error('❌ Image download failed:', errorMessage);
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Upload blob to Supabase Storage
   */
  private async uploadToStorage(
    blob: Blob, 
    storagePath: string, 
    contentType: string
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      console.log('⬆️ Uploading to Supabase Storage:', {
        path: storagePath,
        size: blob.size,
        type: contentType
      });

      const { error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(storagePath, blob, {
          contentType,
          upsert: true, // Allow overwriting if file exists
          cacheControl: '31536000' // Cache for 1 year
        });

      if (error) {
        throw error;
      }

      console.log('✅ Upload successful:', storagePath);
      return { success: true };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown upload error';
      console.error('❌ Upload failed:', errorMessage);
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Get permanent public URL for stored image
   */
  private async getPublicUrl(storagePath: string): Promise<string | null> {
    try {
      const { data } = supabase.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(storagePath);

      if (!data?.publicUrl) {
        throw new Error('No public URL returned');
      }

      return data.publicUrl;

    } catch (error) {
      console.error('❌ Failed to get public URL:', error);
      return null;
    }
  }

  /**
   * Generate unique filename for image
   */
  private generateFileName(userId: string, prompt: string): string {
    // Create a safe filename from prompt
    const safePrompt = prompt
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .substring(0, 30); // Limit length

    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    
    return `${safePrompt}-${timestamp}-${randomSuffix}.png`;
  }

  /**
   * Delete image from storage (for cleanup)
   */
  async deleteImage(storagePath: string): Promise<boolean> {
    try {
      const { error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .remove([storagePath]);

      if (error) {
        throw error;
      }

      console.log('🗑️ Image deleted:', storagePath);
      return true;

    } catch (error) {
      console.error('❌ Failed to delete image:', error);
      return false;
    }
  }

  /**
   * Check if storage bucket exists and is accessible
   */
  async verifyStorage(): Promise<boolean> {
    try {
      const { data, error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .list('', { limit: 1 });

      return !error;

    } catch (error) {
      console.error('❌ Storage verification failed:', error);
      return false;
    }
  }
}

// Export singleton instance
export const imageStorageService = new ImageStorageService();
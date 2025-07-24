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
   * Store image permanently using server-side Edge Function (CORS-free)
   * Supports both URL and base64 input with automatic fallback
   */
  async storeImagePermanently(
    imageInput: string, 
    userId: string, 
    prompt: string
  ): Promise<ImageStorageResult> {
    try {
      console.log('📥 Starting server-side permanent image storage:', {
        inputType: imageInput.startsWith('data:') ? 'base64' : 'url',
        userId,
        prompt: prompt.substring(0, 50) + '...'
      });

      // Determine if input is base64 or URL
      const isBase64 = imageInput.startsWith('data:');
      
      // First try: Use provided input (URL or base64)
      const { data, error } = await supabase.functions.invoke('store-image', {
        body: isBase64 ? {
          base64Data: imageInput,
          userId,
          prompt
        } : {
          temporaryUrl: imageInput,
          userId,
          prompt
        }
      });

      if (error) {
        console.error('❌ Edge Function error:', error);
        
        // If URL download failed and we have a URL, try converting to base64 first
        if (!isBase64 && imageInput.startsWith('http')) {
          console.log('🔄 URL storage failed, attempting base64 fallback...');
          
          try {
            const base64Data = await this.convertUrlToBase64(imageInput);
            if (base64Data) {
              return await this.storeImagePermanently(base64Data, userId, prompt);
            }
          } catch (base64Error) {
            console.error('❌ Base64 fallback also failed:', base64Error);
          }
        }
        
        return {
          success: false,
          errorMessage: `Server-side storage failed: ${error.message}`
        };
      }

      if (!data?.success) {
        console.error('❌ Edge Function unsuccessful:', data);
        
        // If URL download failed and we have a URL, try converting to base64 first
        if (!isBase64 && imageInput.startsWith('http') && data?.error?.includes('download')) {
          console.log('🔄 URL storage failed, attempting base64 fallback...');
          
          try {
            const base64Data = await this.convertUrlToBase64(imageInput);
            if (base64Data) {
              return await this.storeImagePermanently(base64Data, userId, prompt);
            }
          } catch (base64Error) {
            console.error('❌ Base64 fallback also failed:', base64Error);
          }
        }
        
        return {
          success: false,
          errorMessage: data?.error || 'Server-side storage failed'
        };
      }

      console.log('✅ Image stored permanently via Edge Function:', {
        storagePath: data.storagePath,
        permanentUrl: data.permanentUrl?.substring(0, 50) + '...',
        fileSize: data.metadata?.fileSize
      });

      return {
        success: true,
        permanentUrl: data.permanentUrl,
        storagePath: data.storagePath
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
   * Convert URL to base64 as fallback when server-side download fails
   */
  private async convertUrlToBase64(url: string): Promise<string | null> {
    try {
      console.log('🔄 Converting URL to base64 as fallback...');
      
      // Use a CORS proxy or handle CORS issues
      const response = await fetch(url, {
        method: 'GET',
        mode: 'cors',
        signal: AbortSignal.timeout(30000)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const blob = await response.blob();
      
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('Failed to convert blob to base64'));
        reader.readAsDataURL(blob);
      });

    } catch (error) {
      console.error('❌ URL to base64 conversion failed:', error);
      return null;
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
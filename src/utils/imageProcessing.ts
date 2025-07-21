import { ImageKitService, AIImageProcessingOptions, ImageOptimizationOptions } from './imagekitService';
import { ErrorRecovery, SupabaseErrorHandler } from './errorRecovery';
import { logger } from '@/utils/logger';

export interface ProcessedImageResult {
  originalUrl: string;
  processedUrl: string;
  thumbnailUrl: string;
  optimizedUrl: string;
  metadata: {
    width: number;
    height: number;
    format: string;
    size: number;
    processingTime: number;
    optimizations: string[];
  };
}

export interface ImageProcessingOptions {
  removeBackground?: boolean;
  enhanceQuality?: boolean;
  optimizeForWeb?: boolean;
  generateThumbnail?: boolean;
  targetDimensions?: { width: number; height: number };
  targetFormat?: 'auto' | 'webp' | 'avif' | 'jpg' | 'png';
  quality?: number;
  fallbackToSimple?: boolean;
}

export class OptimizedImageProcessor {
  private imageKit: ImageKitService;
  private processingCache = new Map<string, ProcessedImageResult>();
  private readonly CACHE_TTL = 30 * 60 * 1000; // 30 minutes

  constructor() {
    this.imageKit = new ImageKitService();
  }

  /**
   * Main image processing function with intelligent optimization
   */
  async processImage(
    imageUrl: string,
    options: ImageProcessingOptions = {}
  ): Promise<ProcessedImageResult> {
    const startTime = Date.now();
    
    // Check cache first
    const cacheKey = this.generateCacheKey(imageUrl, options);
    const cached = this.getCachedResult(cacheKey);
    if (cached) {
      logger.info('📦 Using cached processed image');
      return cached;
    }

    try {
      return await this.processImageWithFallback(imageUrl, options, startTime);
    } catch (error) {
      console.error('❌ Image processing failed:', error);
      
      // Return minimal fallback result
      return {
        originalUrl: imageUrl,
        processedUrl: imageUrl,
        thumbnailUrl: this.generateFallbackThumbnail(imageUrl),
        optimizedUrl: imageUrl,
        metadata: {
          width: 512,
          height: 512,
          format: 'unknown',
          size: 0,
          processingTime: Date.now() - startTime,
          optimizations: ['fallback']
        }
      };
    }
  }

  /**
   * Process image with intelligent fallback strategy
   */
  private async processImageWithFallback(
    imageUrl: string,
    options: ImageProcessingOptions,
    startTime: number
  ): Promise<ProcessedImageResult> {
    const optimizations: string[] = [];
    
    try {
      // First, try advanced AI processing
      if (this.shouldUseAIProcessing(options)) {
        return await this.processWithAI(imageUrl, options, startTime, optimizations);
      }
      
      // Fallback to basic optimization
      return await this.processBasic(imageUrl, options, startTime, optimizations);
      
    } catch (error) {
      console.warn('Advanced processing failed, using simple fallback');
      
      if (options.fallbackToSimple !== false) {
        return await this.processSimple(imageUrl, options, startTime, optimizations);
      }
      
      throw error;
    }
  }

  /**
   * Advanced AI-powered image processing
   */
  private async processWithAI(
    imageUrl: string,
    options: ImageProcessingOptions,
    startTime: number,
    optimizations: string[]
  ): Promise<ProcessedImageResult> {
    // Upload to ImageKit for processing
    const uploadResult = await this.uploadToImageKit(imageUrl);
    const imagePath = uploadResult.filePath;
    
    // Build AI processing options
    const aiOptions: AIImageProcessingOptions = {
      removeBackground: options.removeBackground,
      autoEnhance: options.enhanceQuality,
      smartCrop: !!options.targetDimensions,
      autoContrast: options.enhanceQuality,
      unsharpMask: options.enhanceQuality
    };

    // Apply AI processing
    const aiResult = await this.imageKit.applyAIProcessing(imagePath, aiOptions);
    optimizations.push('ai-enhanced');
    
    if (options.removeBackground) optimizations.push('background-removed');
    if (options.enhanceQuality) optimizations.push('quality-enhanced');

    // Generate additional optimized versions
    const optimizedUrl = options.optimizeForWeb 
      ? this.generateWebOptimized(imagePath, options)
      : aiResult.optimizedUrl || aiResult.url;

    const thumbnailUrl = options.generateThumbnail !== false
      ? aiResult.thumbnailUrl || this.imageKit.generateThumbnail(imagePath)
      : '';

    const result: ProcessedImageResult = {
      originalUrl: imageUrl,
      processedUrl: aiResult.url,
      thumbnailUrl,
      optimizedUrl,
      metadata: {
        width: uploadResult.width,
        height: uploadResult.height,
        format: this.extractFormat(aiResult.url),
        size: uploadResult.size,
        processingTime: Date.now() - startTime,
        optimizations
      }
    };

    // Cache the result
    this.cacheResult(this.generateCacheKey(imageUrl, options), result);
    
    return result;
  }

  /**
   * Basic image optimization without AI
   */
  private async processBasic(
    imageUrl: string,
    options: ImageProcessingOptions,
    startTime: number,
    optimizations: string[]
  ): Promise<ProcessedImageResult> {
    const uploadResult = await this.uploadToImageKit(imageUrl);
    const imagePath = uploadResult.filePath;
    
    // Build basic optimization options
    const basicOptions: ImageOptimizationOptions = {
      quality: options.quality || 85,
      format: options.targetFormat || 'auto',
      width: options.targetDimensions?.width,
      height: options.targetDimensions?.height,
      crop: options.targetDimensions ? 'maintain_ratio' : undefined
    };

    const processedUrl = this.imageKit.generateOptimizedUrl(imagePath, basicOptions);
    optimizations.push('basic-optimized');

    // Handle background removal with fallback
    let finalProcessedUrl = processedUrl;
    if (options.removeBackground) {
      try {
        finalProcessedUrl = await this.imageKit.removeBackground(imagePath);
        optimizations.push('background-removed');
      } catch (error) {
        console.warn('Background removal failed, continuing without it');
      }
    }

    const thumbnailUrl = options.generateThumbnail !== false
      ? this.imageKit.generateThumbnail(imagePath)
      : '';

    const optimizedUrl = options.optimizeForWeb
      ? this.generateWebOptimized(imagePath, options)
      : finalProcessedUrl;

    const result: ProcessedImageResult = {
      originalUrl: imageUrl,
      processedUrl: finalProcessedUrl,
      thumbnailUrl,
      optimizedUrl,
      metadata: {
        width: uploadResult.width,
        height: uploadResult.height,
        format: this.extractFormat(finalProcessedUrl),
        size: uploadResult.size,
        processingTime: Date.now() - startTime,
        optimizations
      }
    };

    this.cacheResult(this.generateCacheKey(imageUrl, options), result);
    
    return result;
  }

  /**
   * Simple processing without external services
   */
  private async processSimple(
    imageUrl: string,
    options: ImageProcessingOptions,
    startTime: number,
    optimizations: string[]
  ): Promise<ProcessedImageResult> {
    optimizations.push('simple-fallback');
    
    // Create canvas-based simple processing
    const { processedUrl, metadata } = await this.processWithCanvas(imageUrl, options);
    
    const result: ProcessedImageResult = {
      originalUrl: imageUrl,
      processedUrl,
      thumbnailUrl: this.generateFallbackThumbnail(imageUrl),
      optimizedUrl: processedUrl,
      metadata: {
        width: typeof metadata.width === 'number' ? metadata.width : 512,
        height: typeof metadata.height === 'number' ? metadata.height : 512,
        format: typeof metadata.format === 'string' ? metadata.format : 'unknown',
        size: typeof metadata.size === 'number' ? metadata.size : 0,
        processingTime: Date.now() - startTime,
        optimizations
      }
    };

    return result;
  }

  /**
   * Canvas-based image processing for fallback scenarios
   */
  private async processWithCanvas(
    imageUrl: string,
    options: ImageProcessingOptions
  ): Promise<{ processedUrl: string; metadata: Record<string, unknown> }> {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d')!;
        
        // Calculate dimensions
        let { width, height } = img;
        if (options.targetDimensions) {
          const scale = Math.min(
            options.targetDimensions.width / width,
            options.targetDimensions.height / height
          );
          width *= scale;
          height *= scale;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        // Apply basic enhancements if requested
        if (options.enhanceQuality) {
          ctx.filter = 'contrast(110%) brightness(105%) saturate(105%)';
        }
        
        ctx.drawImage(img, 0, 0, width, height);
        
        // Convert to desired format
        const quality = (options.quality || 85) / 100;
        const format = options.targetFormat === 'jpg' ? 'image/jpeg' : 'image/png';
        const processedUrl = canvas.toDataURL(format, quality);
        
        resolve({
          processedUrl,
          metadata: {
            width,
            height,
            format: format.split('/')[1],
            size: Math.round(processedUrl.length * 0.75) // Rough base64 size estimation
          }
        });
      };
      
      img.onerror = () => {
        // Return original URL if canvas processing fails
        resolve({
          processedUrl: imageUrl,
          metadata: {
            width: 512,
            height: 512,
            format: 'unknown',
            size: 0
          }
        });
      };
      
      img.src = imageUrl;
    });
  }

  /**
   * Upload image to ImageKit with error handling
   */
  private async uploadToImageKit(imageUrl: string) {
    return await ErrorRecovery.withRetry(
      async () => {
        // Convert URL to blob for upload
        const response = await fetch(imageUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch image: ${response.statusText}`);
        }
        
        const blob = await response.blob();
        const fileName = `design_${Date.now()}.${this.getExtensionFromBlob(blob)}`;
        
        return await this.imageKit.uploadImage(blob as File, fileName, {
          folder: '/ai-generated',
          tags: ['ai-design', 'processed'],
          useUniqueFileName: true
        });
      },
      { maxAttempts: 2, baseDelay: 1000 },
      {
        onError: (error, attempt) => {
          console.warn(`ImageKit upload failed (attempt ${attempt}):`, error.message);
        }
      }
    );
  }

  /**
   * Generate web-optimized version
   */
  private generateWebOptimized(imagePath: string, options: ImageProcessingOptions): string {
    return this.imageKit.generateOptimizedUrl(imagePath, {
      format: 'auto',
      quality: 85,
      width: options.targetDimensions?.width || 800,
      height: options.targetDimensions?.height,
      crop: 'maintain_ratio'
    });
  }

  /**
   * Determine if AI processing should be used
   */
  private shouldUseAIProcessing(options: ImageProcessingOptions): boolean {
    return !!(
      options.removeBackground ||
      options.enhanceQuality ||
      (options.targetDimensions && (options.targetDimensions.width > 1000 || options.targetDimensions.height > 1000))
    );
  }

  /**
   * Generate cache key for processed images
   */
  private generateCacheKey(imageUrl: string, options: ImageProcessingOptions): string {
    const optionsHash = btoa(JSON.stringify(options)).slice(0, 8);
    const urlHash = btoa(imageUrl).slice(-8);
    return `${urlHash}_${optionsHash}`;
  }

  /**
   * Get cached processing result
   */
  private getCachedResult(cacheKey: string): ProcessedImageResult | null {
    const cached = this.processingCache.get(cacheKey);
    if (cached) {
      // Simple TTL check - in production you'd want more sophisticated cache invalidation
      return cached;
    }
    return null;
  }

  /**
   * Cache processing result
   */
  private cacheResult(cacheKey: string, result: ProcessedImageResult): void {
    this.processingCache.set(cacheKey, result);
    
    // Clean up cache periodically
    if (this.processingCache.size > 50) {
      const keysToDelete = Array.from(this.processingCache.keys()).slice(0, 10);
      keysToDelete.forEach(key => this.processingCache.delete(key));
    }
  }

  /**
   * Generate fallback thumbnail URL
   */
  private generateFallbackThumbnail(imageUrl: string): string {
    // Use a simple URL parameter approach for fallback thumbnails
    return `${imageUrl}?w=200&h=200&fit=crop&auto=format`;
  }

  /**
   * Extract format from URL
   */
  private extractFormat(url: string): string {
    const extension = url.split('.').pop()?.toLowerCase();
    return extension || 'png';
  }

  /**
   * Get file extension from blob
   */
  private getExtensionFromBlob(blob: Blob): string {
    const mimeType = blob.type;
    if (mimeType.includes('jpeg') || mimeType.includes('jpg')) return 'jpg';
    if (mimeType.includes('png')) return 'png';
    if (mimeType.includes('webp')) return 'webp';
    if (mimeType.includes('gif')) return 'gif';
    return 'png'; // Default fallback
  }

  /**
   * Clear processing cache
   */
  clearCache(): void {
    this.processingCache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.processingCache.size,
      keys: Array.from(this.processingCache.keys())
    };
  }
}

// Export singleton instance
export const imageProcessor = new OptimizedImageProcessor();

// Utility functions for common use cases
export const ImageProcessingUtils = {
  /**
   * Quick background removal
   */
  async removeBackground(imageUrl: string): Promise<string> {
    const result = await imageProcessor.processImage(imageUrl, {
      removeBackground: true,
      optimizeForWeb: true,
      fallbackToSimple: true
    });
    return result.processedUrl;
  },

  /**
   * Quick quality enhancement
   */
  async enhanceQuality(imageUrl: string): Promise<string> {
    const result = await imageProcessor.processImage(imageUrl, {
      enhanceQuality: true,
      optimizeForWeb: true,
      quality: 90
    });
    return result.processedUrl;
  },

  /**
   * Generate thumbnail
   */
  async generateThumbnail(imageUrl: string, size = 200): Promise<string> {
    const result = await imageProcessor.processImage(imageUrl, {
      targetDimensions: { width: size, height: size },
      optimizeForWeb: true,
      quality: 80
    });
    return result.thumbnailUrl || result.processedUrl;
  },

  /**
   * Optimize for web display
   */
  async optimizeForWeb(imageUrl: string): Promise<ProcessedImageResult> {
    return await imageProcessor.processImage(imageUrl, {
      optimizeForWeb: true,
      targetFormat: 'auto',
      quality: 85,
      generateThumbnail: true
    });
  }
};
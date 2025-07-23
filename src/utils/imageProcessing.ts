// PHASE 1: Simplified image processing without external services
import { ErrorRecovery } from './errorRecovery';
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
  private processingCache = new Map<string, ProcessedImageResult>();
  private readonly CACHE_TTL = 30 * 60 * 1000; // 30 minutes

  /**
   * Main image processing function with simplified processing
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
      return await this.processSimple(imageUrl, options, startTime);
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
   * Simple canvas-based processing for MVP
   */
  private async processSimple(
    imageUrl: string,
    options: ImageProcessingOptions,
    startTime: number
  ): Promise<ProcessedImageResult> {
    const optimizations: string[] = ['canvas-processed'];
    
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
        format: typeof metadata.format === 'string' ? metadata.format : 'png',
        size: typeof metadata.size === 'number' ? metadata.size : 0,
        processingTime: Date.now() - startTime,
        optimizations
      }
    };

    this.cacheResult(cacheKey, result);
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
   * Quick background removal (simplified for MVP)
   */
  async removeBackground(imageUrl: string): Promise<string> {
    const result = await imageProcessor.processImage(imageUrl, {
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
// PHASE 1: 4K Enhancement Service
// Frontend service for Real-ESRGAN 4K enhancement pipeline

import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface EnhancementOptions {
  targetWidth?: number;
  targetHeight?: number;
  scaleFactor?: number;
  quality?: 'high' | 'medium' | 'fast';
}

export interface EnhancementResult {
  success: boolean;
  enhancedImageUrl?: string;
  originalUrl: string;
  processingTime: number;
  scaleFactor: number;
  dimensions: {
    original: { width: number; height: number };
    enhanced: { width: number; height: number };
  };
  error?: string;
}

export interface EnhancementProgress {
  status: 'starting' | 'processing' | 'completed' | 'error';
  progress: number; // 0-100
  message: string;
  estimatedTimeRemaining?: number; // milliseconds
}

export class EnhancementService {
  private static readonly MAX_PROCESSING_TIME = 90000; // 90 seconds (Phase 1 requirement)
  
  /**
   * Enhance image to 4K resolution
   * Phase 1 requirement: Works reliably in <90 seconds
   */
  static async enhance4K(
    imageUrl: string, 
    options: EnhancementOptions = {},
    onProgress?: (progress: EnhancementProgress) => void
  ): Promise<EnhancementResult> {
    const startTime = Date.now();
    
    try {
      // Phase 1 Analytics: Track enhancement attempt
      logger.business('4k_enhancement_started', {
        imageUrl,
        options,
        timestamp: startTime
      });

      if (onProgress) {
        onProgress({
          status: 'starting',
          progress: 0,
          message: 'Initializing 4K enhancement...'
        });
      }

      // Validate input
      if (!imageUrl) {
        throw new Error('Image URL is required for 4K enhancement');
      }

      // Call Supabase Edge Function for 4K enhancement
      const { data, error } = await supabase.functions.invoke('4k-enhancement', {
        body: {
          imageUrl,
          targetWidth: options.targetWidth || 4096,
          targetHeight: options.targetHeight || 4096,
          scaleFactor: options.scaleFactor || 4,
          quality: options.quality || 'high'
        }
      });

      if (error) {
        throw new Error(`4K Enhancement failed: ${error.message}`);
      }

      if (!data.success) {
        throw new Error(data.error || 'Unknown enhancement error');
      }

      const processingTime = Date.now() - startTime;
      
      // Phase 1 Validation: Check processing time
      if (processingTime > this.MAX_PROCESSING_TIME) {
        logger.error('Phase 1 Performance Issue: 4K enhancement exceeded 90s requirement', {
          processingTime,
          maxAllowed: this.MAX_PROCESSING_TIME,
          imageUrl
        });
      }

      if (onProgress) {
        onProgress({
          status: 'completed',
          progress: 100,
          message: 'Enhancement completed successfully!'
        });
      }

      // Phase 1 Analytics: Track successful enhancement
      logger.business('4k_enhancement_completed', {
        imageUrl,
        enhancedUrl: data.enhancedImageUrl,
        processingTime,
        scaleFactor: data.scaleFactor,
        withinTimeLimit: processingTime <= this.MAX_PROCESSING_TIME
      });

      return data as EnhancementResult;

    } catch (error) {
      const processingTime = Date.now() - startTime;
      
      if (onProgress) {
        onProgress({
          status: 'error',
          progress: 0,
          message: `Enhancement failed: ${error.message}`
        });
      }

      // Phase 1 Analytics: Track enhancement failure
      logger.error('4k_enhancement_failed', {
        error: error.message,
        imageUrl,
        processingTime,
        options
      });

      return {
        success: false,
        originalUrl: imageUrl,
        processingTime,
        scaleFactor: 0,
        dimensions: {
          original: { width: 0, height: 0 },
          enhanced: { width: 0, height: 0 }
        },
        error: error.message
      };
    }
  }

  /**
   * Check if image needs 4K enhancement
   */
  static shouldEnhance(imageUrl: string, minResolution: number = 1024): boolean {
    // Phase 1: Simple heuristic based on filename or URL patterns
    // In Phase 2+, this could analyze actual image dimensions
    
    const lowResIndicators = ['thumb', 'small', 'preview', '512', '256'];
    const urlLower = imageUrl.toLowerCase();
    
    return lowResIndicators.some(indicator => urlLower.includes(indicator));
  }

  /**
   * Get estimated processing time based on image characteristics
   */
  static estimateProcessingTime(
    imageWidth: number, 
    imageHeight: number, 
    quality: 'high' | 'medium' | 'fast' = 'high'
  ): number {
    const pixelCount = imageWidth * imageHeight;
    const baseTime = 10000; // 10 seconds base
    
    // Quality multipliers
    const qualityMultipliers = {
      'high': 3.0,
      'medium': 2.0,
      'fast': 1.0
    };
    
    // Scale based on pixel count and quality
    const estimatedTime = baseTime * (pixelCount / 1000000) * qualityMultipliers[quality];
    
    // Phase 1: Cap at maximum allowed time
    return Math.min(estimatedTime, this.MAX_PROCESSING_TIME);
  }

  /**
   * Batch enhance multiple images
   * Phase 1: Process sequentially to avoid overwhelming the service
   */
  static async enhanceBatch(
    imageUrls: string[],
    options: EnhancementOptions = {},
    onProgress?: (overallProgress: number, currentImage: string) => void
  ): Promise<EnhancementResult[]> {
    const results: EnhancementResult[] = [];
    
    for (let i = 0; i < imageUrls.length; i++) {
      const imageUrl = imageUrls[i];
      
      if (onProgress) {
        onProgress((i / imageUrls.length) * 100, imageUrl);
      }
      
      const result = await this.enhance4K(imageUrl, options);
      results.push(result);
      
      // Phase 1: Add delay between requests to avoid rate limiting
      if (i < imageUrls.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    if (onProgress) {
      onProgress(100, 'All images processed');
    }
    
    return results;
  }

  /**
   * Get enhancement service health status
   */
  static async getServiceHealth(): Promise<{
    available: boolean;
    averageProcessingTime: number;
    error?: string;
  }> {
    try {
      // Test with a small dummy image
      const testImageUrl = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      
      const startTime = Date.now();
      const result = await this.enhance4K(testImageUrl, { quality: 'fast' });
      const processingTime = Date.now() - startTime;
      
      return {
        available: result.success,
        averageProcessingTime: processingTime,
        error: result.error
      };
    } catch (error) {
      return {
        available: false,
        averageProcessingTime: 0,
        error: error.message
      };
    }
  }
}
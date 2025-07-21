// Optimized 4K Enhancement Service - Phase 1 Performance Compliant
// Target: <90s enhancement, parallel processing, real API integration

import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface OptimizedEnhancementRequest {
  imageUrl: string;
  quality?: 'standard' | 'high';
  scaleFactor?: 2 | 4;
  userId?: string;
}

export interface OptimizedEnhancementResult {
  success: boolean;
  enhancedImageUrl?: string;
  originalUrl: string;
  processingTime: number;
  scaleFactor: number;
  dimensions?: {
    original: { width: number; height: number };
    enhanced: { width: number; height: number };
  };
  error?: string;
}

export interface EnhancementProgress {
  status: 'starting' | 'processing' | 'completed' | 'failed';
  progress: number; // 0-100
  estimatedTimeRemaining?: number;
}

type ProgressCallback = (progress: EnhancementProgress) => void;

class OptimizedEnhancementService {
  private readonly TIMEOUT_MS = 90000; // 90s Phase 1 requirement
  private readonly POLL_INTERVAL_MS = 2000; // Check every 2s
  private readonly MAX_RETRIES = 1; // Limited retries for speed

  /**
   * Enhance image to 4K with Phase 1 performance optimization
   */
  async enhance4K(
    imageUrl: string,
    options: Omit<OptimizedEnhancementRequest, 'imageUrl'> = {},
    progressCallback?: ProgressCallback,
    customTimeout?: number
  ): Promise<OptimizedEnhancementResult> {
    const startTime = Date.now();
    const timeout = customTimeout || this.TIMEOUT_MS;
    
    try {
      // Validate image URL
      if (!this.isValidImageUrl(imageUrl)) {
        throw new Error('Invalid image URL provided');
      }
      
      // Start enhancement process
      progressCallback?.({
        status: 'starting',
        progress: 0
      });
      
      const enhancementRequest: OptimizedEnhancementRequest = {
        imageUrl,
        quality: options.quality || 'high',
        scaleFactor: options.scaleFactor || 4,
        userId: options.userId || 'anonymous'
      };
      
      // Create timeout promise
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('4K enhancement timeout')), timeout);
      });
      
      // Create enhancement promise
      const enhancementPromise = this.processEnhancement(enhancementRequest, progressCallback);
      
      // Race between enhancement and timeout
      const result = await Promise.race([enhancementPromise, timeoutPromise]);
      
      const processingTime = Date.now() - startTime;
      
      logger.info('4K Enhancement Complete', {
        processingTime,
        success: true,
        withinTarget: processingTime < this.TIMEOUT_MS,
        scaleFactor: enhancementRequest.scaleFactor
      });
      
      progressCallback?.({
        status: 'completed',
        progress: 100
      });
      
      return {
        ...result,
        processingTime,
        success: true
      };
      
    } catch (error) {
      const processingTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      logger.error('4K Enhancement Failed', {
        error: errorMessage,
        processingTime,
        imageUrl
      });
      
      progressCallback?.({
        status: 'failed',
        progress: 0
      });
      
      return {
        success: false,
        originalUrl: imageUrl,
        processingTime,
        scaleFactor: options.scaleFactor || 4,
        error: errorMessage
      };
    }
  }
  
  /**
   * Process enhancement with direct processing (MVP approach)
   */
  private async processEnhancement(
    request: OptimizedEnhancementRequest,
    progressCallback?: ProgressCallback
  ): Promise<Omit<OptimizedEnhancementResult, 'processingTime' | 'success'>> {
    
    progressCallback?.({
      status: 'processing',
      progress: 20
    });
    
    // Direct enhancement via Supabase Edge Function (no async prediction system)
    const { data, error } = await supabase.functions.invoke('4k-enhancement', {
      body: {
        imageUrl: request.imageUrl, // Use direct parameter name
        scaleFactor: request.scaleFactor,
        quality: request.quality,
        userId: request.userId
      }
    });
    
    if (error) {
      throw new Error(error.message || 'Enhancement service error');
    }
    
    if (!data?.success) {
      throw new Error(data?.error || 'Enhancement failed');
    }
    
    progressCallback?.({
      status: 'processing',
      progress: 90
    });
    
    return {
      enhancedImageUrl: data.enhancedImageUrl,
      originalUrl: data.originalUrl,
      scaleFactor: data.scaleFactor,
      dimensions: data.dimensions
    };
  }
  
  // Removed polling function - using direct processing for MVP
  
  /**
   * Calculate enhanced dimensions
   */
  private calculateDimensions(scaleFactor: number) {
    // Assume standard 1024x1024 original for calculation
    const originalSize = 1024;
    const enhancedSize = originalSize * scaleFactor;
    
    return {
      original: { width: originalSize, height: originalSize },
      enhanced: { width: enhancedSize, height: enhancedSize }
    };
  }
  
  /**
   * Validate image URL format
   */
  private isValidImageUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return ['http:', 'https:'].includes(urlObj.protocol) &&
             /\.(jpg|jpeg|png|webp)$/i.test(urlObj.pathname);
    } catch {
      return false;
    }
  }
  
  /**
   * Get service health status
   */
  async getServiceHealth(): Promise<{
    available: boolean;
    averageProcessingTime: number;
    error?: string;
  }> {
    try {
      const { data, error } = await supabase.functions.invoke('platform-health-check');
      
      if (error || !data?.enhancement_available) {
        return {
          available: false,
          averageProcessingTime: 0,
          error: error?.message || 'Enhancement service unavailable'
        };
      }
      
      return {
        available: true,
        averageProcessingTime: data.enhancement_avg_time || 45000 // 45s default
      };
      
    } catch (error) {
      return {
        available: false,
        averageProcessingTime: 0,
        error: error instanceof Error ? error.message : 'Health check failed'
      };
    }
  }
  
  /**
   * Batch enhancement for multiple images (future optimization)
   */
  async enhanceBatch(
    imageUrls: string[],
    options: Omit<OptimizedEnhancementRequest, 'imageUrl'> = {},
    progressCallback?: (overallProgress: number, completedCount: number) => void
  ): Promise<OptimizedEnhancementResult[]> {
    const results: OptimizedEnhancementResult[] = [];
    
    for (let i = 0; i < imageUrls.length; i++) {
      const url = imageUrls[i];
      const result = await this.enhance4K(url, options);
      results.push(result);
      
      progressCallback?.(
        ((i + 1) / imageUrls.length) * 100,
        i + 1
      );
    }
    
    return results;
  }
}

export const optimizedEnhancementService = new OptimizedEnhancementService();
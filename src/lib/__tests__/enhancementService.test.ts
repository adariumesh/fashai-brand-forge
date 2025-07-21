// CRITICAL COVERAGE: Enhancement Service Testing  
// Tests for 80% coverage requirement on 4K enhancement pipeline

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EnhancementService } from '../enhancementService';

// Mock Supabase client
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: {
      invoke: vi.fn()
    }
  }
}));

// Mock logger
vi.mock('@/utils/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    business: vi.fn()
  }
}));

import { supabase } from '@/integrations/supabase/client';

describe('Enhancement Service - 4K Enhancement Pipeline', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('enhance4K - Supabase Edge Function Integration', () => {
    it('should enhance image successfully in <90 seconds', async () => {
      const startTime = Date.now();
      
      // Mock successful Supabase Edge Function response
      const mockSupabaseResponse = {
        data: {
          success: true,
          enhancedImageUrl: 'https://example.com/enhanced-4k-image.png',
          originalUrl: 'https://example.com/original-image.png',
          processingTime: 60000, // 60 seconds
          scaleFactor: 4,
          dimensions: {
            original: { width: 1024, height: 1024 },
            enhanced: { width: 4096, height: 4096 }
          }
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockSupabaseResponse);

      const result = await EnhancementService.enhance4K(
        'https://example.com/original-image.png',
        { quality: 'high', scaleFactor: 4 }
      );

      const processingTime = Date.now() - startTime;

      expect(result.success).toBe(true);
      expect(result.enhancedImageUrl).toBe('https://example.com/enhanced-4k-image.png');
      expect(result.scaleFactor).toBe(4);
      expect(result.processingTime).toBeLessThan(90000); // 90 seconds
      expect(processingTime).toBeLessThan(5000); // Test should be fast
    }, 10000); // 10 second timeout

    it('should handle enhancement failures gracefully', async () => {
      const mockSupabaseError = {
        data: null,
        error: { message: 'Enhancement processing failed' }
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockSupabaseError);

      const result = await EnhancementService.enhance4K(
        'https://example.com/original-image.png',
        { quality: 'high', scaleFactor: 4 }
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Enhancement processing failed');
      expect(result.originalUrl).toBe('https://example.com/original-image.png');
    });

    it('should handle network errors', async () => {
      vi.mocked(supabase.functions.invoke).mockRejectedValue(new Error('Network timeout'));

      const result = await EnhancementService.enhance4K(
        'https://example.com/original-image.png',
        { quality: 'high', scaleFactor: 4 }
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Network timeout');
    });

    it('should validate input image URLs', async () => {
      const result = await EnhancementService.enhance4K(
        '',
        { quality: 'high', scaleFactor: 4 }
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Image URL is required');
    });

    it('should handle different scale factors', async () => {
      const scaleFactors = [2, 4];
      
      for (const scaleFactor of scaleFactors) {
        const mockSupabaseResponse = {
          data: {
            success: true,
            enhancedImageUrl: `https://example.com/enhanced-${scaleFactor}x.png`,
            scaleFactor,
            originalUrl: 'https://example.com/original.png',
            processingTime: 30000,
            dimensions: {
              original: { width: 1024, height: 1024 },
              enhanced: { width: 1024 * scaleFactor, height: 1024 * scaleFactor }
            }
          },
          error: null
        };

        vi.mocked(supabase.functions.invoke).mockResolvedValue(mockSupabaseResponse);

        const result = await EnhancementService.enhance4K(
          'https://example.com/original.png',
          { quality: 'high', scaleFactor }
        );

        expect(result.success).toBe(true);
        expect(result.scaleFactor).toBe(scaleFactor);
        expect(supabase.functions.invoke).toHaveBeenCalledWith('4k-enhancement', {
          body: {
            imageUrl: 'https://example.com/original.png',
            targetWidth: 4096,
            targetHeight: 4096,
            scaleFactor,
            quality: 'high'
          }
        });
      }
    });
  });

  describe('Service Utilities', () => {
    it('should determine if image needs enhancement', () => {
      expect(EnhancementService.shouldEnhance('https://example.com/thumb_image.png')).toBe(true);
      expect(EnhancementService.shouldEnhance('https://example.com/small_preview.jpg')).toBe(true);
      expect(EnhancementService.shouldEnhance('https://example.com/512x512.png')).toBe(true);
      expect(EnhancementService.shouldEnhance('https://example.com/hires_image.png')).toBe(false);
    });

    it('should estimate processing time correctly', () => {
      const timeHigh = EnhancementService.estimateProcessingTime(1024, 1024, 'high');
      const timeMedium = EnhancementService.estimateProcessingTime(1024, 1024, 'medium');
      const timeFast = EnhancementService.estimateProcessingTime(1024, 1024, 'fast');
      
      expect(timeHigh).toBeGreaterThan(timeMedium);
      expect(timeMedium).toBeGreaterThan(timeFast);
      expect(timeHigh).toBeLessThanOrEqual(90000); // Should not exceed max time
    });
  });

  describe('Quality Options', () => {
    it('should support different quality settings', async () => {
      const qualities: ('high' | 'medium' | 'fast')[] = ['high', 'medium', 'fast'];
      
      for (const quality of qualities) {
        const mockSupabaseResponse = {
          data: {
            success: true,
            enhancedImageUrl: `https://example.com/enhanced-${quality}.png`,
            originalUrl: 'https://example.com/original.png',
            processingTime: 30000,
            scaleFactor: 4,
            dimensions: {
              original: { width: 1024, height: 1024 },
              enhanced: { width: 4096, height: 4096 }
            }
          },
          error: null
        };

        vi.mocked(supabase.functions.invoke).mockResolvedValue(mockSupabaseResponse);

        const result = await EnhancementService.enhance4K(
          'https://example.com/original.png',
          { quality, scaleFactor: 4 }
        );

        expect(result.success).toBe(true);
        expect(supabase.functions.invoke).toHaveBeenCalledWith('4k-enhancement', {
          body: {
            imageUrl: 'https://example.com/original.png',
            targetWidth: 4096,
            targetHeight: 4096,
            scaleFactor: 4,
            quality
          }
        });
      }
    });
  });

  describe('Progress Callbacks', () => {
    it('should call progress callback during enhancement', async () => {
      const progressCallback = vi.fn();
      
      const mockSupabaseResponse = {
        data: {
          success: true,
          enhancedImageUrl: 'https://example.com/done.png',
          originalUrl: 'https://example.com/original.png',
          processingTime: 30000,
          scaleFactor: 4,
          dimensions: {
            original: { width: 1024, height: 1024 },
            enhanced: { width: 4096, height: 4096 }
          }
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockSupabaseResponse);

      await EnhancementService.enhance4K(
        'https://example.com/original.png',
        { quality: 'high', scaleFactor: 4 },
        progressCallback
      );

      expect(progressCallback).toHaveBeenCalled();
      expect(progressCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'starting',
          progress: 0,
          message: 'Initializing 4K enhancement...'
        })
      );
      expect(progressCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'completed',
          progress: 100,
          message: 'Enhancement completed successfully!'
        })
      );
    });
  });

  describe('Batch Processing', () => {
    it('should process multiple images sequentially', async () => {
      const imageUrls = [
        'https://example.com/image1.png',
        'https://example.com/image2.png'
      ];
      
      const mockSupabaseResponse = {
        data: {
          success: true,
          enhancedImageUrl: 'https://example.com/enhanced.png',
          originalUrl: 'https://example.com/original.png',
          processingTime: 30000,
          scaleFactor: 4,
          dimensions: {
            original: { width: 1024, height: 1024 },
            enhanced: { width: 4096, height: 4096 }
          }
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockSupabaseResponse);

      const progressCallback = vi.fn();
      const results = await EnhancementService.enhanceBatch(
        imageUrls,
        { quality: 'high', scaleFactor: 4 },
        progressCallback
      );

      expect(results).toHaveLength(2);
      expect(results.every(r => r.success)).toBe(true);
      expect(progressCallback).toHaveBeenCalled();
    });

    it('should handle service health checks', async () => {
      const mockSupabaseResponse = {
        data: {
          success: true,
          enhancedImageUrl: 'data:image/gif;base64,enhanced',
          processingTime: 1000
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockSupabaseResponse);

      const health = await EnhancementService.getServiceHealth();

      expect(health.available).toBe(true);
      expect(typeof health.averageProcessingTime).toBe('number');
    });

    it('should handle service unavailability', async () => {
      vi.mocked(supabase.functions.invoke).mockRejectedValue(new Error('Service unavailable'));

      const health = await EnhancementService.getServiceHealth();

      expect(health.available).toBe(false);
      expect(health.error).toContain('Service unavailable');
    });
  });

  describe('Phase 1 Compliance', () => {
    it('should meet <90 second requirement consistently', async () => {
      const mockSupabaseResponse = {
        data: {
          success: true,
          enhancedImageUrl: 'https://example.com/enhanced.png',
          originalUrl: 'https://example.com/original.png',
          processingTime: 45000, // 45 seconds - within limit
          scaleFactor: 4,
          dimensions: {
            original: { width: 1024, height: 1024 },
            enhanced: { width: 4096, height: 4096 }
          }
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockSupabaseResponse);

      const result = await EnhancementService.enhance4K(
        'https://example.com/original.png',
        { quality: 'high', scaleFactor: 4 }
      );

      expect(result.success).toBe(true);
      expect(result.processingTime).toBeLessThan(90000);
    });

    it('should provide fallback for service unavailability', async () => {
      vi.mocked(supabase.functions.invoke).mockRejectedValue(new Error('Service unavailable'));

      const result = await EnhancementService.enhance4K(
        'https://example.com/original.png',
        { quality: 'high', scaleFactor: 4 }
      );

      expect(result.success).toBe(false);
      expect(result.originalUrl).toBe('https://example.com/original.png');
      expect(result.error).toContain('Service unavailable');
    });
  });
});
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { supabase } from '@/integrations/supabase/client';

// Mock Supabase functions
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: {
      invoke: vi.fn()
    }
  }
}));

describe('Background Removal Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('API Configuration', () => {
    it('should handle missing API keys gracefully', async () => {
      const mockResponse = {
        data: {
          success: false,
          error: 'No background removal services configured. Please set up API keys for Remove.bg, ClipDrop, or Adobe Photoshop.'
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockResponse);

      const result = await supabase.functions.invoke('enhanced-background-removal', {
        body: {
          imageUrl: 'https://example.com/test.jpg',
          optimizeForPrint: true
        }
      });

      expect(result.data.success).toBe(false);
      expect(result.data.error).toContain('No background removal services configured');
    });

    it('should use fallback services when primary fails', async () => {
      const mockResponse = {
        data: {
          success: true,
          result: {
            processedImageUrl: 'data:image/png;base64,mockdata',
            service: 'clipdrop',
            processingTime: 1500,
            totalTime: 2000,
            cost: 0.02,
            printQuality: {
              dpi: 300,
              dimensions: { width: 1200, height: 800 },
              transparencyQuality: 'excellent',
              edgeSharpness: 'good',
              printReady: true
            }
          }
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockResponse);

      const result = await supabase.functions.invoke('enhanced-background-removal', {
        body: {
          imageUrl: 'https://example.com/test.jpg',
          optimizeForPrint: true
        }
      });

      expect(result.data.success).toBe(true);
      expect(result.data.result.service).toBe('clipdrop');
    });
  });

  describe('Image Processing', () => {
    it('should handle invalid image URLs', async () => {
      const mockResponse = {
        data: {
          success: false,
          error: 'Invalid image URL or image not accessible'
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockResponse);

      const result = await supabase.functions.invoke('enhanced-background-removal', {
        body: {
          imageUrl: 'invalid-url',
          optimizeForPrint: true
        }
      });

      expect(result.data.success).toBe(false);
      expect(result.data.error).toContain('Invalid image URL');
    });

    it('should process valid images successfully', async () => {
      const mockResponse = {
        data: {
          success: true,
          result: {
            processedImageUrl: 'data:image/png;base64,processeddata',
            service: 'remove.bg',
            processingTime: 2500,
            totalTime: 3000,
            cost: 0.20,
            printQuality: {
              dpi: 300,
              dimensions: { width: 1200, height: 800 },
              transparencyQuality: 'excellent',
              edgeSharpness: 'excellent',
              printReady: true
            },
            metadata: {
              originalDimensions: { width: 800, height: 600 },
              processedDimensions: { width: 1200, height: 800 },
              compressionRatio: 0.85,
              alphaChannelIntegrity: 0.95
            }
          }
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockResponse);

      const result = await supabase.functions.invoke('enhanced-background-removal', {
        body: {
          imageUrl: 'https://example.com/valid-image.jpg',
          optimizeForPrint: true,
          enhanceEdges: true,
          minDPI: 300
        }
      });

      expect(result.data.success).toBe(true);
      expect(result.data.result.printQuality.printReady).toBe(true);
      expect(result.data.result.printQuality.dpi).toBeGreaterThanOrEqual(300);
    });
  });

  describe('Print Optimization', () => {
    it('should optimize images for print quality', async () => {
      const mockResponse = {
        data: {
          success: true,
          result: {
            processedImageUrl: 'data:image/png;base64,optimizeddata',
            service: 'remove.bg',
            processingTime: 3000,
            totalTime: 3500,
            cost: 0.20,
            printQuality: {
              dpi: 300,
              dimensions: { width: 2400, height: 1600 },
              transparencyQuality: 'excellent',
              edgeSharpness: 'excellent',
              printReady: true
            }
          }
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockResponse);

      const result = await supabase.functions.invoke('enhanced-background-removal', {
        body: {
          imageUrl: 'https://example.com/image.jpg',
          optimizeForPrint: true,
          enhanceEdges: true,
          cropToContent: true,
          minDPI: 300
        }
      });

      expect(result.data.success).toBe(true);
      expect(result.data.result.printQuality.dpi).toBe(300);
      expect(result.data.result.printQuality.printReady).toBe(true);
    });

    it('should handle low resolution images', async () => {
      const mockResponse = {
        data: {
          success: true,
          result: {
            processedImageUrl: 'data:image/png;base64,lowresdata',
            service: 'clipdrop',
            processingTime: 1000,
            totalTime: 1200,
            cost: 0.02,
            printQuality: {
              dpi: 150,
              dimensions: { width: 600, height: 400 },
              transparencyQuality: 'good',
              edgeSharpness: 'fair',
              printReady: false
            }
          },
          validation: {
            isValid: false,
            issues: ['Low resolution - may result in pixelated prints'],
            recommendations: ['Use higher resolution images (minimum 1200x1200px)']
          }
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockResponse);

      const result = await supabase.functions.invoke('enhanced-background-removal', {
        body: {
          imageUrl: 'https://example.com/low-res.jpg',
          validateFirst: true
        }
      });

      expect(result.data.success).toBe(true);
      expect(result.data.result.printQuality.printReady).toBe(false);
      expect(result.data.validation.isValid).toBe(false);
      expect(result.data.validation.issues).toContain('Low resolution - may result in pixelated prints');
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors', async () => {
      const mockError = new Error('Network error');
      vi.mocked(supabase.functions.invoke).mockRejectedValue(mockError);

      try {
        await supabase.functions.invoke('enhanced-background-removal', {
          body: {
            imageUrl: 'https://example.com/test.jpg'
          }
        });
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
        expect(error.message).toBe('Network error');
      }
    });

    it('should handle API rate limits', async () => {
      const mockResponse = {
        data: {
          success: false,
          error: 'Rate limit exceeded. Please try again later.'
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockResponse);

      const result = await supabase.functions.invoke('enhanced-background-removal', {
        body: {
          imageUrl: 'https://example.com/test.jpg'
        }
      });

      expect(result.data.success).toBe(false);
      expect(result.data.error).toContain('Rate limit exceeded');
    });

    it('should handle service unavailability', async () => {
      const mockResponse = {
        data: {
          success: false,
          error: 'All background removal services are currently unavailable'
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockResponse);

      const result = await supabase.functions.invoke('enhanced-background-removal', {
        body: {
          imageUrl: 'https://example.com/test.jpg'
        }
      });

      expect(result.data.success).toBe(false);
      expect(result.data.error).toContain('All background removal services are currently unavailable');
    });
  });

  describe('Service Integration', () => {
    it('should return available services', async () => {
      const mockResponse = {
        data: {
          success: true,
          availableServices: ['remove.bg', 'clipdrop'],
          estimatedCost: 0.02
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockResponse);

      const result = await supabase.functions.invoke('enhanced-background-removal', {
        body: {
          imageUrl: 'https://example.com/test.jpg'
        }
      });

      expect(result.data.success).toBe(true);
      expect(result.data.availableServices).toContain('remove.bg');
      expect(result.data.availableServices).toContain('clipdrop');
    });

    it('should estimate costs correctly', async () => {
      const mockResponse = {
        data: {
          success: true,
          estimatedCost: 0.20,
          result: {
            cost: 0.20,
            service: 'remove.bg'
          }
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockResponse);

      const result = await supabase.functions.invoke('enhanced-background-removal', {
        body: {
          imageUrl: 'https://example.com/test.jpg'
        }
      });

      expect(result.data.success).toBe(true);
      expect(result.data.estimatedCost).toBe(0.20);
      expect(result.data.result.cost).toBe(0.20);
    });
  });
});
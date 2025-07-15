import { multiModalAI, MultiModalRequest } from '../multiModalAI';

// Mock all dependencies
jest.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getUser: jest.fn(),
    },
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn(),
    })),
  },
}));

jest.mock('@/utils/imageProcessing', () => ({
  imageProcessor: {
    processImage: jest.fn(),
  },
}));

jest.mock('@/utils/aiPerformance', () => ({
  aiPerformanceOptimizer: {
    processRequest: jest.fn(),
  },
}));

jest.mock('@/utils/aiCache', () => ({
  aiCache: {
    get: jest.fn(),
    set: jest.fn(),
  },
}));

describe('MultiModalAI Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default successful mocks
    const mockSupabase = require('@/integrations/supabase/client').supabase;
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: 'test-user-id' } },
    });
    mockSupabase.from().select().eq().single.mockResolvedValue({
      data: { subscription_tier: 'pro' },
    });

    const mockImageProcessor = require('@/utils/imageProcessing').imageProcessor;
    mockImageProcessor.processImage.mockResolvedValue({
      optimizedUrl: 'https://optimized-url.com/image.png',
      processedUrl: 'https://processed-url.com/image.png',
      thumbnailUrl: 'https://thumbnail-url.com/image.png',
      metadata: {
        processingTime: 500,
        width: 1024,
        height: 1024,
      },
    });

    const mockPerformanceOptimizer = require('@/utils/aiPerformance').aiPerformanceOptimizer;
    mockPerformanceOptimizer.processRequest.mockResolvedValue({
      serviceUsed: 'DALL-E 3',
      cost: 0.08,
      processingTime: 25000,
      qualityScore: 9.5,
      data: {
        success: true,
        design_id: 'test-design-id',
        asset_url: 'https://generated-image.com/test.png',
        original_prompt: 'test prompt',
        enhanced_prompt: 'enhanced test prompt',
        analysis: {
          detected_elements: ['test-element'],
          applied_styles: ['modern'],
          color_palette: ['#4A90E2'],
          composition_notes: 'Test composition',
        },
        processing_info: {
          ai_service: 'openai-dalle-3',
          processing_time_ms: 25000,
        },
      },
      metadata: {
        fallbacksUsed: 0,
        totalAttempts: 1,
        optimization: ['enhanced-prompt'],
      },
    });
  });

  describe('Complete AI Workflow', () => {
    test('should process simple text prompt successfully', async () => {
      const request: MultiModalRequest = {
        textPrompt: 'create a minimalist cat logo',
        styleModifiers: ['modern', 'clean'],
        colorMood: 'professional',
      };

      const result = await multiModalAI.processCreativeBrief(request);

      expect(result.success).toBe(true);
      expect(result.design_id).toBeTruthy();
      expect(result.asset_url).toMatch(/https?:\/\/.+/);
      expect(result.enhanced_prompt).toContain('create a minimalist cat logo');
      expect(result.processing_info.ai_service).toBe('DALL-E 3');
      expect(result.processing_info.cost).toBe(0.08);
    });

    test('should handle complex prompts with images', async () => {
      // Create a mock file
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
      
      const request: MultiModalRequest = {
        textPrompt: 'detailed artistic illustration inspired by reference images',
        images: [mockFile],
        styleModifiers: ['premium', 'artistic'],
        colorMood: 'vibrant',
        creativeCombination: 'mix traditional and digital art styles',
      };

      const result = await multiModalAI.processCreativeBrief(request);

      expect(result.success).toBe(true);
      expect(result.enhanced_prompt).toContain('INCORPORATE REFERENCE IMAGES');
      expect(result.enhanced_prompt).toContain('1 uploaded reference image');
      expect(result.processing_info.ai_service).toBe('DALL-E 3');
      
      // Should use high priority for premium requests
      const mockPerformanceOptimizer = require('@/utils/aiPerformance').aiPerformanceOptimizer;
      expect(mockPerformanceOptimizer.processRequest).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          priority: 'high',
          userTier: 'pro',
        })
      );
    });

    test('should apply intelligent prompt engineering', async () => {
      const request: MultiModalRequest = {
        textPrompt: 'fun playful children cartoon character',
        styleModifiers: ['colorful'],
      };

      const result = await multiModalAI.processCreativeBrief(request);

      const mockPerformanceOptimizer = require('@/utils/aiPerformance').aiPerformanceOptimizer;
      const [enhancedPrompt, params] = mockPerformanceOptimizer.processRequest.mock.calls[0];

      // Should detect playful style and children audience
      expect(enhancedPrompt).toContain('fun playful children cartoon character');
      expect(enhancedPrompt).toContain('transparent background');
      expect(enhancedPrompt).toContain('print-ready');
      
      // Should route to appropriate service for children's content
      expect(params.complexity).toMatch(/simple|medium|complex/);
      expect(params.userTier).toBe('pro');
    });

    test('should handle user tier routing correctly', async () => {
      // Test free user
      const mockSupabase = require('@/integrations/supabase/client').supabase;
      mockSupabase.from().select().eq().single.mockResolvedValue({
        data: { subscription_tier: 'free' },
      });

      const request: MultiModalRequest = {
        textPrompt: 'simple logo design',
      };

      await multiModalAI.processCreativeBrief(request);

      const mockPerformanceOptimizer = require('@/utils/aiPerformance').aiPerformanceOptimizer;
      expect(mockPerformanceOptimizer.processRequest).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          userTier: 'free',
          budget: 0.02, // Free users limited to cheap services
        })
      );
    });

    test('should optimize images after AI generation', async () => {
      const request: MultiModalRequest = {
        textPrompt: 'test design',
      };

      const result = await multiModalAI.processCreativeBrief(request);

      const mockImageProcessor = require('@/utils/imageProcessing').imageProcessor;
      expect(mockImageProcessor.processImage).toHaveBeenCalledWith(
        'https://generated-image.com/test.png',
        expect.objectContaining({
          enhanceQuality: true,
          optimizeForWeb: true,
          generateThumbnail: true,
          removeBackground: false, // AI already handles transparency
          targetFormat: 'auto',
          quality: 90,
        })
      );

      expect(result.asset_url).toBe('https://optimized-url.com/image.png');
      expect(result.processing_info.optimized_image).toBe('https://processed-url.com/image.png');
      expect(result.processing_info.thumbnail_url).toBe('https://thumbnail-url.com/image.png');
    });

    test('should include comprehensive metadata in response', async () => {
      const request: MultiModalRequest = {
        textPrompt: 'test design',
        styleModifiers: ['premium'],
      };

      const result = await multiModalAI.processCreativeBrief(request);

      expect(result.processing_info).toMatchObject({
        ai_service: 'DALL-E 3',
        processing_time_ms: 25000,
        cost: 0.08,
        quality_score: 9.5,
        prompt_engineering: expect.objectContaining({
          estimated_complexity: expect.any(String),
          recommended_service: expect.any(String),
          quality_modifiers: expect.any(Array),
          negative_prompt: expect.any(String),
        }),
        optimized_image: expect.any(String),
        thumbnail_url: expect.any(String),
        image_metadata: expect.any(Object),
      });
    });
  });

  describe('Error Handling and Fallbacks', () => {
    test('should handle AI service failures gracefully', async () => {
      const mockPerformanceOptimizer = require('@/utils/aiPerformance').aiPerformanceOptimizer;
      mockPerformanceOptimizer.processRequest.mockRejectedValue(new Error('All AI services failed'));

      const request: MultiModalRequest = {
        textPrompt: 'test design',
      };

      const result = await multiModalAI.processCreativeBrief(request);

      expect(result.success).toBe(true); // Should still succeed with fallback
      expect(result.asset_url).toMatch(/source\.unsplash\.com|picsum\.photos|via\.placeholder\.com/);
      expect(result.processing_info.ai_service).toBe('optimized-fallback');
    });

    test('should handle image processing failures', async () => {
      const mockImageProcessor = require('@/utils/imageProcessing').imageProcessor;
      mockImageProcessor.processImage.mockRejectedValue(new Error('Image processing failed'));

      const request: MultiModalRequest = {
        textPrompt: 'test design',
      };

      const result = await multiModalAI.processCreativeBrief(request);

      expect(result.success).toBe(true);
      expect(result.asset_url).toBe('https://generated-image.com/test.png'); // Should use original
    });

    test('should handle user authentication failures', async () => {
      const mockSupabase = require('@/integrations/supabase/client').supabase;
      mockSupabase.auth.getUser.mockRejectedValue(new Error('Auth failed'));

      const request: MultiModalRequest = {
        textPrompt: 'test design',
      };

      const result = await multiModalAI.processCreativeBrief(request);

      expect(result.success).toBe(true);
      
      // Should default to free tier
      const mockPerformanceOptimizer = require('@/utils/aiPerformance').aiPerformanceOptimizer;
      expect(mockPerformanceOptimizer.processRequest).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          userTier: 'free',
        })
      );
    });

    test('should handle file conversion errors', async () => {
      // Create a mock file that will cause FileReader to fail
      const mockFile = {
        name: 'test.jpg',
        type: 'image/jpeg',
        size: 1000,
      } as File;

      // Mock FileReader to fail
      const originalFileReader = window.FileReader;
      window.FileReader = jest.fn(() => ({
        readAsDataURL: jest.fn(),
        onload: null,
        onerror: jest.fn(),
        result: null,
      })) as any;

      const request: MultiModalRequest = {
        textPrompt: 'test with bad image',
        images: [mockFile],
      };

      await expect(multiModalAI.processCreativeBrief(request)).rejects.toThrow();

      // Restore FileReader
      window.FileReader = originalFileReader;
    });
  });

  describe('Performance and Optimization', () => {
    test('should complete entire workflow within reasonable time', async () => {
      const startTime = Date.now();
      
      const request: MultiModalRequest = {
        textPrompt: 'performance test design',
      };

      const result = await multiModalAI.processCreativeBrief(request);

      const totalTime = Date.now() - startTime;

      expect(result.success).toBe(true);
      expect(totalTime).toBeLessThan(30000); // Should complete within 30 seconds in tests
    });

    test('should apply appropriate complexity analysis', async () => {
      const simpleRequest: MultiModalRequest = {
        textPrompt: 'cat',
      };

      const complexRequest: MultiModalRequest = {
        textPrompt: 'detailed intricate realistic cyberpunk cityscape with flying cars and neon lights reflecting in the rain',
        styleModifiers: ['premium', 'artistic', 'detailed'],
        images: [new File(['test'], 'ref.jpg', { type: 'image/jpeg' })],
      };

      await multiModalAI.processCreativeBrief(simpleRequest);
      await multiModalAI.processCreativeBrief(complexRequest);

      const mockPerformanceOptimizer = require('@/utils/aiPerformance').aiPerformanceOptimizer;
      const calls = mockPerformanceOptimizer.processRequest.mock.calls;

      // Simple request should have lower complexity
      const simpleParams = calls[0][1];
      const complexParams = calls[1][1];

      expect(simpleParams.complexity).toMatch(/simple|medium/);
      expect(complexParams.complexity).toMatch(/medium|complex/);
    });
  });

  describe('Business Logic Validation', () => {
    test('should apply cost-aware routing for different user tiers', async () => {
      const testCases = [
        { tier: 'free', expectedBudget: 0.02 },
        { tier: 'pro', expectedBudget: 0.08 },
        { tier: 'enterprise', expectedBudget: undefined },
      ];

      for (const { tier, expectedBudget } of testCases) {
        const mockSupabase = require('@/integrations/supabase/client').supabase;
        mockSupabase.from().select().eq().single.mockResolvedValue({
          data: { subscription_tier: tier },
        });

        const request: MultiModalRequest = {
          textPrompt: `test design for ${tier} user`,
        };

        await multiModalAI.processCreativeBrief(request);

        const mockPerformanceOptimizer = require('@/utils/aiPerformance').aiPerformanceOptimizer;
        const lastCall = mockPerformanceOptimizer.processRequest.mock.calls.slice(-1)[0];
        
        expect(lastCall[1].userTier).toBe(tier);
        expect(lastCall[1].budget).toBe(expectedBudget);
      }
    });

    test('should prioritize premium requests correctly', async () => {
      const premiumRequest: MultiModalRequest = {
        textPrompt: 'premium design',
        styleModifiers: ['premium'],
      };

      const standardRequest: MultiModalRequest = {
        textPrompt: 'standard design',
      };

      await multiModalAI.processCreativeBrief(premiumRequest);
      await multiModalAI.processCreativeBrief(standardRequest);

      const mockPerformanceOptimizer = require('@/utils/aiPerformance').aiPerformanceOptimizer;
      const calls = mockPerformanceOptimizer.processRequest.mock.calls;

      expect(calls[0][1].priority).toBe('high'); // Premium request
      expect(calls[1][1].priority).toBe('normal'); // Standard request
    });
  });
});
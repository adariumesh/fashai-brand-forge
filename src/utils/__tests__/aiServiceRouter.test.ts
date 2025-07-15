import { aiServiceRouter, AIServiceUtils, AIRequest } from '../aiServiceRouter';

// Mock Supabase
jest.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: {
      invoke: jest.fn(),
    },
  },
}));

// Mock error recovery
jest.mock('../errorRecovery', () => ({
  SupabaseErrorHandler: {
    withSupabaseRetry: jest.fn((fn) => fn()),
  },
}));

describe('AIServiceRouter', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Service Configuration', () => {
    test('should initialize with correct default services', () => {
      const stats = aiServiceRouter.getServiceStats();
      
      expect(stats).toHaveProperty('dalle3');
      expect(stats).toHaveProperty('quick');
      expect(stats).toHaveProperty('bg-removal');
      expect(stats).toHaveProperty('fallback');
      
      // Verify service properties
      expect(stats.dalle3.costPerRequest).toBe(0.08);
      expect(stats.quick.costPerRequest).toBe(0.02);
      expect(stats.fallback.costPerRequest).toBe(0);
    });

    test('should have proper service capabilities', () => {
      const stats = aiServiceRouter.getServiceStats();
      
      expect(stats.dalle3.qualityScore).toBe(9.5);
      expect(stats.quick.qualityScore).toBe(7.0);
      expect(stats['bg-removal'].qualityScore).toBe(8.5);
    });
  });

  describe('Service Routing Logic', () => {
    test('should route high-priority requests to best quality service', async () => {
      const mockRequest: AIRequest = {
        type: 'text-to-image',
        complexity: 'complex',
        priority: 'high',
        qualityRequirement: 9,
        userTier: 'enterprise',
      };

      const mockResponse = {
        success: true,
        asset_url: 'test-url',
        design_id: 'test-id',
      };

      const mockInvoke = require('@/integrations/supabase/client').supabase.functions.invoke;
      mockInvoke.mockResolvedValue({ data: mockResponse, error: null });

      const result = await aiServiceRouter.routeRequest(mockRequest);

      expect(result.serviceUsed).toMatch(/DALL-E 3|Quick Generate|Enhanced Background Removal/);
      expect(result.data).toEqual(mockResponse);
      expect(result.cost).toBeGreaterThanOrEqual(0);
    });

    test('should route free tier users to cheap services', async () => {
      const mockRequest: AIRequest = {
        type: 'text-to-image',
        complexity: 'simple',
        priority: 'low',
        qualityRequirement: 6,
        userTier: 'free',
        budget: 0.02,
      };

      const mockResponse = {
        success: true,
        asset_url: 'test-url',
        design_id: 'test-id',
      };

      const mockInvoke = require('@/integrations/supabase/client').supabase.functions.invoke;
      mockInvoke.mockResolvedValue({ data: mockResponse, error: null });

      const result = await aiServiceRouter.routeRequest(mockRequest);

      // Should use cheap service for free users
      expect(result.cost).toBeLessThanOrEqual(0.02);
    });

    test('should handle service failures with fallback', async () => {
      const mockRequest: AIRequest = {
        type: 'text-to-image',
        complexity: 'medium',
        priority: 'normal',
      };

      const mockInvoke = require('@/integrations/supabase/client').supabase.functions.invoke;
      
      // First service fails, fallback succeeds
      mockInvoke
        .mockRejectedValueOnce(new Error('Service unavailable'))
        .mockResolvedValue({
          data: {
            success: true,
            asset_url: 'fallback-url',
            design_id: 'fallback-id',
          },
          error: null,
        });

      const result = await aiServiceRouter.routeRequest(mockRequest);

      expect(result.metadata.fallbacksUsed).toBeGreaterThan(0);
      expect(result.data.asset_url).toBe('fallback-url');
    });

    test('should use local fallback when all services fail', async () => {
      const mockRequest: AIRequest = {
        type: 'text-to-image',
        complexity: 'simple',
        priority: 'low',
      };

      const mockInvoke = require('@/integrations/supabase/client').supabase.functions.invoke;
      mockInvoke.mockRejectedValue(new Error('All services down'));

      const result = await aiServiceRouter.routeRequest(mockRequest);

      expect(result.serviceUsed).toBe('Local Fallback');
      expect(result.cost).toBe(0);
      expect(result.data.success).toBe(true);
      expect(result.data.asset_url).toMatch(/source\.unsplash\.com/);
    });
  });

  describe('Request Body Building', () => {
    test('should build correct request body', async () => {
      const mockRequest: AIRequest = {
        type: 'text-to-image',
        complexity: 'medium',
        priority: 'normal',
        qualityRequirement: 8,
        userTier: 'pro',
      };

      const mockInvoke = require('@/integrations/supabase/client').supabase.functions.invoke;
      mockInvoke.mockResolvedValue({
        data: { success: true, asset_url: 'test' },
        error: null,
      });

      await aiServiceRouter.routeRequest(mockRequest);

      expect(mockInvoke).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: expect.objectContaining({
            request_type: 'text-to-image',
            complexity: 'medium',
            priority: 'normal',
            quality_requirement: 8,
            user_tier: 'pro',
          }),
        })
      );
    });
  });

  describe('Load Balancing', () => {
    test('should track concurrent requests correctly', async () => {
      const mockRequest: AIRequest = {
        type: 'text-to-image',
        complexity: 'simple',
        priority: 'normal',
      };

      const mockInvoke = require('@/integrations/supabase/client').supabase.functions.invoke;
      mockInvoke.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => 
          resolve({ data: { success: true, asset_url: 'test' }, error: null }), 100)
        )
      );

      // Start multiple concurrent requests
      const promises = Array(5).fill(null).map(() => 
        aiServiceRouter.routeRequest(mockRequest)
      );

      await Promise.all(promises);

      // Should have handled concurrent requests without issues
      expect(mockInvoke).toHaveBeenCalledTimes(5);
    });
  });
});

describe('AIServiceUtils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateImage', () => {
    test('should call router with correct parameters', async () => {
      const mockRouteRequest = jest.spyOn(aiServiceRouter, 'routeRequest');
      mockRouteRequest.mockResolvedValue({
        serviceUsed: 'test-service',
        cost: 0.05,
        processingTime: 1000,
        qualityScore: 8,
        data: { success: true },
        metadata: { fallbacksUsed: 0, totalAttempts: 1, optimization: [] },
      });

      await AIServiceUtils.generateImage('test prompt', {
        complexity: 'complex',
        priority: 'high',
        userTier: 'pro',
      });

      expect(mockRouteRequest).toHaveBeenCalledWith({
        type: 'text-to-image',
        complexity: 'complex',
        priority: 'high',
        qualityRequirement: 7,
        userTier: 'pro',
      });

      mockRouteRequest.mockRestore();
    });
  });

  describe('removeBackground', () => {
    test('should call router with background-removal type', async () => {
      const mockRouteRequest = jest.spyOn(aiServiceRouter, 'routeRequest');
      mockRouteRequest.mockResolvedValue({
        serviceUsed: 'bg-removal',
        cost: 0.01,
        processingTime: 500,
        qualityScore: 8.5,
        data: { success: true },
        metadata: { fallbacksUsed: 0, totalAttempts: 1, optimization: [] },
      });

      await AIServiceUtils.removeBackground('test-image-url');

      expect(mockRouteRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'background-removal',
          complexity: 'simple',
          priority: 'normal',
          originalUrl: 'test-image-url',
        })
      );

      mockRouteRequest.mockRestore();
    });
  });

  describe('quickGenerate', () => {
    test('should prioritize speed over quality for free users', async () => {
      const mockRouteRequest = jest.spyOn(aiServiceRouter, 'routeRequest');
      mockRouteRequest.mockResolvedValue({
        serviceUsed: 'quick-service',
        cost: 0.02,
        processingTime: 800,
        qualityScore: 6,
        data: { success: true },
        metadata: { fallbacksUsed: 0, totalAttempts: 1, optimization: [] },
      });

      await AIServiceUtils.quickGenerate('test prompt', 'free');

      expect(mockRouteRequest).toHaveBeenCalledWith({
        type: 'text-to-image',
        complexity: 'simple',
        priority: 'normal',
        qualityRequirement: 6,
        userTier: 'free',
        budget: 0.02,
      });

      mockRouteRequest.mockRestore();
    });
  });

  describe('highQualityGenerate', () => {
    test('should prioritize quality for premium users', async () => {
      const mockRouteRequest = jest.spyOn(aiServiceRouter, 'routeRequest');
      mockRouteRequest.mockResolvedValue({
        serviceUsed: 'dalle3',
        cost: 0.08,
        processingTime: 2500,
        qualityScore: 9.5,
        data: { success: true },
        metadata: { fallbacksUsed: 0, totalAttempts: 1, optimization: [] },
      });

      await AIServiceUtils.highQualityGenerate('test prompt', 'enterprise');

      expect(mockRouteRequest).toHaveBeenCalledWith({
        type: 'text-to-image',
        complexity: 'complex',
        priority: 'high',
        qualityRequirement: 9,
        userTier: 'enterprise',
      });

      mockRouteRequest.mockRestore();
    });
  });
});

describe('Error Handling', () => {
  test('should handle API configuration errors gracefully', async () => {
    const mockRequest: AIRequest = {
      type: 'text-to-image',
      complexity: 'simple',
      priority: 'normal',
    };

    const mockInvoke = require('@/integrations/supabase/client').supabase.functions.invoke;
    mockInvoke.mockRejectedValue(new Error('API key not configured'));

    // Should fallback to local generation
    const result = await aiServiceRouter.routeRequest(mockRequest);

    expect(result.serviceUsed).toBe('Local Fallback');
    expect(result.cost).toBe(0);
  });

  test('should handle timeout errors with exponential backoff simulation', async () => {
    const mockRequest: AIRequest = {
      type: 'text-to-image',
      complexity: 'medium',
      priority: 'normal',
    };

    const mockInvoke = require('@/integrations/supabase/client').supabase.functions.invoke;
    mockInvoke
      .mockRejectedValueOnce(new Error('Request timeout'))
      .mockResolvedValue({
        data: { success: true, asset_url: 'retry-success' },
        error: null,
      });

    const result = await aiServiceRouter.routeRequest(mockRequest);

    expect(result.data.asset_url).toBe('retry-success');
    expect(result.metadata.totalAttempts).toBeGreaterThan(1);
  });
});
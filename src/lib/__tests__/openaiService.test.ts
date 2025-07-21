// CRITICAL COVERAGE: OpenAI Service Testing
// Tests for 80% coverage requirement on core AI generation service

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OpenAIService, openaiService } from '../openaiService';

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

// Mock phase1Analytics
vi.mock('@/utils/phase1Analytics', () => ({
  phase1Analytics: {
    recordStep: vi.fn()
  }
}));

import { supabase } from '@/integrations/supabase/client';

// Mock Supabase methods
const mockSupabaseFrom = vi.fn();
const mockSelect = vi.fn().mockReturnThis();
const mockEq = vi.fn().mockReturnThis();
const mockSingle = vi.fn();
const mockUpsert = vi.fn();
const mockGte = vi.fn().mockReturnThis();
const mockOrder = vi.fn().mockReturnThis();

vi.mocked(supabase).from = mockSupabaseFrom;
mockSupabaseFrom.mockReturnValue({
  select: mockSelect,
  eq: mockEq,
  single: mockSingle,
  upsert: mockUpsert,
  gte: mockGte,
  order: mockOrder
});

describe('OpenAI Service - Core AI Generation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup default successful usage stats mock
    mockSingle.mockResolvedValue({
      data: {
        user_id: 'test-user-123',
        date: new Date().toISOString().split('T')[0],
        requests_count: 0,
        cost_cents: 0,
        total_requests: 0,
        total_cost_cents: 0,
        last_request_at: new Date().toISOString()
      },
      error: null
    });
    
    // Setup default upsert mock
    mockUpsert.mockResolvedValue({ error: null });
  });

  describe('generateImage - Supabase Edge Function Integration', () => {
    it('should handle successful image generation', async () => {
      const mockSupabaseResponse = {
        data: {
          success: true,
          asset_url: 'https://example.com/generated-image.png',
          enhanced_prompt: 'A beautiful modern logo design'
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockSupabaseResponse);

      const result = await openaiService.generateImage({
        prompt: 'A minimalist logo design',
        userId: 'test-user-123'
      });

      expect(result.success).toBe(true);
      expect(result.imageUrl).toBe('https://example.com/generated-image.png');
      expect(result.revisedPrompt).toBe('A beautiful modern logo design');
      expect(typeof result.cost).toBe('number');
      expect(result.usageInfo).toBeDefined();
    });

    it('should handle API failures gracefully', async () => {
      const mockSupabaseError = {
        data: null,
        error: { message: 'Invalid prompt content policy violation' }
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockSupabaseError);

      const result = await openaiService.generateImage({
        prompt: '',
        userId: 'test-user-123'
      });

      expect(result.success).toBe(false);
      expect(result.errorMessage).toBeTruthy();
      expect(result.cost).toBe(0);
    });

    it('should handle network errors', async () => {
      vi.mocked(supabase.functions.invoke).mockRejectedValue(new Error('Network error'));

      const result = await openaiService.generateImage({
        prompt: 'Test prompt',
        userId: 'test-user-123'
      });

      expect(result.success).toBe(false);
      expect(result.errorMessage).toContain('Network error');
    });

    it('should handle usage limits', async () => {
      // Mock user at usage limit
      const mockUsageStats = {
        user_id: 'test-user-limit',
        date: new Date().toISOString().split('T')[0],
        requests_count: 50, // At limit
        cost_cents: 100,
        total_requests: 50,
        total_cost_cents: 100,
        last_request_at: new Date().toISOString()
      };

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockUsageStats, error: null })
      } as any);

      const result = await openaiService.generateImage({
        prompt: 'Test prompt',
        userId: 'test-user-limit'
      });

      expect(result.success).toBe(false);
      expect(result.errorMessage).toContain('limit');
    });

    it('should call edge function with correct parameters', async () => {
      const mockSupabaseResponse = {
        data: {
          success: true,
          asset_url: 'https://example.com/generated-image.png',
          enhanced_prompt: 'Enhanced prompt'
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockSupabaseResponse);

      const result = await openaiService.generateImage({
        prompt: 'Test prompt',
        userId: 'test-user-123'
      });

      expect(result.success).toBe(true);
      expect(supabase.functions.invoke).toHaveBeenCalledWith('quick-generate', {
        body: {
          prompt: 'Test prompt',
          user_id: 'test-user-123',
          auto_product_creation: false
        }
      });
    });

    it('should handle configuration check', () => {
      // Mock localStorage
      const mockLocalStorage = {
        getItem: vi.fn().mockReturnValue('test-api-key')
      };
      Object.defineProperty(window, 'localStorage', {
        value: mockLocalStorage,
        writable: true
      });

      const isConfigured = openaiService.isConfigured();
      expect(isConfigured).toBe(true);

      mockLocalStorage.getItem.mockReturnValue(null);
      const isNotConfigured = openaiService.isConfigured();
      expect(isNotConfigured).toBe(false);
    });
  });

  describe('Usage Management', () => {
    it('should get user usage status correctly', async () => {
      const mockStats = {
        user_id: 'test-user-123',
        date: new Date().toISOString().split('T')[0],
        requests_count: 5,
        cost_cents: 20,
        total_requests: 15,
        total_cost_cents: 60,
        last_request_at: new Date().toISOString()
      };

      mockSingle.mockResolvedValue({ data: mockStats, error: null });

      const status = await openaiService.getUserUsageStatus('test-user-123');
      
      expect(status.requestsUsed).toBe(5);
      expect(status.requestsRemaining).toBe(45); // 50 - 5
      expect(status.budgetUsed).toBe(20);
      expect(status.percentage).toBe(10); // 5/50 * 100
    });

    it('should handle database errors gracefully', async () => {
      mockSingle.mockResolvedValue({ data: null, error: { message: 'Database connection failed' } });

      const status = await openaiService.getUserUsageStatus('test-user-123');
      
      // Should return safe defaults on error
      expect(status.requestsUsed).toBe(0);
      expect(status.requestsRemaining).toBe(50);
      expect(status.budgetUsed).toBe(0);
      expect(status.percentage).toBe(0);
    });
  });

  describe('Analytics and Monitoring', () => {
    it('should get success rate metrics', async () => {
      const mockUsageData = [
        { success: true, created_at: new Date().toISOString() },
        { success: true, created_at: new Date().toISOString() },
        { success: false, created_at: new Date(Date.now() - 1000).toISOString() },
        { success: true, created_at: new Date().toISOString() }
      ];

      mockSelect.mockReturnValue({
        gte: mockGte,
        order: mockOrder
      });
      mockOrder.mockResolvedValue({ data: mockUsageData, error: null });

      const successRate = await openaiService.getPhase1SuccessRate();

      expect(successRate.totalAttempts).toBe(4);
      expect(successRate.successfulAttempts).toBe(3);
      expect(successRate.successRate).toBe(75);
    });

    it('should handle edge function errors with meaningful messages', async () => {
      const mockSupabaseError = {
        data: null,
        error: { message: '429 - Too Many Requests' }
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockSupabaseError);

      const result = await openaiService.generateImage({
        prompt: 'Rate limit test',
        userId: 'test-user-123'
      });

      expect(result.success).toBe(false);
      expect(result.errorMessage).toContain('AI service is busy');
    });
  });

  describe('Service Management', () => {
    it('should create new usage stats when none exist', async () => {
      // Mock no existing stats
      mockSingle.mockResolvedValue({ data: null, error: { code: 'PGRST116' } });
      
      const mockInsertData = {
        user_id: 'new-user',
        date: new Date().toISOString().split('T')[0],
        requests_count: 0,
        cost_cents: 0,
        total_requests: 0,
        total_cost_cents: 0,
        last_request_at: new Date().toISOString()
      };
      
      const mockInsert = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockInsertData, error: null })
      });
      
      mockSupabaseFrom.mockReturnValue({
        select: mockSelect,
        eq: mockEq,
        single: mockSingle,
        insert: mockInsert,
        upsert: mockUpsert,
        gte: mockGte,
        order: mockOrder
      });

      const status = await openaiService.getUserUsageStatus('new-user');
      
      expect(status.requestsUsed).toBe(0);
      expect(status.requestsRemaining).toBe(50);
    });

    it('should get usage summary correctly', async () => {
      const mockStats = {
        user_id: 'test-user',
        requests_count: 10,
        cost_cents: 40
      };
      
      mockSingle.mockResolvedValue({ data: mockStats, error: null });
      
      const summary = await openaiService.getUsageSummary('test-user');
      
      expect(summary.requestsUsed).toBe(10);
      expect(summary.budgetUsed).toBe(40);
      expect(summary.percentage).toBe(20); // 10/50 * 100
    });
  });

  describe('Phase 1 Requirements', () => {
    it('should handle successful edge function response', async () => {
      const mockSupabaseResponse = {
        data: {
          success: true,
          asset_url: 'https://example.com/generated-image.png',
          enhanced_prompt: 'Enhanced artistic design'
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockSupabaseResponse);

      const result = await openaiService.generateImage({
        prompt: 'Test design',
        userId: 'test-user-123',
        model: 'dall-e-3',
        quality: 'hd'
      });

      expect(result.success).toBe(true);
      expect(result.imageUrl).toBe('https://example.com/generated-image.png');
      expect(result.revisedPrompt).toBe('Enhanced artistic design');
      expect(result.cost).toBe(8); // HD quality cost
    });

    it('should handle unsuccessful edge function response', async () => {
      const mockSupabaseResponse = {
        data: {
          success: false,
          message: 'Content policy violation'
        },
        error: null
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue(mockSupabaseResponse);

      const result = await openaiService.generateImage({
        prompt: 'Test design',
        userId: 'test-user-123'
      });

      expect(result.success).toBe(false);
      expect(result.errorMessage).toContain('Content policy violation');
    });
  });
});
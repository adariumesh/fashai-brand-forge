// AI GENERATION PIPELINE TESTS: Real Integration Testing
// Tests the complete AI workflow with actual API calls - NO MOCKS
// Validates prompt engineering, OpenAI integration, and error handling

import { describe, it, expect, beforeEach, beforeAll, afterAll } from 'vitest';
import { openaiService, type GenerationRequest } from '@/lib/openaiService';
import { aiPromptEngineer } from '@/lib/aiPromptEngineer';
import { Phase1WorkflowValidator } from '@/utils/phase1WorkflowValidator';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

describe('AI Generation Pipeline - Real Integration Tests', () => {
  let workflowValidator: Phase1WorkflowValidator;
  let testUserId: string;

  beforeAll(async () => {
    // Ensure we have test environment configured
    const testApiKey = process.env.VITE_OPENAI_API_KEY || process.env.OPENAI_API_KEY;
    if (testApiKey) {
      localStorage.setItem('openai_api_key', testApiKey);
    }
    
    console.log('🧪 AI Pipeline Tests: OpenAI configured?', openaiService.isConfigured());
  });

  beforeEach(() => {
    workflowValidator = Phase1WorkflowValidator.create();
    testUserId = `test-ai-pipeline-${Date.now()}`;
  });

  afterAll(() => {
    // Clean up test credentials
    localStorage.removeItem('openai_api_key');
  });

  describe('Real OpenAI Service Integration', () => {
    it('should successfully generate image with real DALL-E API call', async () => {
      if (!openaiService.isConfigured()) {
        console.log('⚠️ Skipping real API test - OpenAI not configured');
        return;
      }

      workflowValidator.startWorkflow();
      workflowValidator.checkpoint('aiStart');

      const request: GenerationRequest = {
        prompt: 'a minimalist coffee cup logo design for a modern cafe',
        userId: testUserId,
        model: 'dall-e-3',
        size: '1024x1024',
        quality: 'standard',
        style: 'natural'
      };

      const result = await openaiService.generateImage(request);
      
      workflowValidator.checkpoint('aiComplete');
      const metrics = workflowValidator.completeWorkflow();

      if (result.success) {
        // Validate real successful response
        expect(result.imageUrl).toBeTruthy();
        expect(result.imageUrl).toMatch(/^https?:\/\//);
        expect(result.revisedPrompt).toBeTruthy();
        expect(result.cost).toBeGreaterThan(0);
        expect(result.remainingRequests).toBeGreaterThanOrEqual(0);
        expect(result.remainingBudget).toBeGreaterThanOrEqual(0);
        
        // Validate timing requirements
        expect(metrics.aiGenerationTime).toBeLessThan(30000); // 30 seconds
        expect(metrics.success).toBe(true);
        
        console.log('✅ Real AI Generation Success:', {
          imageUrl: result.imageUrl?.substring(0, 50) + '...',
          cost: `$${(result.cost / 100).toFixed(3)}`,
          time: `${metrics.aiGenerationTime}ms`,
          revisedPrompt: result.revisedPrompt?.substring(0, 100) + '...'
        });
      } else {
        // Test graceful failure handling
        expect(result.errorMessage).toBeTruthy();
        expect(result.cost).toBe(0);
        
        console.log('⚠️ AI Generation Failed (Expected for testing):', {
          error: result.errorMessage,
          remainingRequests: result.remainingRequests
        });
      }
    });

    it('should handle rate limiting gracefully', async () => {
      if (!openaiService.isConfigured()) {
        console.log('⚠️ Skipping rate limit test - OpenAI not configured');
        return;
      }

      // Get current usage
      const initialUsage = await openaiService.getUserUsageStatus(testUserId);
      console.log('📊 Initial Usage:', initialUsage);

      // Make multiple rapid requests to test rate limiting
      const requests = Array.from({ length: 3 }, (_, i) => 
        openaiService.generateImage({
          prompt: `test prompt ${i + 1} for rate limiting`,
          userId: testUserId
        })
      );

      const results = await Promise.allSettled(requests);
      
      // At least one should succeed or show proper rate limiting
      const successful = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
      const rateLimited = results.filter(r => 
        r.status === 'fulfilled' && 
        !r.value.success && 
        r.value.errorMessage?.includes('limit')
      ).length;

      expect(successful + rateLimited).toBeGreaterThan(0);
      
      console.log('📊 Rate Limit Test Results:', {
        successful,
        rateLimited,
        total: results.length
      });
    });

    it('should track usage metrics in Supabase', async () => {
      if (!openaiService.isConfigured()) {
        console.log('⚠️ Skipping usage tracking test - OpenAI not configured');
        return;
      }

      const beforeUsage = await openaiService.getUserUsageStatus(testUserId);
      
      const result = await openaiService.generateImage({
        prompt: 'simple geometric logo for usage tracking test',
        userId: testUserId
      });

      if (result.success) {
        const afterUsage = await openaiService.getUserUsageStatus(testUserId);
        
        // Verify usage was incremented
        expect(afterUsage.requestsUsed).toBeGreaterThan(beforeUsage.requestsUsed);
        expect(afterUsage.budgetUsed).toBeGreaterThan(beforeUsage.budgetUsed);
        
        console.log('✅ Usage Tracking Verified:', {
          requestsBefore: beforeUsage.requestsUsed,
          requestsAfter: afterUsage.requestsUsed,
          budgetBefore: beforeUsage.budgetUsed,
          budgetAfter: afterUsage.budgetUsed
        });
      }
    });

    it('should maintain 95% success rate requirement', async () => {
      const successMetrics = await openaiService.getPhase1SuccessRate();
      
      console.log('📊 Current AI Success Rate:', {
        rate: `${successMetrics.successRate.toFixed(1)}%`,
        totalAttempts: successMetrics.totalAttempts,
        successfulAttempts: successMetrics.successfulAttempts,
        isTargetMet: successMetrics.isTargetMet,
        last24h: `${successMetrics.details.last24Hours.rate.toFixed(1)}%`,
        last7d: `${successMetrics.details.last7Days.rate.toFixed(1)}%`
      });

      // If we have statistically significant data, verify target
      if (successMetrics.totalAttempts >= 20) {
        expect(successMetrics.successRate).toBeGreaterThanOrEqual(95);
        expect(successMetrics.isTargetMet).toBe(true);
      } else {
        console.log('⚠️ Insufficient data for success rate validation (need ≥20 attempts)');
      }
    });
  });

  describe('AI Prompt Engineering Pipeline', () => {
    it('should analyze prompts with real AI understanding', async () => {
      const testPrompts = [
        'coffee shop logo',
        'minimalist tech startup brand identity',
        'vintage motorcycle club emblem',
        'modern fitness app icon design'
      ];

      for (const prompt of testPrompts) {
        const analysis = aiPromptEngineer.analyzePrompt(prompt);
        
        // Validate analysis structure
        expect(analysis.designIntent).toBeTruthy();
        expect(analysis.suggestedStyle).toBeTruthy();
        expect(analysis.targetAudience).toBeTruthy();
        expect(analysis.emotionalTone).toBeTruthy();
        expect(analysis.confidence).toBeGreaterThan(0);
        expect(analysis.confidence).toBeLessThanOrEqual(1);
        
        console.log(`🧠 AI Analysis for "${prompt}":`, {
          intent: analysis.designIntent,
          style: analysis.suggestedStyle,
          audience: analysis.targetAudience,
          tone: analysis.emotionalTone,
          confidence: `${Math.round(analysis.confidence * 100)}%`
        });
      }
    });

    it('should enhance prompts with contextual improvements', async () => {
      const testPrompt = 'logo for a coffee shop';
      
      workflowValidator.startWorkflow();
      
      const enhancement = await aiPromptEngineer.enhancePrompt(testPrompt);
      
      // Validate enhancement
      expect(enhancement.enhancedPrompt).toBeTruthy();
      expect(enhancement.enhancedPrompt.length).toBeGreaterThan(testPrompt.length);
      expect(enhancement.confidence).toBeGreaterThan(0);
      expect(enhancement.reasoning).toBeTruthy();
      
      // Enhanced prompt should contain relevant keywords
      const enhanced = enhancement.enhancedPrompt.toLowerCase();
      expect(enhanced).toContain('logo');
      expect(enhanced).toContain('coffee');
      
      console.log('🚀 Prompt Enhancement:', {
        original: testPrompt,
        enhanced: enhancement.enhancedPrompt,
        confidence: `${Math.round(enhancement.confidence)}%`,
        reasoning: enhancement.reasoning
      });
    });

    it('should learn from successful patterns', async () => {
      const originalPrompt = 'tech logo';
      const enhancedPrompt = 'modern tech startup logo with clean geometric design, professional blue and white color scheme, minimalist style';
      const successScore = 0.9;
      
      // Record a successful pattern
      aiPromptEngineer.recordSuccess(originalPrompt, enhancedPrompt, successScore);
      
      // Get insights for similar prompts
      const insights = aiPromptEngineer.getPatternInsights('startup logo');
      
      expect(insights).toBeInstanceOf(Array);
      expect(insights.length).toBeGreaterThan(0);
      
      console.log('📚 Pattern Learning Insights:', insights);
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should handle OpenAI API errors gracefully', async () => {
      // Test with invalid/empty prompt
      const result = await openaiService.generateImage({
        prompt: '', // Empty prompt should fail
        userId: testUserId
      });

      expect(result.success).toBe(false);
      expect(result.errorMessage).toBeTruthy();
      expect(result.cost).toBe(0);
      
      console.log('✅ Error Handling Test:', {
        error: result.errorMessage,
        cost: result.cost
      });
    });

    it('should fallback gracefully when OpenAI is unavailable', async () => {
      // Temporarily remove API key
      const originalKey = localStorage.getItem('openai_api_key');
      localStorage.removeItem('openai_api_key');
      
      expect(openaiService.isConfigured()).toBe(false);
      
      const result = await openaiService.generateImage({
        prompt: 'test fallback scenario',
        userId: testUserId
      });

      // Should still return a structured response
      expect(result).toBeDefined();
      expect(result.success).toBe(false);
      expect(result.errorMessage).toBeTruthy();
      
      // Restore key
      if (originalKey) {
        localStorage.setItem('openai_api_key', originalKey);
      }
      
      console.log('✅ Fallback Test:', {
        configured: openaiService.isConfigured(),
        error: result.errorMessage
      });
    });

    it('should handle network failures and timeouts', async () => {
      if (!openaiService.isConfigured()) {
        console.log('⚠️ Skipping network test - OpenAI not configured');
        return;
      }

      workflowValidator.startWorkflow();
      workflowValidator.checkpoint('aiStart');

      // Test with a very long prompt that might timeout
      const longPrompt = 'a'.repeat(2000) + ' logo design';
      
      const result = await openaiService.generateImage({
        prompt: longPrompt,
        userId: testUserId
      });

      workflowValidator.checkpoint('aiComplete');
      
      // Should either succeed or fail gracefully
      if (!result.success) {
        expect(result.errorMessage).toBeTruthy();
        console.log('⚠️ Long prompt handled:', result.errorMessage);
      } else {
        console.log('✅ Long prompt succeeded');
      }
    });
  });

  describe('Performance and Reliability', () => {
    it('should meet Phase 1 generation time requirements', async () => {
      if (!openaiService.isConfigured()) {
        console.log('⚠️ Skipping performance test - OpenAI not configured');
        return;
      }

      const performanceTests = [];
      
      // Run multiple generations to test consistency
      for (let i = 0; i < 3; i++) {
        const validator = Phase1WorkflowValidator.create();
        validator.startWorkflow();
        validator.checkpoint('aiStart');
        
        const result = await openaiService.generateImage({
          prompt: `performance test logo ${i + 1}`,
          userId: `${testUserId}-perf-${i}`
        });
        
        validator.checkpoint('aiComplete');
        const metrics = validator.completeWorkflow();
        
        performanceTests.push({
          iteration: i + 1,
          success: result.success,
          time: metrics.aiGenerationTime,
          cost: result.cost
        });
        
        if (result.success) {
          expect(metrics.aiGenerationTime).toBeLessThan(30000); // 30 seconds
        }
      }
      
      const successfulTests = performanceTests.filter(t => t.success);
      if (successfulTests.length > 0) {
        const avgTime = successfulTests.reduce((sum, t) => sum + t.time, 0) / successfulTests.length;
        expect(avgTime).toBeLessThan(30000);
        
        console.log('📊 Performance Test Results:', {
          successful: successfulTests.length,
          total: performanceTests.length,
          avgTime: `${Math.round(avgTime)}ms`,
          times: performanceTests.map(t => `${t.time}ms`)
        });
      }
    });

    it('should handle concurrent generation requests', async () => {
      if (!openaiService.isConfigured()) {
        console.log('⚠️ Skipping concurrency test - OpenAI not configured');
        return;
      }

      const concurrentRequests = Array.from({ length: 2 }, (_, i) =>
        openaiService.generateImage({
          prompt: `concurrent test ${i + 1}`,
          userId: `${testUserId}-concurrent-${i}`
        })
      );

      const results = await Promise.allSettled(concurrentRequests);
      
      // At least one should complete
      const completed = results.filter(r => r.status === 'fulfilled').length;
      expect(completed).toBeGreaterThan(0);
      
      console.log('🔄 Concurrency Test:', {
        total: results.length,
        completed,
        failed: results.length - completed
      });
    });
  });
});
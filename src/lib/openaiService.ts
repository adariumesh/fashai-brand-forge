// OpenAI Service - Server-side generation via Supabase Edge Functions
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';
import { phase1Analytics } from '@/utils/phase1Analytics';
import { imageStorageService } from './imageStorageService';

export interface OpenAIConfig {
  model: 'dall-e-3' | 'dall-e-2';
  maxRequestsPerUser: number;
  maxRequestsPerDay: number;
  maxDailyCost: number; // in cents
}

export interface GenerationRequest {
  prompt: string;
  userId?: string;
  model?: 'dall-e-3' | 'dall-e-2';
  size?: '1024x1024' | '1024x1792' | '1792x1024';
  quality?: 'standard' | 'hd';
  style?: 'vivid' | 'natural';
}

export interface GenerationResult {
  success: boolean;
  imageUrl?: string;
  revisedPrompt?: string;
  cost: number; // in cents
  remainingRequests: number;
  remainingBudget: number; // in cents
  errorMessage?: string;
  usageInfo: {
    requestsToday: number;
    costToday: number; // in cents
    requestsThisUser: number;
  };
}

interface UsageStats {
  userId: string;
  requestsToday: number;
  costToday: number; // in cents
  totalRequests: number;
  totalCost: number; // in cents
  lastRequestAt: string;
  dailyLimit: number;
  budgetLimit: number; // in cents
}

interface UsageCheck {
  canProceed: boolean;
  remainingRequests: number;
  remainingBudget: number; // in cents
  stats: UsageStats;
}

export class OpenAIService {
  private config: OpenAIConfig = {
    model: 'dall-e-3',
    maxRequestsPerUser: 50,
    maxRequestsPerDay: 1000,
    maxDailyCost: 5000 // $50.00 in cents
  };

  constructor(config?: Partial<OpenAIConfig>) {
    if (config) {
      this.config = { ...this.config, ...config };
    }
  }

  /**
   * Check if OpenAI service is configured by testing the edge function
   */
  async isConfigured(): Promise<boolean> {
    try {
      // Test configuration by making a quick call to the edge function
      const response = await fetch('/api/test-openai-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ test: true })
      });
      
      return response.ok;
    } catch (error) {
      console.log('🔑 OpenAI configuration check failed:', error);
      return false;
    }
  }

  /**
   * Synchronous version for backward compatibility - assumes configured if API key exists in Supabase
   */
  isConfiguredSync(): boolean {
    // Since OpenAI API key is configured in Supabase Edge Functions,
    // we assume it's available (the edge function will handle the actual validation)
    console.log('🔑 OpenAI Service - Assuming configured (validated by edge function)');
    return true;
  }

  /**
   * Get user usage status for UI display
   */
  async getUserUsageStatus(userId: string) {
    try {
      const stats = await this.getUserUsageStats(userId);
      
      return {
        requestsUsed: stats.requestsToday,
        requestsRemaining: Math.max(0, this.config.maxRequestsPerUser - stats.requestsToday),
        budgetUsed: stats.costToday,
        budgetRemaining: Math.max(0, this.config.maxDailyCost - stats.costToday),
        percentage: Math.round((stats.requestsToday / this.config.maxRequestsPerUser) * 100)
      };
    } catch (error) {
      logger.error('Failed to get user usage status:', { error, userId });
      return {
        requestsUsed: 0,
        requestsRemaining: this.config.maxRequestsPerUser,
        budgetUsed: 0,
        budgetRemaining: this.config.maxDailyCost,
        percentage: 0
      };
    }
  }

  /**
   * Generate an image using DALL-E via Supabase Edge Function - ENHANCED WITH TIMEOUT
   */
  async generateImage(request: GenerationRequest): Promise<GenerationResult> {
    const startTime = Date.now();
    const userId = request.userId || 'anonymous';
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      console.log('🎨 Starting ENHANCED image generation with timeout protection:', {
        prompt: request.prompt,
        userId,
        requestId,
        timestamp: new Date().toISOString()
      });

      // Phase 1 Analytics: Track generation attempt
      phase1Analytics.recordStep('generation', true, undefined, {
        prompt: request.prompt,
        userId,
        model: request.model || this.config.model,
        requestId
      });
      
      // Check usage limits first
      const usageCheck = await this.checkUsageLimits(userId);
      if (!usageCheck.canProceed) {
        const errorMessage = usageCheck.remainingRequests <= 0 
          ? 'Daily request limit reached. Please try again tomorrow.' 
          : 'Daily budget limit reached. Please try again tomorrow.';
          
        phase1Analytics.recordStep('generation', false, errorMessage);
        
        return {
          success: false,
          cost: 0,
          remainingRequests: usageCheck.remainingRequests,
          remainingBudget: usageCheck.remainingBudget,
          errorMessage,
          usageInfo: {
            requestsToday: usageCheck.stats.requestsToday,
            costToday: usageCheck.stats.costToday,
            requestsThisUser: usageCheck.stats.requestsThisUser
          }
        };
      }

      console.log('🚀 Calling Supabase Edge Function with enhanced error handling...');

      // CRITICAL FIX: Add timeout to prevent 10+ minute hangs
      const TIMEOUT_MS = 60000; // 60 seconds max
      
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error(`Generation timeout after ${TIMEOUT_MS/1000} seconds. The AI service may be overloaded.`));
        }, TIMEOUT_MS);
      });

      const edgeFunctionPromise = supabase.functions.invoke('quick-generate', {
        body: {
          prompt: request.prompt,
          timestamp: new Date().toISOString(),
          requestId,
          debug: true
        }
      });

      console.log('⏱️ Racing edge function call against timeout...');

      // Race the edge function call against the timeout
      const { data: responseData, error } = await Promise.race([
        edgeFunctionPromise,
        timeoutPromise
      ]);

      console.log('📦 Edge Function Response Details:', {
        success: !!responseData,
        error: !!error,
        hasData: !!responseData,
        errorType: error?.message?.includes('timeout') ? 'timeout' : 'api_error',
        requestId,
        generationTime: Date.now() - startTime
      });

      if (error) {
        const generationTime = Date.now() - startTime;
        console.error('❌ Supabase Edge Function error with enhanced details:', { 
          error, 
          generationTime,
          userId,
          requestId,
          prompt: request.prompt.substring(0, 100)
        });
        
        let errorMessage = 'AI generation failed';
        let isRetryable = true;
        
        if (error.message?.includes('timeout')) {
          errorMessage = 'Generation timed out after 60 seconds. The AI service may be busy. Please try again.';
        } else if (error.message?.includes('429')) {
          errorMessage = 'AI service is busy. Please try again in a few minutes.';
        } else if (error.message?.includes('400')) {
          errorMessage = 'Your prompt violates content policy. Please try a different description.';
          isRetryable = false;
        } else if (error.message?.includes('401')) {
          errorMessage = 'AI service authentication failed. Please check API key configuration.';
        } else if (error.message?.includes('API key')) {
          errorMessage = 'OpenAI API key not configured properly. Using fallback generation.';
        } else {
          errorMessage = `AI generation failed: ${error.message}`;
        }

        // Phase 1 Analytics: Track failure with retry capability
        phase1Analytics.recordStep('generation', false, errorMessage, {
          errorType: error.message,
          isRetryable,
          generationTime,
          requestId
        });

        return {
          success: false,
          cost: 0,
          remainingRequests: usageCheck.remainingRequests,
          remainingBudget: usageCheck.remainingBudget,
          errorMessage,
          usageInfo: {
            requestsToday: usageCheck.stats.requestsToday,
            costToday: usageCheck.stats.costToday,
            requestsThisUser: usageCheck.stats.requestsThisUser
          }
        };
      }

      // Enhanced response validation
      console.log('🔍 Validating Edge Function Response:', {
        hasData: !!responseData,
        success: responseData?.success,
        hasAssetUrl: !!responseData?.asset_url,
        responseKeys: responseData ? Object.keys(responseData) : [],
        messageType: responseData?.message ? 'info' : 'none',
        requestId
      });

      // Handle Edge Function response format
      if (!responseData?.success) {
        const errorMessage = responseData?.message || 'Edge Function returned unsuccessful response';
        console.error('❌ Edge Function unsuccessful:', errorMessage);
        throw new Error(errorMessage);
      }

      // Extract response data with correct field names
      const imageUrl = responseData.asset_url;
      const revisedPrompt = responseData.enhanced_prompt;
      const isMockResponse = responseData.message?.includes('Mock Generation');

      if (!imageUrl) {
        console.error('❌ No image URL in response:', responseData);
        throw new Error('No image URL returned from AI service');
      }

      // Enhanced logging for successful responses
      console.log('✅ Image generation successful:', { 
        imageUrl: imageUrl.substring(0, 50) + '...',
        enhancedPrompt: revisedPrompt?.substring(0, 100) + '...',
        isMockResponse,
        generationTime: Date.now() - startTime,
        requestId
      });

      // CRITICAL FIX: Store image permanently to prevent 403 URL expiration
      let finalImageUrl = imageUrl;
      if (!isMockResponse && imageUrl) {
        console.log('💾 Storing image permanently to prevent URL expiration...');
        
        const storageResult = await imageStorageService.storeImagePermanently(
          imageUrl,
          userId,
          request.prompt
        );

        if (storageResult.success && storageResult.permanentUrl) {
          finalImageUrl = storageResult.permanentUrl;
          console.log('✅ Image stored permanently:', {
            originalUrl: imageUrl.substring(0, 50) + '...',
            permanentUrl: finalImageUrl.substring(0, 50) + '...',
            storagePath: storageResult.storagePath
          });
        } else {
          console.warn('⚠️ Failed to store image permanently, using temporary URL:', {
            error: storageResult.errorMessage,
            originalUrl: imageUrl.substring(0, 50) + '...'
          });
          // Continue with temporary URL as fallback
        }
      }

      // Calculate cost based on model and quality
      const cost = this.calculateCost(request.model || this.config.model, request.quality || 'standard');

      // Record usage only for real API calls, not mock responses
      if (!isMockResponse) {
        await this.recordUsage(userId, cost, true); // Success = true for successful generations
      }

      // Get updated stats
      const updatedStats = await this.getUserUsageStats(userId);
      const generationTime = Date.now() - startTime;

      // Phase 1 Analytics: Track successful generation
      phase1Analytics.recordStep('generation', true, undefined, {
        imageUrl: finalImageUrl,
        originalUrl: imageUrl,
        revisedPrompt,
        cost,
        generationTime,
        model: request.model || this.config.model,
        isMockResponse,
        requestId
      });

      console.log('✅ Image generation complete:', {
        userId,
        generationTime: `${generationTime}ms`,
        cost,
        remainingRequests: Math.max(0, this.config.maxRequestsPerUser - updatedStats.requestsToday),
        isMockResponse,
        finalImageUrl: finalImageUrl.substring(0, 50) + '...',
        requestId
      });

      return {
        success: true,
        imageUrl: finalImageUrl, // Return the permanent URL instead of temporary
        revisedPrompt,
        cost: isMockResponse ? 0 : cost,
        remainingRequests: Math.max(0, this.config.maxRequestsPerUser - updatedStats.requestsToday),
        remainingBudget: Math.max(0, this.config.maxDailyCost - updatedStats.costToday),
        usageInfo: {
          requestsToday: updatedStats.requestsToday,
          costToday: updatedStats.costToday,
          requestsThisUser: updatedStats.requestsToday
        }
      };

    } catch (error) {
      const generationTime = Date.now() - startTime;
      const errorMessage = `Generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      
      console.error('❌ OpenAI generation failed with enhanced details:', { 
        error, 
        userId, 
        generationTime,
        requestId,
        prompt: request.prompt.substring(0, 100),
        stack: error instanceof Error ? error.stack : 'No stack trace'
      });
      
      // Phase 1 Analytics: Track unexpected failure
      phase1Analytics.recordStep('generation', false, errorMessage, {
        errorType: 'unexpected_error',
        generationTime,
        requestId,
        errorDetails: error instanceof Error ? error.stack : 'Unknown error'
      });
      
      const usageCheck = await this.checkUsageLimits(userId);
      return {
        success: false,
        cost: 0,
        remainingRequests: usageCheck.remainingRequests,
        remainingBudget: usageCheck.remainingBudget,
        errorMessage,
        usageInfo: {
          requestsToday: usageCheck.stats.requestsToday,
          costToday: usageCheck.stats.costToday,
          requestsThisUser: usageCheck.stats.requestsThisUser
        }
      };
    }
  }

  /**
   * Phase 1 Critical: Get AI generation success rate
   * Target: 95% success rate from CLAUDE.md
   */
  async getPhase1SuccessRate(): Promise<{
    successRate: number;
    totalAttempts: number;
    successfulAttempts: number;
    isTargetMet: boolean;
    details: {
      last24Hours: { success: number; total: number; rate: number };
      last7Days: { success: number; total: number; rate: number };
    };
  }> {
    try {
      // Query usage stats for success rate calculation
      const { data: usageStats, error } = await supabase
        .from('ai_usage_stats')
        .select('success, created_at')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false });

      if (error) {
        logger.error('Failed to fetch usage stats for success rate', { error });
        return {
          successRate: 0,
          totalAttempts: 0,
          successfulAttempts: 0,
          isTargetMet: false,
          details: {
            last24Hours: { success: 0, total: 0, rate: 0 },
            last7Days: { success: 0, total: 0, rate: 0 }
          }
        };
      }

      const now = Date.now();
      const last24Hours = usageStats?.filter(stat => 
        new Date(stat.created_at).getTime() > now - 24 * 60 * 60 * 1000
      ) || [];
      
      const last7Days = usageStats || [];

      // Calculate 24h success rate
      const h24Success = last24Hours.filter(s => s.success).length;
      const h24Total = last24Hours.length;
      const h24Rate = h24Total > 0 ? (h24Success / h24Total) * 100 : 0;

      // Calculate 7d success rate  
      const d7Success = last7Days.filter(s => s.success).length;
      const d7Total = last7Days.length;
      const d7Rate = d7Total > 0 ? (d7Success / d7Total) * 100 : 0;

      // Use 7-day rate as primary metric (more reliable)
      const primarySuccessRate = d7Rate;
      const isTargetMet = primarySuccessRate >= 95 && d7Total >= 20; // Need minimum attempts for reliability

      logger.info('📊 Phase 1 AI Success Rate', {
        successRate: `${primarySuccessRate.toFixed(1)}%`,
        target: '95%',
        isTargetMet,
        totalAttempts: d7Total,
        successfulAttempts: d7Success
      });

      return {
        successRate: primarySuccessRate,
        totalAttempts: d7Total,
        successfulAttempts: d7Success,
        isTargetMet,
        details: {
          last24Hours: { success: h24Success, total: h24Total, rate: h24Rate },
          last7Days: { success: d7Success, total: d7Total, rate: d7Rate }
        }
      };
    } catch (error) {
      logger.error('Failed to calculate AI success rate', { error });
      return {
        successRate: 0,
        totalAttempts: 0,
        successfulAttempts: 0,
        isTargetMet: false,
        details: {
          last24Hours: { success: 0, total: 0, rate: 0 },
          last7Days: { success: 0, total: 0, rate: 0 }
        }
      };
    }
  }

  /**
   * Calculate cost for generation request
   */
  private calculateCost(model: string, quality: string): number {
    // DALL-E 3 pricing (in cents)
    if (model === 'dall-e-3') {
      return quality === 'hd' ? 8 : 4; // $0.08 for HD, $0.04 for standard
    }
    // DALL-E 2 pricing
    return 2; // $0.02 for DALL-E 2
  }

  /**
   * Check if user can make more requests
   */
  private async checkUsageLimits(userId: string): Promise<UsageCheck> {
    const stats = await this.getUserUsageStats(userId);
    const dailyStats = await this.getDailyUsageStats();

    const remainingRequests = Math.max(0, this.config.maxRequestsPerUser - stats.requestsToday);
    const remainingBudget = Math.max(0, this.config.maxDailyCost - stats.costToday);
    const dailyRequestsRemaining = Math.max(0, this.config.maxRequestsPerDay - dailyStats.requests);

    const canProceed = remainingRequests > 0 && 
                      remainingBudget > 0 && 
                      dailyRequestsRemaining > 0;

    return {
      canProceed,
      remainingRequests: Math.min(remainingRequests, dailyRequestsRemaining),
      remainingBudget,
      stats
    };
  }

  /**
   * Record usage for a user
   */
  private async recordUsage(userId: string, cost: number, success: boolean = true): Promise<void> {
    try {
      // CRITICAL FIX: Insert individual usage record, not aggregate
      const { error } = await supabase
        .from('ai_usage_stats')
        .insert({
          user_id: userId,
          action_type: 'image_generation',
          service_used: 'dall_e_3',
          cost_usd: cost / 100, // Convert cents to dollars for cost_usd field
          success: success,
          response_time_ms: null, // Will be populated if needed
          tokens_used: null, // DALL-E doesn't use tokens
          prompt: null, // Could be added if needed
          metadata: {
            cost_cents: cost,
            generation_type: 'image'
          }
        });

      if (error) throw error;
    } catch (error) {
      logger.error('Failed to record usage', { error });
      // Don't throw - this shouldn't block generation
    }
  }

  /**
   * Get user usage statistics
   */
  private async getUserUsageStats(userId: string): Promise<UsageStats> {
    const today = new Date().toISOString().split('T')[0];

    try {
      // CRITICAL FIX: Aggregate individual usage records for today
      const { data: todayRecords, error: todayError } = await supabase
        .from('ai_usage_stats')
        .select('cost_usd, success, created_at')
        .eq('user_id', userId)
        .gte('created_at', today + 'T00:00:00.000Z')
        .lt('created_at', today + 'T23:59:59.999Z');

      if (todayError) throw todayError;

      // Get all-time totals
      const { data: allTimeRecords, error: allTimeError } = await supabase
        .from('ai_usage_stats')
        .select('cost_usd, success')
        .eq('user_id', userId);

      if (allTimeError) throw allTimeError;

      // Calculate today's stats
      const requestsToday = todayRecords?.length || 0;
      const costToday = Math.round((todayRecords?.reduce((sum, record) => sum + (record.cost_usd || 0), 0) || 0) * 100); // Convert to cents

      // Calculate all-time stats
      const totalRequests = allTimeRecords?.length || 0;
      const totalCost = Math.round((allTimeRecords?.reduce((sum, record) => sum + (record.cost_usd || 0), 0) || 0) * 100); // Convert to cents

      // Get last request timestamp
      const lastRequestAt = todayRecords && todayRecords.length > 0 
        ? todayRecords[todayRecords.length - 1].created_at 
        : new Date().toISOString();

      return {
        userId,
        requestsToday,
        costToday,
        totalRequests,
        totalCost,
        lastRequestAt,
        dailyLimit: this.config.maxRequestsPerUser,
        budgetLimit: this.config.maxDailyCost
      };

    } catch (error) {
      logger.error('Failed to get user usage stats', { error });
      // Return safe defaults
      return {
        userId,
        requestsToday: 0,
        costToday: 0,
        totalRequests: 0,
        totalCost: 0,
        lastRequestAt: new Date().toISOString(),
        dailyLimit: this.config.maxRequestsPerUser,
        budgetLimit: this.config.maxDailyCost
      };
    }
  }

  /**
   * Get daily usage statistics across all users
   */
  private async getDailyUsageStats(): Promise<{ requests: number; cost: number }> {
    const today = new Date().toISOString().split('T')[0];

    try {
      // CRITICAL FIX: Aggregate individual records for today across all users
      const { data, error } = await supabase
        .from('ai_usage_stats')
        .select('cost_usd')
        .gte('created_at', today + 'T00:00:00.000Z')
        .lt('created_at', today + 'T23:59:59.999Z');

      if (error) throw error;

      const requests = data?.length || 0;
      const cost = Math.round((data?.reduce((sum, record) => sum + (record.cost_usd || 0), 0) || 0) * 100); // Convert to cents

      return { requests, cost };
    } catch (error) {
      logger.error('Failed to get daily usage stats', { error });
      return { requests: 0, cost: 0 };
    }
  }

  /**
   * Get usage summary for a user
   */
  async getUsageSummary(userId: string) {
    const stats = await this.getUserUsageStats(userId);
    
    return {
      requestsUsed: stats.requestsToday,
      requestsRemaining: Math.max(0, this.config.maxRequestsPerUser - stats.requestsToday),
      budgetUsed: stats.costToday,
      budgetRemaining: Math.max(0, this.config.maxDailyCost - stats.costToday),
      percentage: Math.round((stats.requestsToday / this.config.maxRequestsPerUser) * 100)
    };
  }
}

// Export singleton instance
export const openaiService = new OpenAIService();

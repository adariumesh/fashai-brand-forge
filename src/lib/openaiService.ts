// OpenAI Service - Server-side generation via Supabase Edge Functions
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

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
   * Check if OpenAI service is configured
   */
  isConfigured(): boolean {
    // Check for OpenAI API key in environment or local storage
    return !!(process.env.VITE_OPENAI_API_KEY || localStorage.getItem('openai_api_key'));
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
   * Generate an image using DALL-E via Supabase Edge Function
   */
  async generateImage(request: GenerationRequest): Promise<GenerationResult> {
    try {
      const userId = request.userId || 'anonymous';
      
      // Check usage limits first
      const usageCheck = await this.checkUsageLimits(userId);
      if (!usageCheck.canProceed) {
        return {
          success: false,
          cost: 0,
          remainingRequests: usageCheck.remainingRequests,
          remainingBudget: usageCheck.remainingBudget,
          errorMessage: usageCheck.remainingRequests <= 0 
            ? 'Daily request limit reached. Please try again tomorrow.' 
            : 'Daily budget limit reached. Please try again tomorrow.',
          usageInfo: {
            requestsToday: usageCheck.stats.requestsToday,
            costToday: usageCheck.stats.costToday,
            requestsThisUser: usageCheck.stats.requestsThisUser
          }
        };
      }

      logger.info('🎨 Generating image with OpenAI DALL-E 3 via Edge Function', { prompt: request.prompt });

      // Call Supabase Edge Function for DALL-E 3 generation
      const { data: responseData, error } = await supabase.functions.invoke('quick-generate', {
        body: {
          prompt: request.prompt,
          user_id: request.userId,
          auto_product_creation: false
        }
      });

      if (error) {
        logger.error('❌ Edge Function error', { error });
        
        let errorMessage = 'AI generation failed';
        if (error.message?.includes('429')) {
          errorMessage = 'AI service is busy. Please try again in a few minutes.';
        } else if (error.message?.includes('400')) {
          errorMessage = 'Your prompt violates content policy. Please try a different description.';
        } else if (error.message?.includes('401')) {
          errorMessage = 'AI service authentication failed. Please try again later.';
        } else if (error.message?.includes('OpenAI API key not configured')) {
          errorMessage = 'AI service not configured. Using fallback generation.';
        }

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

      // Handle Edge Function response format
      if (!responseData?.success) {
        throw new Error(responseData?.message || 'Edge Function returned unsuccessful response');
      }

      const imageUrl = responseData.asset_url;
      const revisedPrompt = responseData.enhanced_prompt;

      if (!imageUrl) {
        throw new Error('No image URL returned from AI service');
      }

      // Calculate cost based on model and quality
      const cost = this.calculateCost(request.model || this.config.model, request.quality || 'standard');

      // Record usage
      await this.recordUsage(userId, cost);

      // Get updated stats
      const updatedStats = await this.getUserUsageStats(userId);

      return {
        success: true,
        imageUrl,
        revisedPrompt,
        cost,
        remainingRequests: Math.max(0, this.config.maxRequestsPerUser - updatedStats.requestsToday),
        remainingBudget: Math.max(0, this.config.maxDailyCost - updatedStats.costToday),
        usageInfo: {
          requestsToday: updatedStats.requestsToday,
          costToday: updatedStats.costToday,
          requestsThisUser: updatedStats.requestsToday
        }
      };

    } catch (error) {
      logger.error('❌ OpenAI generation failed', { error });
      
      const userId = request.userId || 'anonymous';
      const usageCheck = await this.checkUsageLimits(userId);
      return {
        success: false,
        cost: 0,
        remainingRequests: usageCheck.remainingRequests,
        remainingBudget: usageCheck.remainingBudget,
        errorMessage: `Generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        usageInfo: {
          requestsToday: usageCheck.stats.requestsToday,
          costToday: usageCheck.stats.costToday,
          requestsThisUser: usageCheck.stats.requestsThisUser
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
  private async recordUsage(userId: string, cost: number): Promise<void> {
    const today = new Date().toISOString().split('T')[0];

    try {
      const { error } = await supabase
        .from('ai_usage_stats')
        .upsert({
          user_id: userId,
          date: today,
          requests_count: 1,
          cost_cents: cost,
          last_request_at: new Date().toISOString()
        }, {
          onConflict: 'user_id,date',
          ignoreDuplicates: false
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
      let { data, error } = await supabase
        .from('ai_usage_stats')
        .select('*')
        .eq('user_id', userId)
        .eq('date', today)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
        throw error;
      }

      if (!data) {
        // Create new stats record
        const newStats = {
          user_id: userId,
          date: today,
          requests_count: 0,
          cost_cents: 0,
          total_requests: 0,
          total_cost_cents: 0,
          last_request_at: new Date().toISOString()
        };

        const { data: created, error: createError } = await supabase
          .from('ai_usage_stats')
          .insert(newStats)
          .select()
          .single();

        if (createError) throw createError;
        
        return {
          userId: created.user_id,
          requestsToday: created.requests_count,
          costToday: created.cost_cents,
          totalRequests: created.total_requests,
          totalCost: created.total_cost_cents,
          lastRequestAt: created.last_request_at,
          dailyLimit: this.config.maxRequestsPerUser,
          budgetLimit: this.config.maxDailyCost
        };
      }

      return {
        userId: data.user_id,
        requestsToday: data.requests_count,
        costToday: data.cost_cents,
        totalRequests: data.total_requests,
        totalCost: data.total_cost_cents,
        lastRequestAt: data.last_request_at,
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
      let { data, error } = await supabase
        .from('ai_usage_stats')
        .select('requests_count, cost_cents')
        .eq('date', today);

      if (error) throw error;

      const total = data.reduce(
        (acc, row) => ({
          requests: acc.requests + (row.requests_count || 0),
          cost: acc.cost + (row.cost_cents || 0)
        }),
        { requests: 0, cost: 0 }
      );

      return total;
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

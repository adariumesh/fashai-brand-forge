
// OpenAI Service - Server-side generation via Supabase Edge Functions
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface OpenAIConfig {
  model: 'dall-e-3' | 'dall-e-2';
  maxRequestsPerUser: number;
  maxRequestsPerDay: number;
  costPerRequest: number; // in cents
  maxDailyCost: number; // in cents
}

export interface GenerationRequest {
  prompt: string;
  model?: 'dall-e-3' | 'dall-e-2';
  size?: '1024x1024' | '1024x1792' | '1792x1024';
  quality?: 'standard' | 'hd';
  style?: 'vivid' | 'natural';
  userId?: string;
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
    costToday: number;
    requestsThisUser: number;
  };
}

export interface UsageStats {
  userId: string;
  requestsToday: number;
  costToday: number;
  totalRequests: number;
  totalCost: number;
  lastRequestAt: string;
  dailyLimit: number;
  budgetLimit: number;
}

export class OpenAIService {
  private config: OpenAIConfig;

  constructor() {
    this.config = {
      model: 'dall-e-3',
      maxRequestsPerUser: 10, // per day per user
      maxRequestsPerDay: 100, // total per day
      costPerRequest: 4, // ~$0.04 for DALL-E 3 standard
      maxDailyCost: 2000, // $20 daily budget
    };
  }

  /**
   * Check if service is properly configured (via Edge Functions)
   */
  isConfigured(): boolean {
    // Service is considered configured if Supabase client is available
    // API key validation happens server-side in Edge Functions
    return !!supabase;
  }

  /**
   * Generate image with OpenAI DALL-E 3
   */
  async generateImage(request: GenerationRequest): Promise<GenerationResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        cost: 0,
        remainingRequests: 0,
        remainingBudget: 0,
        errorMessage: 'Supabase client not available. Cannot access AI generation service.',
        usageInfo: { requestsToday: 0, costToday: 0, requestsThisUser: 0 }
      };
    }

    try {
      // Check usage limits before making request
      const userId = request.userId || 'anonymous';
      const usageCheck = await this.checkUsageLimits(userId);
      
      if (!usageCheck.canProceed) {
        return {
          success: false,
          cost: 0,
          remainingRequests: usageCheck.remainingRequests,
          remainingBudget: usageCheck.remainingBudget,
          errorMessage: usageCheck.errorMessage,
          usageInfo: {
            requestsToday: usageCheck.stats.requestsToday,
            costToday: usageCheck.stats.costToday,
            requestsThisUser: usageCheck.stats.requestsThisUser
          }
        };
      }

      logger.info('🎨 Generating image with OpenAI DALL-E 3 via Edge Function:', request.prompt);

      // Call Supabase Edge Function instead of direct API call
      const { data, error } = await supabase.functions.invoke('quick-generate', {
        body: {
          prompt: request.prompt,
          model: request.model || this.config.model,
          size: request.size || '1024x1024',
          quality: request.quality || 'standard',
          style: request.style || 'vivid',
          response_format: 'url'
        }
      });

      if (error) {
        logger.error('❌ Edge Function error:', { error });
        
        let errorMessage = 'AI generation failed';
        if (error.message?.includes('429')) {
          errorMessage = 'AI service is busy. Please try again in a few minutes.';
        } else if (error.message?.includes('400')) {
          errorMessage = 'Your prompt violates content policy. Please try a different description.';
        } else if (error.message?.includes('401')) {
          errorMessage = 'AI service authentication failed. Please try again later.';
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

      const imageUrl = data?.imageUrl;
      const revisedPrompt = data?.revisedPrompt;

      if (!imageUrl) {
        throw new Error('No image URL returned from AI service');
      }

      // Calculate cost based on model and quality
      const cost = this.calculateCost(request.model || this.config.model, request.quality || 'standard');

      // Record usage
      await this.recordUsage(userId, cost);

      // Update remaining limits
      const updatedStats = await this.getUserUsageStats(userId);

      logger.info('✅ Image generated successfully:', imageUrl);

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
      logger.error('❌ OpenAI generation failed:', { error });
      
      const userId = request.userId || 'anonymous';
      const usageCheck = await this.checkUsageLimits(userId);
      return {
        success: false,
        cost: 0,
        remainingRequests: usageCheck.remainingRequests,
        remainingBudget: usageCheck.remainingBudget,
        errorMessage: `Generation failed: ${error.message}`,
        usageInfo: {
          requestsToday: usageCheck.stats.requestsToday,
          costToday: usageCheck.stats.costToday,
          requestsThisUser: usageCheck.stats.requestsThisUser
        }
      };
    }
  }

  /**
   * Check usage limits before making request
   */
  private async checkUsageLimits(userId: string): Promise<{
    canProceed: boolean;
    remainingRequests: number;
    remainingBudget: number;
    errorMessage?: string;
    stats: UsageStats;
  }> {
    try {
      const stats = await this.getUserUsageStats(userId);
      const dailyStats = await this.getDailyUsageStats();

      // Check user limits
      if (stats.requestsToday >= this.config.maxRequestsPerUser) {
        return {
          canProceed: false,
          remainingRequests: 0,
          remainingBudget: Math.max(0, this.config.maxDailyCost - stats.costToday),
          errorMessage: `Daily limit reached (${this.config.maxRequestsPerUser} images per day). Try again tomorrow!`,
          stats
        };
      }

      // Check daily budget
      if (stats.costToday >= this.config.maxDailyCost) {
        return {
          canProceed: false,
          remainingRequests: Math.max(0, this.config.maxRequestsPerUser - stats.requestsToday),
          remainingBudget: 0,
          errorMessage: 'Daily budget exceeded. Try again tomorrow!',
          stats
        };
      }

      // Check global daily limits
      if (dailyStats.requests >= this.config.maxRequestsPerDay) {
        return {
          canProceed: false,
          remainingRequests: Math.max(0, this.config.maxRequestsPerUser - stats.requestsToday),
          remainingBudget: Math.max(0, this.config.maxDailyCost - stats.costToday),
          errorMessage: 'Service is at daily capacity. Please try again tomorrow.',
          stats
        };
      }

      return {
        canProceed: true,
        remainingRequests: this.config.maxRequestsPerUser - stats.requestsToday,
        remainingBudget: this.config.maxDailyCost - stats.costToday,
        stats
      };

    } catch (error) {
      logger.error('Error checking usage limits:', { error });
      // On error, allow the request but log it
      const defaultStats: UsageStats = {
        userId,
        requestsToday: 0,
        costToday: 0,
        totalRequests: 0,
        totalCost: 0,
        lastRequestAt: new Date().toISOString(),
        dailyLimit: this.config.maxRequestsPerUser,
        budgetLimit: this.config.maxDailyCost
      };

      return {
        canProceed: true,
        remainingRequests: this.config.maxRequestsPerUser,
        remainingBudget: this.config.maxDailyCost,
        stats: defaultStats
      };
    }
  }

  /**
   * Get user usage statistics
   */
  private async getUserUsageStats(userId: string): Promise<UsageStats> {
    const today = new Date().toISOString().split('T')[0];

    try {
      const { data, error } = await supabase
        .from('ai_usage_stats')
        .select('*')
        .eq('user_id', userId)
        .eq('date', today)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
        throw error;
      }

      if (!data) {
        // Create new record for today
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
      logger.error('Error getting user usage stats:', { error });
      // Return default stats on error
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
      const { data, error } = await supabase
        .from('ai_usage_stats')
        .select('requests_count, cost_cents')
        .eq('date', today);

      if (error) throw error;

      const total = data.reduce(
        (acc, row) => ({
          requests: acc.requests + row.requests_count,
          cost: acc.cost + row.cost_cents
        }),
        { requests: 0, cost: 0 }
      );

      return total;

    } catch (error) {
      logger.error('Error getting daily usage stats:', { error });
      return { requests: 0, cost: 0 };
    }
  }

  /**
   * Record usage after successful generation
   */
  private async recordUsage(userId: string, cost: number): Promise<void> {
    const today = new Date().toISOString().split('T')[0];

    try {
      const { error } = await supabase.rpc('increment_ai_usage', {
        p_user_id: userId,
        p_date: today,
        p_cost_cents: cost
      });

      if (error) throw error;

    } catch (error) {
      logger.error('Error recording usage:', { error });
      // Don't throw - this shouldn't block the user
    }
  }

  /**
   * Calculate cost based on model and quality
   */
  private calculateCost(model: string, quality: string): number {
    // DALL-E 3 pricing (as of 2024)
    if (model === 'dall-e-3') {
      return quality === 'hd' ? 8 : 4; // 8 cents for HD, 4 cents for standard
    }
    // DALL-E 2 pricing
    return 2; // 2 cents for DALL-E 2
  }

  /**
   * Enhance prompt using advanced commercial enhancement system
   */
  private enhancePrompt(prompt: string, style?: 'vivid' | 'natural'): string {
    // Simple fallback enhancement for basic cases
    const qualityModifiers = [
      'high quality', 'detailed', 'professional', 'clean',
      'modern', 'vibrant', 'sharp focus'
    ];

    const hasQualityModifier = qualityModifiers.some(modifier => 
      prompt.toLowerCase().includes(modifier)
    );

    if (!hasQualityModifier) {
      prompt += ', high quality, detailed, professional';
    }

    // Ensure it's suitable for t-shirt/product design
    if (!prompt.toLowerCase().includes('design') && !prompt.toLowerCase().includes('logo')) {
      prompt += ', suitable for t-shirt design, transparent background, no background';
    }

    return prompt;
  }

  /**
   * Get current usage limits configuration
   */
  getUsageLimits(): OpenAIConfig {
    return { ...this.config };
  }

  /**
   * Update usage limits (for admin use)
   */
  updateUsageLimits(updates: Partial<OpenAIConfig>): void {
    this.config = { ...this.config, ...updates };
  }

  /**
   * Get user's current usage status
   */
  async getUserUsageStatus(userId: string): Promise<{
    requestsUsed: number;
    requestsRemaining: number;
    costUsed: number;
    budgetRemaining: number;
    percentage: number;
  }> {
    const stats = await this.getUserUsageStats(userId);
    
    return {
      requestsUsed: stats.requestsToday,
      requestsRemaining: Math.max(0, this.config.maxRequestsPerUser - stats.requestsToday),
      costUsed: stats.costToday,
      budgetRemaining: Math.max(0, this.config.maxDailyCost - stats.costToday),
      percentage: Math.round((stats.requestsToday / this.config.maxRequestsPerUser) * 100)
    };
  }
}

// Export singleton instance
export const openaiService = new OpenAIService();

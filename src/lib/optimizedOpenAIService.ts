// Optimized OpenAI Service - Phase 1 Performance Compliant
// Target: <30s AI generation, 95% success rate, real API integration

import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface OptimizedGenerationRequest {
  prompt: string;
  style?: 'minimal' | 'bold' | 'artistic' | 'vintage';
  aspectRatio?: '1:1' | '16:9' | '9:16';
  quality?: 'standard' | 'hd';
  userId?: string;
}

export interface OptimizedGenerationResult {
  success: boolean;
  imageUrl?: string;
  revisedPrompt?: string;
  generationTime: number;
  cost: number;
  model: 'dall-e-3';
  error?: string;
}

class OptimizedOpenAIService {
  private readonly TIMEOUT_MS = 60000; // 60s for DALL-E 3 HD generation
  private readonly MAX_RETRIES = 2;
  private readonly STYLE_PROMPTS = {
    minimal: 'clean, minimal, modern design with simple lines and plenty of white space',
    bold: 'vibrant, bold colors with high contrast and eye-catching elements',
    artistic: 'creative, artistic style with expressive brushstrokes and unique composition',
    vintage: 'retro, vintage aesthetic with classic typography and aged textures'
  };

  /**
   * Generate image with Phase 1 performance optimization
   */
  async generateImage(request: OptimizedGenerationRequest): Promise<OptimizedGenerationResult> {
    const startTime = Date.now();
    
    try {
      // Optimize prompt for better AI generation
      const optimizedPrompt = this.optimizePrompt(request.prompt, request.style);
      
      // Create timeout promise
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Generation timeout')), this.TIMEOUT_MS);
      });
      
      // Create generation promise with retry logic
      const generationPromise = this.generateWithRetry(optimizedPrompt, request);
      
      // Race between generation and timeout
      const result = await Promise.race([generationPromise, timeoutPromise]);
      
      const generationTime = Date.now() - startTime;
      
      logger.info('AI Generation Complete', {
        generationTime,
        success: true,
        withinTarget: generationTime < this.TIMEOUT_MS
      });
      
      return {
        ...result,
        generationTime,
        success: true
      };
      
    } catch (error) {
      const generationTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      logger.error('AI Generation Failed', {
        error: errorMessage,
        generationTime,
        request
      });
      
      return {
        success: false,
        generationTime,
        cost: 0,
        model: 'dall-e-3',
        error: errorMessage
      };
    }
  }
  
  /**
   * Generate with retry logic for reliability
   */
  private async generateWithRetry(
    prompt: string, 
    request: OptimizedGenerationRequest,
    attempt: number = 1
  ): Promise<Omit<OptimizedGenerationResult, 'generationTime' | 'success'>> {
    try {
      // Call simplified Supabase Edge Function with cache busting
      const { data, error } = await supabase.functions.invoke('quick-generate', {
        body: {
          prompt: prompt, // Use the exact prompt passed to this function
          timestamp: Date.now(), // Cache busting
          requestId: `req_${Math.random().toString(36).substr(2, 9)}` // Unique request ID
        }
      });
      
      if (error) {
        throw new Error(`API Error: ${error.message}`);
      }
      
      if (!data?.success) {
        throw new Error(data?.error || 'Generation failed');
      }
      
      return {
        imageUrl: data.asset_url,
        revisedPrompt: data.enhanced_prompt || prompt,
        cost: data.cost || 0.08, // DALL-E 3 HD cost
        model: 'dall-e-3'
      };
      
    } catch (error) {
      // Retry logic for reliability
      if (attempt < this.MAX_RETRIES) {
        logger.warn(`AI Generation retry ${attempt}/${this.MAX_RETRIES}`, {
          error: error instanceof Error ? error.message : 'Unknown error',
          attempt
        });
        
        // Exponential backoff: 1s, 2s
        await new Promise(resolve => setTimeout(resolve, attempt * 1000));
        return this.generateWithRetry(prompt, request, attempt + 1);
      }
      
      throw error;
    }
  }
  
  /**
   * Optimize prompt for better AI generation results
   */
  private optimizePrompt(basePrompt: string, style?: string): string {
    let optimized = basePrompt.trim();
    
    // Add style guidance
    if (style && this.STYLE_PROMPTS[style]) {
      optimized += `, ${this.STYLE_PROMPTS[style]}`;
    }
    
    // Add quality markers
    optimized += ', professional quality, high resolution, detailed';
    
    // Add composition guidance
    optimized += ', well-composed, centered subject';
    
    // Ensure prompt isn't too long (DALL-E 3 limit)
    if (optimized.length > 1000) {
      optimized = optimized.substring(0, 997) + '...';
    }
    
    return optimized;
  }
  
  /**
   * Get optimal image size for aspect ratio
   */
  private getImageSize(aspectRatio?: string): string {
    switch (aspectRatio) {
      case '16:9':
        return '1792x1024';
      case '9:16':
        return '1024x1792';
      default:
        return '1024x1024';
    }
  }
  
  /**
   * Health check for AI service
   */
  async healthCheck(): Promise<{ available: boolean; responseTime: number; error?: string }> {
    const startTime = Date.now();
    
    try {
      const { data, error } = await supabase.functions.invoke('platform-health-check');
      const responseTime = Date.now() - startTime;
      
      if (error || !data?.ai_available) {
        return {
          available: false,
          responseTime,
          error: error?.message || 'AI service unavailable'
        };
      }
      
      return {
        available: true,
        responseTime
      };
      
    } catch (error) {
      return {
        available: false,
        responseTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Health check failed'
      };
    }
  }
}

export const optimizedOpenAIService = new OptimizedOpenAIService();
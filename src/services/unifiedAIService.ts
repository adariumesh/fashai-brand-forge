/**
 * Unified AI Service
 * Consolidates all AI operations: generation, enhancement, conversation, optimization
 * Replaces multiple overlapping services with single production-ready solution
 */

import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

// Unified types
export interface AIGenerationRequest {
  prompt: string;
  userId?: string;
  options?: {
    model?: 'dalle3' | 'sd3';
    size?: '1024x1024' | '1024x1792' | '1792x1024';
    quality?: 'standard' | 'hd';
    style?: 'minimal' | 'bold' | 'artistic' | 'vintage' | 'streetwear';
    placement?: 'front_chest' | 'tshirt_back' | 'oversized_tshirt_back' | 'hoodie_back' | 'sleeve';
    printOptimized?: boolean;
  };
}

export interface AIGenerationResult {
  success: boolean;
  imageUrl?: string;
  revisedPrompt?: string;
  metadata: {
    model: string;
    cost: number;
    processingTime: number;
    qualityScore: number;
    printReady: boolean;
    placementOptimized: boolean;
    dimensions: { width: number; height: number };
  };
  error?: string;
}

export interface AIConversationRequest {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  context?: Record<string, unknown>;
  analysisType?: 'conversation_completeness' | 'prompt_optimization' | 'design_analysis';
}

export interface AIConversationResult {
  success: boolean;
  response?: string;
  analysis?: {
    completeness: number;
    missingFields: string[];
    extractedContext: Record<string, unknown>;
    recommendations: string[];
  };
  optimizedPrompt?: string;
  error?: string;
}

export interface AIEnhancementRequest {
  imageUrl: string;
  options?: {
    targetWidth?: number;
    targetHeight?: number;
    quality?: 'high' | 'medium' | 'fast';
    printOptimization?: boolean;
  };
}

export interface AIEnhancementResult {
  success: boolean;
  enhancedImageUrl?: string;
  metadata: {
    processingTime: number;
    scaleFactor: number;
    originalDimensions: { width: number; height: number };
    enhancedDimensions: { width: number; height: number };
    printReady: boolean;
  };
  error?: string;
}

class UnifiedAIService {
  private readonly TIMEOUT_MS = 60000; // 60 second timeout
  private readonly MAX_RETRIES = 2;
  private readonly rateLimits = new Map<string, { count: number; resetTime: number }>();

  // Placement specifications for print optimization
  private readonly placementSpecs = {
    'oversized_tshirt_back': {
      dimensions: '12x16 inches',
      safeArea: '10x14 inches',
      optimalSize: '1792x1024',
      printMethod: 'screen printing'
    },
    'front_chest': {
      dimensions: '4x6 inches',
      safeArea: '3x5 inches',
      optimalSize: '1024x1024',
      printMethod: 'screen printing or embroidery'
    },
    'tshirt_back': {
      dimensions: '10x12 inches',
      safeArea: '8x10 inches',
      optimalSize: '1024x1024',
      printMethod: 'screen printing or DTG'
    }
  };

  // Style enhancement prompts
  private readonly stylePrompts = {
    minimal: 'clean, minimal, modern design with simple lines and plenty of white space',
    bold: 'vibrant, bold colors with high contrast and eye-catching elements',
    artistic: 'creative, artistic style with expressive brushstrokes and unique composition',
    vintage: 'retro, vintage aesthetic with classic typography and aged textures',
    streetwear: 'urban streetwear style with bold graphics and modern edge'
  };

  /**
   * Main AI generation method - replaces all individual generation services
   */
  async generateImage(request: AIGenerationRequest): Promise<AIGenerationResult> {
    const startTime = Date.now();
    
    try {
      // Rate limiting check
      if (!this.checkRateLimit(request.userId)) {
        throw new Error('Rate limit exceeded. Please wait before making another request.');
      }

      // Log generation request
      logger.business('AI generation started', {
        userId: request.userId,
        model: request.options?.model || 'dalle3',
        placement: request.options?.placement,
        printOptimized: request.options?.printOptimized
      });

      // Optimize prompt based on options
      const optimizedPrompt = this.optimizePrompt(request.prompt, request.options);

      // Choose optimal generation method
      const result = await this.performGeneration(optimizedPrompt, request);

      const processingTime = Date.now() - startTime;

      // Log successful generation
      logger.business('AI generation completed', {
        userId: request.userId,
        model: result.metadata.model,
        processingTime,
        cost: result.metadata.cost,
        success: result.success
      });

      return {
        ...result,
        metadata: {
          ...result.metadata,
          processingTime
        }
      };

    } catch (error) {
      const processingTime = Date.now() - startTime;
      
      logger.error('AI generation failed', {
        error: error instanceof Error ? error.message : String(error),
        userId: request.userId,
        processingTime,
        prompt: request.prompt.substring(0, 100)
      });

      return {
        success: false,
        metadata: {
          model: request.options?.model || 'dalle3',
          cost: 0,
          processingTime,
          qualityScore: 0,
          printReady: false,
          placementOptimized: false,
          dimensions: { width: 0, height: 0 }
        },
        error: error instanceof Error ? error.message : 'Generation failed'
      };
    }
  }

  /**
   * AI-powered conversation analysis - replaces OCIL conversation logic
   */
  async analyzeConversation(request: AIConversationRequest): Promise<AIConversationResult> {
    try {
      logger.info('AI conversation analysis started', {
        messageCount: request.messages.length,
        analysisType: request.analysisType
      });

      const { data, error } = await supabase.functions.invoke('ai-prompt-enhancement', {
        body: {
          messages: request.messages,
          context: request.context,
          analysisType: request.analysisType || 'conversation_completeness'
        }
      });

      if (error) throw error;

      return {
        success: true,
        response: data.response,
        analysis: {
          completeness: data.completeness || 0.5,
          missingFields: data.missingFields || [],
          extractedContext: data.extractedContext || {},
          recommendations: data.recommendations || []
        },
        optimizedPrompt: data.optimizedPrompt
      };

    } catch (error) {
      logger.error('AI conversation analysis failed', {
        error: error instanceof Error ? error.message : String(error)
      });

      // Fallback to rule-based analysis
      return this.fallbackConversationAnalysis(request);
    }
  }

  /**
   * AI-powered image enhancement - replaces enhancement services
   */
  async enhanceImage(request: AIEnhancementRequest): Promise<AIEnhancementResult> {
    const startTime = Date.now();
    
    try {
      logger.info('AI image enhancement started', {
        imageUrl: request.imageUrl,
        targetWidth: request.options?.targetWidth,
        quality: request.options?.quality
      });

      const { data, error } = await supabase.functions.invoke('remove-background', {
        body: {
          imageUrl: request.imageUrl,
          enhance: true,
          options: request.options
        }
      });

      if (error) throw error;

      const processingTime = Date.now() - startTime;

      return {
        success: true,
        enhancedImageUrl: data.processedImage,
        metadata: {
          processingTime,
          scaleFactor: data.scaleFactor || 1,
          originalDimensions: data.originalDimensions || { width: 1024, height: 1024 },
          enhancedDimensions: data.enhancedDimensions || { width: 1024, height: 1024 },
          printReady: data.printReady || false
        }
      };

    } catch (error) {
      const processingTime = Date.now() - startTime;
      
      logger.error('AI image enhancement failed', {
        error: error instanceof Error ? error.message : String(error),
        processingTime
      });

      return {
        success: false,
        metadata: {
          processingTime,
          scaleFactor: 1,
          originalDimensions: { width: 0, height: 0 },
          enhancedDimensions: { width: 0, height: 0 },
          printReady: false
        },
        error: error instanceof Error ? error.message : 'Enhancement failed'
      };
    }
  }

  /**
   * Comprehensive prompt optimization
   */
  private optimizePrompt(basePrompt: string, options?: AIGenerationRequest['options']): string {
    let optimizedPrompt = basePrompt;

    // Add style enhancement
    if (options?.style && this.stylePrompts[options.style]) {
      optimizedPrompt += `, ${this.stylePrompts[options.style]}`;
    }

    // Add placement optimization
    if (options?.placement && options.printOptimized) {
      const spec = this.placementSpecs[options.placement];
      if (spec) {
        optimizedPrompt += `, optimized for ${spec.dimensions} print area, ${spec.printMethod}`;
      }
    }

    // Add print-specific optimizations
    if (options?.printOptimized) {
      optimizedPrompt += ', high contrast for screen printing, bold clear elements, 300 DPI quality, vector-style graphics';
    }

    // Add quality modifiers
    if (options?.quality === 'hd') {
      optimizedPrompt += ', highly detailed, professional quality';
    }

    return optimizedPrompt;
  }

  /**
   * Perform actual generation using best available method
   */
  private async performGeneration(
    prompt: string, 
    request: AIGenerationRequest
  ): Promise<Omit<AIGenerationResult, 'metadata'> & { metadata: Omit<AIGenerationResult['metadata'], 'processingTime'> }> {
    try {
      // Use existing Supabase Edge Function
      const { data, error } = await supabase.functions.invoke('quick-generate', {
        body: {
          prompt,
          size: request.options?.size || '1024x1024',
          quality: request.options?.quality || 'standard',
          userId: request.userId
        }
      });

      if (error) throw error;

      return {
        success: true,
        imageUrl: data.imageUrl,
        revisedPrompt: data.revisedPrompt,
        metadata: {
          model: 'dalle3',
          cost: 0.040,
          qualityScore: 0.9,
          printReady: !!request.options?.printOptimized,
          placementOptimized: !!request.options?.placement,
          dimensions: { width: 1024, height: 1024 }
        }
      };

    } catch (error) {
      throw new Error(`Generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Rate limiting implementation
   */
  private checkRateLimit(userId?: string): boolean {
    if (!userId) return true; // Allow anonymous users with basic limits

    const now = Date.now();
    const userLimit = this.rateLimits.get(userId);

    if (!userLimit || now > userLimit.resetTime) {
      // Reset or create new limit
      this.rateLimits.set(userId, {
        count: 1,
        resetTime: now + (60 * 60 * 1000) // 1 hour
      });
      return true;
    }

    if (userLimit.count >= 50) { // 50 requests per hour
      return false;
    }

    userLimit.count++;
    return true;
  }

  /**
   * Fallback conversation analysis for when AI fails
   */
  private fallbackConversationAnalysis(request: AIConversationRequest): AIConversationResult {
    const lastMessage = request.messages[request.messages.length - 1]?.content || '';
    const prompt = lastMessage.toLowerCase();

    let completeness = 0.3;
    const missingFields: string[] = [];

    // Basic analysis
    if (!prompt.includes('style') && !prompt.includes('vintage') && !prompt.includes('modern')) {
      missingFields.push('style');
    } else {
      completeness += 0.2;
    }

    if (!prompt.includes('placement') && !prompt.includes('front') && !prompt.includes('back')) {
      missingFields.push('placement');
    } else {
      completeness += 0.2;
    }

    if (prompt.split(' ').length > 10) {
      completeness += 0.2;
    }

    return {
      success: true,
      analysis: {
        completeness,
        missingFields,
        extractedContext: {},
        recommendations: missingFields.length > 0 ? 
          [`Please specify: ${missingFields.join(', ')}`] : []
      }
    };
  }

  /**
   * Health check for the unified service
   */
  async healthCheck(): Promise<{ 
    available: boolean; 
    services: Record<string, boolean>; 
    latency?: number; 
    error?: string; 
  }> {
    const startTime = Date.now();
    
    try {
      // Test core services
      const tests = await Promise.allSettled([
        supabase.functions.invoke('quick-generate', { body: { test: true } }),
        supabase.functions.invoke('ai-prompt-enhancement', { body: { test: true } }),
        supabase.functions.invoke('remove-background', { body: { test: true } })
      ]);

      const services = {
        generation: tests[0].status === 'fulfilled',
        analysis: tests[1].status === 'fulfilled',
        enhancement: tests[2].status === 'fulfilled'
      };

      const latency = Date.now() - startTime;
      const allAvailable = Object.values(services).every(Boolean);

      return {
        available: allAvailable,
        services,
        latency
      };

    } catch (error) {
      return {
        available: false,
        services: { generation: false, analysis: false, enhancement: false },
        error: error instanceof Error ? error.message : 'Health check failed'
      };
    }
  }
}

// Export singleton instance
export const unifiedAI = new UnifiedAIService();

// Export types
export type {
  AIGenerationRequest,
  AIGenerationResult,
  AIConversationRequest,
  AIConversationResult,
  AIEnhancementRequest,
  AIEnhancementResult
};

export default unifiedAI;
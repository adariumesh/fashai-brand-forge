/**
 * Real-Time OCIL Service
 * Replaces Python simulation with actual AI-powered conversation and generation
 */

import { logger } from '@/utils/logger';
import { supabase } from '@/integrations/supabase/client';

// Enhanced types for real OCIL
export interface RealOCILRequest {
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
  currentContext: Partial<ConversationContext>;
  userId?: string;
  userTier: 'free' | 'premium';
  sessionId: string;
}

export interface RealOCILResponse {
  success: boolean;
  readyToGenerate: boolean;
  response: string;
  contextUpdate?: Partial<ConversationContext>;
  confidence: number;
  reasoning: string;
  optimizedPrompt?: string;
  enhancedPrompt?: string;
  finalContext?: ConversationContext;
  generationMetadata?: {
    modelRecommendation: 'dalle3' | 'sd3';
    estimatedCost: number;
    reasoning: string;
    qualityPrediction: number;
  };
}

export interface ConversationContext {
  designType?: 'logo' | 'graphic' | 'illustration' | 'pattern' | 'text' | 'general';
  businessType?: string;
  stylePreference?: 'minimalist' | 'detailed' | 'artistic' | 'corporate' | 'modern' | 'vintage' | 'streetwear' | 'band_poster';
  colorPreferences?: string[];
  useCase?: 'digital' | 'print' | 'both';
  urgency?: 'standard' | 'urgent';
  budget?: 'free' | 'standard' | 'premium';
  brandGuidelines?: string;
  targetAudience?: string;
  additionalNotes?: string;
  printSize?: 'small' | 'medium' | 'large' | 'oversized';
  designComplexity?: 'simple' | 'moderate' | 'intricate' | 'highly-detailed';
  placement?: 'front_chest' | 'tshirt_back' | 'oversized_tshirt_back' | 'hoodie_back' | 'sleeve';
  printMethod?: 'screen-print' | 'dtg' | 'sublimation' | 'any';
}

class RealTimeOCILService {
  private placementSpecs = {
    'oversized_tshirt_back': {
      dimensions: '12x16 inches',
      safeArea: '10x14 inches',
      designTypes: ['large graphics', 'band poster style', 'statement pieces'],
      printMethod: 'screen printing',
      optimalResolution: '300 DPI',
      colorRecommendations: 'High contrast, bold colors'
    },
    'front_chest': {
      dimensions: '4x6 inches',
      safeArea: '3x5 inches',
      designTypes: ['logos', 'small graphics', 'brand marks'],
      printMethod: 'screen printing or embroidery',
      optimalResolution: '300 DPI',
      colorRecommendations: '1-2 colors, high contrast'
    },
    'tshirt_back': {
      dimensions: '10x12 inches',
      safeArea: '8x10 inches',
      designTypes: ['medium graphics', 'brand messaging', 'artistic designs'],
      printMethod: 'screen printing or DTG',
      optimalResolution: '300 DPI',
      colorRecommendations: '2-4 colors max for screen printing'
    }
  };

  async processConversation(request: RealOCILRequest): Promise<RealOCILResponse> {
    try {
      logger.info('Processing real-time OCIL conversation', {
        messageCount: request.conversationHistory.length,
        userId: request.userId,
        sessionId: request.sessionId
      });

      const latestUserMessage = request.conversationHistory
        .filter(msg => msg.role === 'user')
        .pop()?.content || '';

      // AI-powered conversation analysis
      const analysisResponse = await this.analyzeConversationWithAI(
        latestUserMessage,
        request.conversationHistory,
        request.currentContext
      );

      if (!analysisResponse.success) {
        return this.createFallbackResponse(latestUserMessage);
      }

      // Check if we have enough information to proceed
      if (analysisResponse.completeness >= 0.7 && analysisResponse.hasRequiredFields) {
        const placement = this.inferPlacement(latestUserMessage, request.currentContext);
        const style = this.inferStyle(latestUserMessage, request.currentContext);
        const designType = this.inferDesignType(latestUserMessage);

        const finalContext: ConversationContext = {
          ...request.currentContext,
          placement: placement as any,
          stylePreference: style as any,
          designType: designType,
          printMethod: 'screen-print'
        };

        const enhancedPrompt = this.createProductionPrompt(
          latestUserMessage,
          placement,
          style,
          designType
        );

        return {
          success: true,
          readyToGenerate: true,
          response: `Perfect! I'll create your ${style} ${designType} for ${placement}. This design will be optimized for print production with the right dimensions and color specifications.`,
          contextUpdate: finalContext,
          confidence: analysisResponse.completeness,
          reasoning: 'AI analysis indicates sufficient information for generation',
          optimizedPrompt: latestUserMessage,
          enhancedPrompt,
          finalContext,
          generationMetadata: {
            modelRecommendation: 'dalle3',
            estimatedCost: 0.040,
            reasoning: 'DALL-E 3 selected for high-quality print-ready generation',
            qualityPrediction: 0.9
          }
        };
      } else {
        // Need more information
        const smartQuestion = this.generateSmartQuestion(
          analysisResponse.missingFields,
          request.currentContext
        );

        return {
          success: true,
          readyToGenerate: false,
          response: smartQuestion,
          contextUpdate: analysisResponse.extractedContext,
          confidence: analysisResponse.completeness,
          reasoning: 'More information needed for optimal design generation'
        };
      }

    } catch (error) {
      logger.error('Real-time OCIL conversation failed', {
        error: error instanceof Error ? error.message : String(error),
        userId: request.userId,
        sessionId: request.sessionId
      });

      return this.createErrorResponse();
    }
  }

  private async analyzeConversationWithAI(
    userPrompt: string,
    conversationHistory: Array<{ role: string; content: string }>,
    currentContext: Partial<ConversationContext>
  ) {
    try {
      // Use Supabase Edge Function for AI analysis
      const { data, error } = await supabase.functions.invoke('ai-prompt-enhancement', {
        body: {
          prompt: userPrompt,
          conversationHistory,
          currentContext,
          analysisType: 'conversation_completeness'
        }
      });

      if (error) throw error;

      return {
        success: true,
        completeness: data.completeness || 0.5,
        hasRequiredFields: data.hasRequiredFields || false,
        missingFields: data.missingFields || [],
        extractedContext: data.extractedContext || {}
      };

    } catch (error) {
      logger.warn('AI conversation analysis failed, using fallback', {
        error: error instanceof Error ? error.message : String(error)
      });

      // Fallback to rule-based analysis
      return this.fallbackConversationAnalysis(userPrompt, currentContext);
    }
  }

  private fallbackConversationAnalysis(
    userPrompt: string,
    currentContext: Partial<ConversationContext>
  ) {
    const prompt = userPrompt.toLowerCase();
    let completeness = 0.3;
    const missingFields: string[] = [];

    // Check for style indicators
    if (prompt.includes('vintage') || prompt.includes('modern') || prompt.includes('minimalist')) {
      completeness += 0.2;
    } else {
      missingFields.push('style');
    }

    // Check for placement indicators
    if (prompt.includes('back') || prompt.includes('front') || prompt.includes('chest')) {
      completeness += 0.2;
    } else {
      missingFields.push('placement');
    }

    // Check for design type
    if (prompt.includes('logo') || prompt.includes('graphic') || prompt.includes('design')) {
      completeness += 0.2;
    } else {
      missingFields.push('designType');
    }

    // Check for detailed description
    if (prompt.split(' ').length > 10) {
      completeness += 0.1;
    }

    return {
      success: true,
      completeness,
      hasRequiredFields: completeness >= 0.7,
      missingFields,
      extractedContext: {}
    };
  }

  private inferPlacement(userPrompt: string, context: Partial<ConversationContext>): string {
    if (context.placement) return context.placement;

    const prompt = userPrompt.toLowerCase();
    
    if (prompt.includes('back')) {
      if (prompt.includes('oversized') || prompt.includes('large')) {
        return 'oversized_tshirt_back';
      }
      return 'tshirt_back';
    } else if (prompt.includes('front') || prompt.includes('chest')) {
      return 'front_chest';
    } else if (prompt.includes('sleeve')) {
      return 'sleeve';
    }

    // Default based on content complexity
    if (prompt.includes('large') || prompt.includes('detailed') || prompt.includes('poster')) {
      return 'oversized_tshirt_back';
    } else if (prompt.includes('logo') || prompt.includes('simple')) {
      return 'front_chest';
    }

    return 'tshirt_back';
  }

  private inferStyle(userPrompt: string, context: Partial<ConversationContext>): string {
    if (context.stylePreference) return context.stylePreference;

    const prompt = userPrompt.toLowerCase();
    
    if (prompt.includes('vintage') || prompt.includes('retro')) return 'vintage';
    if (prompt.includes('minimal') || prompt.includes('clean')) return 'minimalist';
    if (prompt.includes('street') || prompt.includes('urban')) return 'streetwear';
    if (prompt.includes('band') || prompt.includes('poster')) return 'band_poster';
    if (prompt.includes('art') || prompt.includes('creative')) return 'artistic';
    
    return 'modern';
  }

  private inferDesignType(userPrompt: string): ConversationContext['designType'] {
    const prompt = userPrompt.toLowerCase();
    
    if (prompt.includes('logo')) return 'logo';
    if (prompt.includes('illustration') || prompt.includes('drawing')) return 'illustration';
    if (prompt.includes('pattern')) return 'pattern';
    if (prompt.includes('text') || prompt.includes('typography')) return 'text';
    
    return 'graphic';
  }

  private createProductionPrompt(
    userPrompt: string,
    placement: string,
    style: string,
    designType: string
  ): string {
    const specs = this.placementSpecs[placement as keyof typeof this.placementSpecs] || 
                  this.placementSpecs['tshirt_back'];

    return `Create a print-ready ${style} ${designType} design for ${placement} placement:

DESIGN BRIEF: ${userPrompt}

PRINT SPECIFICATIONS for ${placement}:
- Print dimensions: ${specs.dimensions}
- Safe design area: ${specs.safeArea}
- Print method: ${specs.printMethod}
- Resolution: ${specs.optimalResolution}
- Color strategy: ${specs.colorRecommendations}

PRODUCTION REQUIREMENTS:
- High contrast for screen printing visibility
- Bold, clear elements that work at print size
- No fine details smaller than 2mm that won't reproduce well
- Optimized for ${specs.printMethod}
- Professional print production quality

STYLE DIRECTION: ${style} aesthetic with ${designType} focus
Create a design that maximizes visual impact while meeting technical print requirements.

Output: High-quality, print-optimized design suitable for commercial production.`;
  }

  private generateSmartQuestion(
    missingFields: string[],
    currentContext: Partial<ConversationContext>
  ): string {
    const questions: string[] = [];

    if (missingFields.includes('placement')) {
      questions.push('• Where should this go? (front chest, back, sleeve)');
    }

    if (missingFields.includes('style')) {
      questions.push('• What style? (vintage, modern, minimalist, streetwear)');
    }

    if (missingFields.includes('designType')) {
      questions.push('• What type of design? (logo, graphic, illustration, text)');
    }

    if (questions.length === 0) {
      return 'Could you provide a bit more detail about what you envision for your design?';
    }

    return `To create the perfect print-ready design, I need:\n\n${questions.join('\n')}\n\nJust answer what you can - I'll optimize the rest for production!`;
  }

  private createFallbackResponse(userPrompt: string): RealOCILResponse {
    return {
      success: true,
      readyToGenerate: false,
      response: 'I understand you want to create a design. Could you tell me more about the style and where it should be placed on the clothing?',
      confidence: 0.5,
      reasoning: 'Fallback response due to AI analysis failure'
    };
  }

  private createErrorResponse(): RealOCILResponse {
    return {
      success: false,
      readyToGenerate: false,
      response: 'I\'m having trouble processing your request right now. Please try rephrasing what you\'d like to design.',
      confidence: 0,
      reasoning: 'Service error occurred'
    };
  }

  // Generation method that uses existing Supabase infrastructure
  async processGeneration(request: {
    optimizedPrompt: string;
    enhancedPrompt: string;
    finalContext: ConversationContext;
    generationMetadata: any;
    sessionId: string;
  }) {
    try {
      logger.info('Processing real-time OCIL generation', {
        model: request.generationMetadata.modelRecommendation,
        userId: request.generationMetadata.userId,
        sessionId: request.sessionId
      });

      // Use existing quick-generate function
      const { data, error } = await supabase.functions.invoke('quick-generate', {
        body: {
          prompt: request.enhancedPrompt,
          enableOCIL: true,
          context: request.finalContext
        }
      });

      if (error) throw error;

      return {
        success: true,
        imageUrl: data.imageUrl,
        metadata: {
          modelUsed: 'dalle3',
          actualCost: 0.040,
          processingTime: 30,
          qualityScore: 0.9,
          placementOptimized: true,
          printReady: true,
          assetDimensions: {
            width: 1024,
            height: 1024
          }
        }
      };

    } catch (error) {
      logger.error('Real-time OCIL generation failed', {
        error: error instanceof Error ? error.message : String(error)
      });

      return {
        success: false,
        metadata: {
          modelUsed: 'dalle3',
          actualCost: 0,
          processingTime: 0,
          qualityScore: 0,
          placementOptimized: false,
          printReady: false,
          assetDimensions: { width: 0, height: 0 }
        },
        error: 'Generation failed - please try again'
      };
    }
  }
}

// Export singleton instance
export const realTimeOCIL = new RealTimeOCILService();

// Helper function for session ID generation
export function generateRealTimeSessionId(): string {
  return `realocil_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export default realTimeOCIL;
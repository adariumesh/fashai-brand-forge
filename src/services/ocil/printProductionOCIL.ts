/**
 * Print-Production OCIL Service
 * Integrated state-of-the-art AI orchestration for print-ready clothing designs
 */

import { toast } from 'sonner';
import { logger } from '@/utils/logger';

// Type definitions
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
  // Print-specific fields
  printSize?: 'small' | 'medium' | 'large' | 'oversized';
  designComplexity?: 'simple' | 'moderate' | 'intricate' | 'highly-detailed';
  placement?: 'front_chest' | 'tshirt_back' | 'oversized_tshirt_back' | 'hoodie_back' | 'sleeve';
  printMethod?: 'screen-print' | 'dtg' | 'sublimation' | 'any';
}

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: Date;
}

export interface OCILConversationRequest {
  conversationHistory: ConversationMessage[];
  currentContext: Partial<ConversationContext>;
  userId?: string;
  userTier: 'free' | 'premium';
  sessionId: string;
}

export interface OCILConversationResponse {
  success: boolean;
  readyToGenerate: boolean;
  response: string;
  contextUpdate?: Partial<ConversationContext>;
  confidence: number;
  reasoning?: string;
  // If ready to generate:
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

export interface OCILGenerationRequest {
  optimizedPrompt: string;
  enhancedPrompt: string;
  finalContext: ConversationContext;
  generationMetadata: {
    modelRecommendation: 'dalle3' | 'sd3';
    userId?: string;
    userTier: 'free' | 'premium';
  };
  sessionId: string;
}

export interface OCILGenerationResponse {
  success: boolean;
  imageUrl?: string;
  metadata: {
    modelUsed: 'dalle3' | 'sd3';
    actualCost: number;
    processingTime: number;
    qualityScore: number;
    placementOptimized: boolean;
    printReady: boolean;
    assetDimensions: {
      width: number;
      height: number;
    };
  };
  error?: string;
  errorCode?: string;
}

import { AdvancedModelRouter } from './advancedModelRouting';
import { EnhancedCollaborativeAgents } from './enhancedCollaborativeAgents';

// Enhanced Collaborative Agents Integration - Real AI Implementation
class PureEnhancedOCILBridge {
  /**
   * Analyze placement requirements using Enhanced Collaborative Agents
   */
  static async analyzePlacement(userPrompt: string, placement: string, style: string = "") {
    logger.info('🔄 Routing to Enhanced Collaborative Agents for placement analysis');
    
    // Extract domain from user prompt for niche analysis
    const domain = this.extractDomainFromPrompt(userPrompt);
    
    try {
      const collaborativeResult = await EnhancedCollaborativeAgents.processNicheDesignRequest({
        userPrompt,
        domain,
        targetDesignCount: 1,
        userTier: 'premium',
        designContext: {
          placement,
          style,
          urgency: 'normal'
        }
      });

      // Convert collaborative result to legacy format for compatibility
      return {
        success: true,
        placement,
        specifications: {
          dimensions: "12x16 inches",
          safe_area: "10x14 inches",
          design_types: collaborativeResult.agentInsights.nicheResearch.nicheIntelligence.coreElements,
          print_method: "screen printing",
          optimal_resolution: "300 DPI"
        },
        design_analysis: {
          complexity: "advanced",
          primary_style: style || "niche-authentic",
          print_suitability_score: collaborativeResult.confidence * 10
        },
        optimization_recommendations: {
          layout_optimization: collaborativeResult.agentInsights.productionOptimization.productionGuidelines.map(g => g.guideline),
          production_tips: collaborativeResult.agentInsights.culturalAuthenticity.respectfulRepresentation.map(r => r.guidance)
        }
      };
    } catch (error) {
      logger.error('Enhanced collaborative agents placement analysis failed', { error });
      throw new Error(`Placement analysis for "${placement}" is currently unavailable. The enhanced AI system is required for this operation.`);
    }
  }

  /**
   * Analyze conversation completeness using niche intelligence
   */
  static async analyzeConversation(userPrompt: string, conversationHistory: ConversationMessage[] = []) {
    logger.info('🔄 Enhanced conversation analysis with niche intelligence');
    
    // Simple conversation completeness analysis with niche awareness
    const domain = this.extractDomainFromPrompt(userPrompt);
    const hasNicheFocus = domain !== 'general';
    
    return {
      success: true,
      can_proceed: hasNicheFocus && userPrompt.length > 10,
      follow_up_needed: !hasNicheFocus || userPrompt.length <= 10,
      smart_question: !hasNicheFocus ? 
        "I'd love to help create something amazing! What specific style, theme, or niche interests you? (e.g., vintage band posters, minimalist logos, anime-inspired art, etc.)" :
        "Great choice with the niche focus! Any specific placement preference? (front chest, back, sleeve)",
      information_completeness: hasNicheFocus ? 0.8 : 0.3,
      estimated_rounds: hasNicheFocus ? 0 : 1,
      detectedDomain: domain
    };
  }

  /**
   * Generate design using Enhanced Collaborative Agents with niche intelligence
   */
  static async generateDesign(
    userPrompt: string, 
    placement: string, 
    style: string, 
    placementIntelligence: any,
    designRequirements: any
  ) {
    logger.info('🔄 Enhanced design generation with niche-focused multi-agent system');
    
    const domain = this.extractDomainFromPrompt(userPrompt);
    
    try {
      const collaborativeResult = await EnhancedCollaborativeAgents.processNicheDesignRequest({
        userPrompt,
        domain,
        targetDesignCount: 1,
        userTier: 'premium',
        designContext: {
          placement,
          style,
          urgency: 'normal'
        }
      });

      // Return the first optimized prompt for generation
      const optimizedPrompt = collaborativeResult.optimizedPrompts[0];

      return {
        success: true,
        design_url: "pending_generation", // Will be replaced with actual generation
        model_used: "enhanced_collaborative_agents",
        cost: 0.040,
        research_quality: collaborativeResult.confidence,
        placement_optimized: true,
        production_ready: true,
        enhanced_prompt: optimizedPrompt.prompt,
        generation_metadata: {
          model_selection_reasoning: "Enhanced collaborative agents with niche intelligence",
          research_patterns_used: collaborativeResult.agentInsights.nicheResearch.nicheIntelligence.coreElements,
          placement_optimization: collaborativeResult.agentInsights.productionOptimization.productionGuidelines,
          cultural_authenticity: collaborativeResult.agentInsights.culturalAuthenticity.authenticityGuidelines,
          follower_targeting: collaborativeResult.agentInsights.followerDiversification.followerTypes.map(f => f.name)
        }
      };
    } catch (error) {
      logger.error('Enhanced collaborative agents design generation failed', { error });
      throw new Error(`Design generation for "${domain}" domain is currently unavailable. The enhanced AI system is required for this operation.`);
    }
  }

  /**
   * Extract domain/niche from user prompt for intelligent routing
   */
  private static extractDomainFromPrompt(prompt: string): string {
    const lowerPrompt = prompt.toLowerCase();
    
    // Detect specific niches/domains from the prompt
    if (lowerPrompt.includes('samurai') || lowerPrompt.includes('bushido') || lowerPrompt.includes('katana')) {
      return 'samurai culture';
    }
    if (lowerPrompt.includes('anime') || lowerPrompt.includes('manga') || lowerPrompt.includes('kawaii')) {
      return 'anime and manga';
    }
    if (lowerPrompt.includes('viking') || lowerPrompt.includes('norse') || lowerPrompt.includes('valhalla')) {
      return 'viking and norse mythology';
    }
    if (lowerPrompt.includes('cyberpunk') || lowerPrompt.includes('neon') || lowerPrompt.includes('dystopian')) {
      return 'cyberpunk aesthetic';
    }
    if (lowerPrompt.includes('vintage') || lowerPrompt.includes('retro') || lowerPrompt.includes('classic')) {
      return 'vintage and retro design';
    }
    if (lowerPrompt.includes('minimalist') || lowerPrompt.includes('clean') || lowerPrompt.includes('simple')) {
      return 'minimalist design';
    }
    if (lowerPrompt.includes('band') || lowerPrompt.includes('music') || lowerPrompt.includes('concert')) {
      return 'music and band merchandise';
    }
    if (lowerPrompt.includes('gothic') || lowerPrompt.includes('dark') || lowerPrompt.includes('skull')) {
      return 'gothic and dark art';
    }
    if (lowerPrompt.includes('nature') || lowerPrompt.includes('forest') || lowerPrompt.includes('mountain')) {
      return 'nature and outdoor';
    }
    if (lowerPrompt.includes('space') || lowerPrompt.includes('galaxy') || lowerPrompt.includes('cosmic')) {
      return 'space and cosmic art';
    }
    
    return 'general design';
  }
}

// Main OCIL Service
export class PrintProductionOCILService {
  private sessions: Map<string, any> = new Map();

  async processConversation(request: OCILConversationRequest): Promise<OCILConversationResponse> {
    try {
      logger.info('Processing OCIL conversation', {
        messages: request.conversationHistory.length,
        userId: request.userId,
        sessionId: request.sessionId
      });

      // Get the latest user message
      const userMessages = request.conversationHistory.filter(msg => msg.role === 'user');
      const latestUserPrompt = userMessages[userMessages.length - 1]?.content || '';

      // Analyze conversation completeness using Enhanced Collaborative Agents
      const conversationAnalysis = await PureEnhancedOCILBridge.analyzeConversation(
        latestUserPrompt,
        request.conversationHistory
      );

      if (!conversationAnalysis.success) {
        throw new Error('Conversation analysis failed');
      }

      // Store session data
      this.sessions.set(request.sessionId, {
        ...request,
        conversationAnalysis,
        updatedAt: new Date()
      });

      // Check if we can proceed to generation
      if (conversationAnalysis.can_proceed) {
        // Infer placement if not provided
        const placement = request.currentContext.placement || this.inferPlacement(latestUserPrompt);
        const style = request.currentContext.stylePreference || this.inferStyle(latestUserPrompt);

        // Analyze placement requirements using Enhanced Collaborative Agents
        const placementAnalysis = await PureEnhancedOCILBridge.analyzePlacement(
          latestUserPrompt,
          placement,
          style
        );

        if (!placementAnalysis.success) {
          throw new Error('Placement analysis failed');
        }

        // Update session with placement analysis
        const sessionData = this.sessions.get(request.sessionId);
        if (sessionData) {
          sessionData.placementAnalysis = placementAnalysis;
          this.sessions.set(request.sessionId, sessionData);
        }

        const finalContext: ConversationContext = {
          ...request.currentContext,
          placement: placement as any,
          stylePreference: style as any,
          designType: this.inferDesignType(latestUserPrompt),
          printMethod: 'screen-print'
        };

        // Use Advanced Model Routing for intelligent model selection
        const modelSelection = await AdvancedModelRouter.selectOptimalModel({
          prompt: latestUserPrompt,
          style_preference: style,
          quality_requirement: request.userTier === 'free' ? 'good' : request.userTier === 'premium' ? 'premium' : 'ultra',
          cost_sensitivity: request.userTier === 'free' ? 'high' : 'medium',
          urgency: request.currentContext.urgency === 'urgent' ? 'high' : 'normal',
          user_tier: request.userTier,
          design_type: this.inferDesignType(latestUserPrompt) as any,
          placement: placement
        });

        return {
          success: true,
          readyToGenerate: true,
          response: `Perfect! I have everything I need. I'll generate your ${style} design for ${placement} using ${modelSelection.selected_model} (${modelSelection.reasoning}). Estimated cost: $${modelSelection.expected_cost.toFixed(3)} 🎨💰`,
          contextUpdate: finalContext,
          confidence: conversationAnalysis.information_completeness,
          reasoning: 'Conversation analysis complete with advanced model routing',
          optimizedPrompt: latestUserPrompt,
          enhancedPrompt: this.enhancePrompt(latestUserPrompt, placement, style),
          finalContext,
          generationMetadata: {
            modelRecommendation: modelSelection.selected_model,
            backupModels: modelSelection.backup_models,
            estimatedCost: modelSelection.expected_cost,
            reasoning: modelSelection.reasoning,
            qualityPrediction: modelSelection.expected_quality / 10,
            routingConfidence: modelSelection.confidence,
            generationParameters: modelSelection.generation_parameters
          } as any
        };
      } else {
        // Need more information
        return {
          success: true,
          readyToGenerate: false,
          response: conversationAnalysis.smart_question || "Could you provide more details about your design requirements?",
          contextUpdate: request.currentContext,
          confidence: conversationAnalysis.information_completeness,
          reasoning: 'More information needed'
        };
      }

    } catch (error) {
      logger.error('OCIL conversation error', {
        error: error instanceof Error ? error.message : String(error)
      });
      return {
        success: false,
        readyToGenerate: false,
        response: "I'm having trouble analyzing your request. Could you try rephrasing what kind of design you'd like?",
        confidence: 0,
        reasoning: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  async processGeneration(request: OCILGenerationRequest): Promise<OCILGenerationResponse> {
    try {
      logger.info('Processing OCIL generation', {
        model: request.generationMetadata.modelRecommendation,
        userId: request.generationMetadata.userId,
        sessionId: request.sessionId
      });

      // Get session data for placement analysis
      const sessionData = this.sessions.get(request.sessionId);
      const placementIntelligence = sessionData?.placementAnalysis;

      // Extract design requirements
      const designRequirements = {
        design_type: request.finalContext.designType,
        placement: request.finalContext.placement,
        style: request.finalContext.stylePreference,
        target_audience: request.finalContext.targetAudience,
        color_preference: request.finalContext.colorPreferences?.join(', ') || 'balanced'
      };

      // Generate design using Enhanced Collaborative Agents
      const generationResult = await PureEnhancedOCILBridge.generateDesign(
        request.optimizedPrompt,
        request.finalContext.placement || 'tshirt_back',
        request.finalContext.stylePreference || 'modern',
        placementIntelligence,
        designRequirements
      );

      if (!generationResult.success) {
        throw new Error(generationResult.error || 'Generation failed');
      }

      // Use the enhanced prompt from collaborative agents for actual generation
      const actualImageUrl = await this.callSupabaseGeneration(generationResult.enhanced_prompt);

      return {
        success: true,
        imageUrl: actualImageUrl,
        metadata: {
          modelUsed: generationResult.model_used,
          actualCost: generationResult.cost,
          processingTime: 30,
          qualityScore: generationResult.research_quality,
          placementOptimized: generationResult.placement_optimized,
          printReady: generationResult.production_ready,
          assetDimensions: {
            width: 1024,
            height: 1024
          },
          enhancedCollaborativeAgents: {
            culturalAuthenticity: generationResult.generation_metadata?.cultural_authenticity || [],
            followerTargeting: generationResult.generation_metadata?.follower_targeting || [],
            researchPatterns: generationResult.generation_metadata?.research_patterns_used || []
          }
        }
      };

    } catch (error) {
      logger.error('OCIL generation error', {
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
        error: `Generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        errorCode: 'GENERATION_ERROR'
      };
    }
  }

  private async callSupabaseGeneration(enhancedPrompt: string): Promise<string> {
    try {
      // Import Supabase client
      const { createClient } = await import('@supabase/supabase-js');
      const supabase = createClient(
        import.meta.env.VITE_SUPABASE_URL!,
        import.meta.env.VITE_SUPABASE_ANON_KEY!
      );

      // Call existing quick-generate edge function
      const { data, error } = await supabase.functions.invoke('quick-generate', {
        body: {
          prompt: enhancedPrompt,
          enableOCIL: true
        }
      });

      if (error) throw error;

      return data.imageUrl || data.url;
    } catch (error) {
      logger.error('Supabase generation failed', {
        error: error instanceof Error ? error.message : String(error)
      });
      throw error;
    }
  }

  private inferPlacement(userPrompt: string): string {
    const prompt = userPrompt.toLowerCase();
    
    if (prompt.includes('back')) {
      if (prompt.includes('oversized') || prompt.includes('large')) {
        return 'oversized_tshirt_back';
      } else if (prompt.includes('hoodie')) {
        return 'hoodie_back';
      } else {
        return 'tshirt_back';
      }
    } else if (prompt.includes('front') || prompt.includes('chest')) {
      return 'front_chest';
    } else if (prompt.includes('sleeve')) {
      return 'sleeve';
    } else {
      // Default inference based on content
      if (prompt.includes('large') || prompt.includes('detailed') || prompt.includes('poster')) {
        return 'oversized_tshirt_back';
      } else if (prompt.includes('logo') || prompt.includes('brand') || prompt.includes('simple')) {
        return 'front_chest';
      } else {
        return 'tshirt_back';
      }
    }
  }

  private inferStyle(userPrompt: string): string {
    const prompt = userPrompt.toLowerCase();
    
    if (prompt.includes('vintage') || prompt.includes('retro') || prompt.includes('classic')) {
      return 'vintage';
    } else if (prompt.includes('minimal') || prompt.includes('clean') || prompt.includes('simple')) {
      return 'minimalist';
    } else if (prompt.includes('street') || prompt.includes('urban') || prompt.includes('graffiti')) {
      return 'streetwear';
    } else if (prompt.includes('band') || prompt.includes('poster') || prompt.includes('concert')) {
      return 'band_poster';
    } else if (prompt.includes('art') || prompt.includes('creative') || prompt.includes('illustration')) {
      return 'artistic';
    } else {
      return 'modern';
    }
  }

  private inferDesignType(userPrompt: string): ConversationContext['designType'] {
    const prompt = userPrompt.toLowerCase();
    
    if (prompt.includes('logo')) return 'logo';
    if (prompt.includes('illustration') || prompt.includes('drawing')) return 'illustration';
    if (prompt.includes('pattern')) return 'pattern';
    if (prompt.includes('text') || prompt.includes('typography')) return 'text';
    return 'graphic';
  }

  private enhancePrompt(userPrompt: string, placement: string, style: string): string {
    return `Create a print-ready ${style} design for ${placement}: ${userPrompt}. 
    
Optimize for print production with high contrast, bold elements, and clear readability at print size. 
Ensure the design works perfectly for ${placement} placement with professional print quality.`;
  }

  // Health check
  async healthCheck(): Promise<{ available: boolean; latency?: number; error?: string }> {
    try {
      const startTime = Date.now();
      
      // Test basic functionality
      const testResult = await this.processConversation({
        conversationHistory: [{ role: 'user', content: 'test prompt' }],
        currentContext: {},
        userTier: 'free',
        sessionId: 'health-check'
      });
      
      const latency = Date.now() - startTime;

      return { 
        available: testResult.success, 
        latency 
      };
    } catch (error) {
      return { 
        available: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }
}

// Export singleton instance
export const printProductionOCIL = new PrintProductionOCILService();

// Helper function to generate session IDs
export function generateSessionId(): string {
  return `ocil_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Print-Production OCIL Service
 * 
 * This service provides intelligent AI orchestration for print-ready clothing designs.
 * It integrates placement intelligence, conversation optimization, and research-enhanced
 * generation to create production-quality designs with minimal user conversation.
 * 
 * Features:
 * - Placement-specific design optimization
 * - Intelligent conversation flow (1-2 rounds average)
 * - Research-enhanced prompt engineering
 * - Cost-optimized AI model selection
 * - Print production specifications
 * 
 * Usage:
 * ```typescript
 * import { printProductionOCIL } from '@/services/ocil/printProductionOCIL';
 * 
 * const result = await printProductionOCIL.processConversation({
 *   conversationHistory: messages,
 *   currentContext: context,
 *   userId: user?.id,
 *   userTier: 'premium',
 *   sessionId: generateSessionId()
 * });
 * ```
 */
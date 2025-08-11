/**
 * Print-Production OCIL Service
 * Integrated state-of-the-art AI orchestration for print-ready clothing designs
 */

import { toast } from 'sonner';
import { logger } from '@/utils/logger';
import { HumanMessage, AIMessage } from '@langchain/core/messages';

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
  static async analyzePlacement(userPrompt: string, placement: string, style: string = "", conversationHistory: ConversationMessage[] = []) {
    logger.info('🔄 Routing to Enhanced Collaborative Agents for placement analysis');
    
    // Extract domain from user prompt for niche analysis using AI
    const domain = await this.extractDomainFromPrompt(userPrompt, conversationHistory);
    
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
    
    // AI-powered domain classification with niche awareness
    const domain = await this.extractDomainFromPrompt(userPrompt, conversationHistory);
    const hasNicheFocus = domain !== 'General Design';
    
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
    designRequirements: any,
    conversationHistory: ConversationMessage[] = [],
    bulkGenerationConfig?: {
      targetDesignCount: number;
      enableBulkGeneration: boolean;
      progressCallback?: (progress: { completed: number; total: number; currentPrompt: string }) => void;
    }
  ) {
    logger.info('🔄 Enhanced design generation with niche-focused multi-agent system', {
      bulkGeneration: bulkGenerationConfig?.enableBulkGeneration || false,
      targetCount: bulkGenerationConfig?.targetDesignCount || 1
    });
    
    const domain = await this.extractDomainFromPrompt(userPrompt, conversationHistory);
    const targetCount = bulkGenerationConfig?.targetDesignCount || 1;
    
    try {
      // Generate multiple optimized prompts using Enhanced Collaborative Agents
      const collaborativeResult = await EnhancedCollaborativeAgents.processNicheDesignRequest({
        userPrompt,
        domain,
        targetDesignCount: targetCount,
        userTier: 'premium',
        designContext: {
          placement,
          style,
          urgency: 'normal'
        }
      });

      // For single generation, return first prompt (legacy compatibility)
      if (!bulkGenerationConfig?.enableBulkGeneration || targetCount === 1) {
        const optimizedPrompt = collaborativeResult.optimizedPrompts[0];
        
        return {
          success: true,
          design_url: "pending_generation",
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
      }

      // For bulk generation, return all optimized prompts for sequential processing
      return {
        success: true,
        bulk_generation: true,
        optimized_prompts: collaborativeResult.optimizedPrompts,
        research_quality: collaborativeResult.confidence,
        domain_research: {
          domain,
          agent_insights: collaborativeResult.agentInsights,
          collaboration_metrics: collaborativeResult.collaborationMetrics
        },
        generation_plan: {
          total_prompts: collaborativeResult.optimizedPrompts.length,
          estimated_total_cost: collaborativeResult.optimizedPrompts.length * 0.040,
          expected_diversity: collaborativeResult.collaborationMetrics.promptOptimization,
          cultural_authenticity_score: collaborativeResult.agentInsights.culturalAuthenticity.confidence,
          production_readiness: collaborativeResult.agentInsights.productionOptimization.confidence
        }
      };
      
    } catch (error) {
      logger.error('Enhanced collaborative agents design generation failed', { error });
      throw new Error(`Design generation for "${domain}" domain is currently unavailable. The enhanced AI system is required for this operation.`);
    }
  }

  /**
   * Process bulk sequential generation from optimized prompts
   * NO HARD TIMEOUT - Runs until completion with progress monitoring
   */
  static async processBulkGeneration(
    optimizedPrompts: any[],
    domainResearch: any,
    progressCallback?: (progress: { 
      completed: number; 
      total: number; 
      currentPrompt: string; 
      currentResult?: any;
      estimatedTimeRemaining?: number;
      averageTimePerGeneration?: number;
    }) => void
  ): Promise<{
    success: boolean;
    generated_designs: any[];
    total_cost: number;
    generation_time: number;
    success_rate: number;
    failed_generations: any[];
    performance_stats: {
      averageGenerationTime: number;
      fastestGeneration: number;
      slowestGeneration: number;
      totalRetries: number;
    };
  }> {
    const startTime = Date.now();
    const generatedDesigns: any[] = [];
    const failedGenerations: any[] = [];
    const generationTimes: number[] = [];
    let totalCost = 0;
    let totalRetries = 0;

    logger.info('🚀 Starting bulk sequential generation (NO TIMEOUT)', {
      totalPrompts: optimizedPrompts.length,
      domain: domainResearch.domain,
      estimatedTotalTime: `${Math.round(optimizedPrompts.length * 2)} minutes (pessimistic)`
    });

    for (let i = 0; i < optimizedPrompts.length; i++) {
      const optimizedPrompt = optimizedPrompts[i];
      const generationStartTime = Date.now();
      
      try {
        // Calculate progress estimates
        const averageTimePerGeneration = generationTimes.length > 0 
          ? generationTimes.reduce((a, b) => a + b, 0) / generationTimes.length 
          : 120000; // 2 minutes default estimate
        
        const estimatedTimeRemaining = (optimizedPrompts.length - i) * averageTimePerGeneration;

        // Update progress with intelligent estimates
        if (progressCallback) {
          progressCallback({
            completed: i,
            total: optimizedPrompts.length,
            currentPrompt: optimizedPrompt.prompt.substring(0, 100) + '...',
            averageTimePerGeneration: Math.round(averageTimePerGeneration / 1000),
            estimatedTimeRemaining: Math.round(estimatedTimeRemaining / 1000 / 60) // minutes
          });
        }

        logger.info(`🎨 Processing design ${i + 1}/${optimizedPrompts.length}`, {
          currentPrompt: optimizedPrompt.prompt.substring(0, 80) + '...',
          estimatedRemainingMinutes: Math.round(estimatedTimeRemaining / 1000 / 60)
        });

        // Generate using the existing Supabase function with realistic timeouts
        const generationResult = await this.callSupabaseGeneration(optimizedPrompt.prompt, {
          timeout: 600000, // 10 minutes per individual generation (very generous)
          retries: 3,
          progressCallback: (stage) => {
            if (progressCallback) {
              progressCallback({
                completed: i,
                total: optimizedPrompts.length,
                currentPrompt: `${optimizedPrompt.prompt.substring(0, 50)}... - ${stage}`,
                averageTimePerGeneration: Math.round(averageTimePerGeneration / 1000),
                estimatedTimeRemaining: Math.round(estimatedTimeRemaining / 1000 / 60)
              });
            }
          }
        });

        const generationTime = Date.now() - generationStartTime;
        generationTimes.push(generationTime);
        
        const designResult = {
          id: optimizedPrompt.id,
          prompt: optimizedPrompt.prompt,
          imageUrl: generationResult,
          metadata: {
            followerTargets: optimizedPrompt.followerTargets,
            culturalConsiderations: optimizedPrompt.culturalConsiderations,
            productionSpecs: optimizedPrompt.productionSpecs,
            expectedQuality: optimizedPrompt.expectedQuality,
            distinctnessScore: optimizedPrompt.distinctnessScore,
            generatedAt: new Date(),
            domain: domainResearch.domain
          }
        };

        generatedDesigns.push(designResult);
        totalCost += 0.040; // Estimate - should be updated with actual cost

        // Update progress with result
        if (progressCallback) {
          progressCallback({
            completed: i + 1,
            total: optimizedPrompts.length,
            currentPrompt: optimizedPrompt.prompt.substring(0, 100) + '...',
            currentResult: designResult
          });
        }

        logger.info(`✅ Design ${i + 1}/${optimizedPrompts.length} generated successfully`, {
          promptId: optimizedPrompt.id,
          quality: optimizedPrompt.expectedQuality,
          distinctness: optimizedPrompt.distinctnessScore
        });

        // Brief delay to avoid rate limits
        if (i < optimizedPrompts.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }

      } catch (error) {
        logger.error(`❌ Design ${i + 1}/${optimizedPrompts.length} generation failed`, {
          error: error instanceof Error ? error.message : String(error),
          promptId: optimizedPrompt.id
        });

        failedGenerations.push({
          promptId: optimizedPrompt.id,
          prompt: optimizedPrompt.prompt,
          error: error instanceof Error ? error.message : String(error),
          attemptedAt: new Date()
        });
      }
    }

    const generationTime = Date.now() - startTime;
    const successRate = generatedDesigns.length / optimizedPrompts.length;

    logger.info('🎯 Bulk generation completed', {
      totalPrompts: optimizedPrompts.length,
      successful: generatedDesigns.length,
      failed: failedGenerations.length,
      successRate: Math.round(successRate * 100) + '%',
      totalCost: totalCost.toFixed(3),
      generationTime: Math.round(generationTime / 1000) + 's'
    });

    const averageGenTime = generationTimes.length > 0 ? generationTimes.reduce((a, b) => a + b, 0) / generationTimes.length : 0;

    return {
      success: generatedDesigns.length > 0,
      generated_designs: generatedDesigns,
      total_cost: totalCost,
      generation_time: generationTime,
      success_rate: successRate,
      failed_generations: failedGenerations,
      performance_stats: {
        averageGenerationTime: Math.round(averageGenTime),
        fastestGeneration: generationTimes.length > 0 ? Math.min(...generationTimes) : 0,
        slowestGeneration: generationTimes.length > 0 ? Math.max(...generationTimes) : 0,
        totalRetries: totalRetries
      }
    };
  }

  /**
   * AI-powered domain classification for intelligent routing
   */
  private static async extractDomainFromPrompt(prompt: string, conversationHistory: ConversationMessage[] = []): Promise<string> {
    try {
      const { aiReliabilitySystem } = await import('../ai/aiReliabilitySystem');
      
      const domainClassificationPrompt = `As a domain classification expert, analyze this design request and classify it into the most appropriate niche/domain:

USER PROMPT: "${prompt}"
CONVERSATION CONTEXT: ${conversationHistory.map(msg => `${msg.role}: ${msg.content}`).join('\n')}

Based on the content, style references, cultural elements, and design intent, classify this into the most specific and accurate domain. Consider:

1. **Cultural/Historical References**: Japanese, Norse, Medieval, etc.
2. **Aesthetic Styles**: Minimalist, Gothic, Cyberpunk, Vintage, etc.  
3. **Subject Matter**: Music, Nature, Space, Fantasy, etc.
4. **Artistic Movements**: Art Deco, Bauhaus, Street Art, etc.
5. **Subcultures**: Gaming, Anime, Metal, Outdoor, etc.

Provide classification as JSON:
{
  "primaryDomain": "Most specific domain classification",
  "confidence": 0.92,
  "reasoning": "Why this classification was chosen",
  "secondaryDomains": ["Alternative classifications if applicable"],
  "culturalSensitivity": "high|medium|low",
  "complexityLevel": "low|medium|high|ultra",
  "keyElements": ["Key visual/cultural elements identified"],
  "suggestedSubdomains": ["More specific subcategories if relevant"]
}

Be specific and avoid generic classifications. If multiple domains apply, choose the most prominent one as primary.`;

      const response = await aiReliabilitySystem.makeReliableAIRequest({
        prompt: domainClassificationPrompt,
        priority: 'high',
        maxTokens: 1500,
        temperature: 0.3
      });

      const classification = JSON.parse(response.content);
      
      logger.info('🎯 AI Domain Classification', {
        prompt: prompt.substring(0, 50),
        primaryDomain: classification.primaryDomain,
        confidence: classification.confidence,
        culturalSensitivity: classification.culturalSensitivity,
        complexityLevel: classification.complexityLevel
      });

      // Store classification metadata for later use
      this.lastDomainClassification = {
        ...classification,
        timestamp: Date.now()
      };

      return classification.primaryDomain;

    } catch (error) {
      logger.error('AI domain classification failed, using fallback', { error, prompt });
      
      // Fallback to basic keyword detection
      return this.fallbackDomainDetection(prompt);
    }
  }

  /**
   * Fallback domain detection using keyword analysis
   */
  private static fallbackDomainDetection(prompt: string): string {
    const lowerPrompt = prompt.toLowerCase();
    
    // Cultural/Historical domains
    if (lowerPrompt.match(/\b(samurai|bushido|katana|geisha|feudal|japan|edo|shogun)\b/)) {
      return 'Japanese/Samurai Culture';
    }
    if (lowerPrompt.match(/\b(viking|norse|valhalla|thor|odin|runes|nordic|scandinavia)\b/)) {
      return 'Viking and Norse Mythology';
    }
    if (lowerPrompt.match(/\b(medieval|knight|castle|dragon|fantasy|sword|armor|celtic)\b/)) {
      return 'Medieval Fantasy';
    }
    
    // Aesthetic styles
    if (lowerPrompt.match(/\b(cyberpunk|neon|dystopian|futuristic|tech|digital|matrix)\b/)) {
      return 'Cyberpunk Aesthetic';
    }
    if (lowerPrompt.match(/\b(vintage|retro|classic|antique|nostalgic|old.school)\b/)) {
      return 'Vintage and Retro Design';
    }
    if (lowerPrompt.match(/\b(minimal|clean|simple|geometric|modern|sleek)\b/)) {
      return 'Minimalist Design';
    }
    if (lowerPrompt.match(/\b(gothic|dark|skull|death|black|occult|macabre)\b/)) {
      return 'Gothic and Dark Art';
    }
    
    // Subject matter
    if (lowerPrompt.match(/\b(anime|manga|kawaii|chibi|otaku|waifu|cosplay)\b/)) {
      return 'Anime and Manga';
    }
    if (lowerPrompt.match(/\b(band|music|concert|metal|rock|punk|jazz|classical)\b/)) {
      return 'Music and Band Merchandise';
    }
    if (lowerPrompt.match(/\b(nature|forest|mountain|ocean|wildlife|outdoor|hiking)\b/)) {
      return 'Nature and Outdoor';
    }
    if (lowerPrompt.match(/\b(space|galaxy|cosmic|planet|star|astronaut|universe)\b/)) {
      return 'Space and Cosmic Art';
    }
    if (lowerPrompt.match(/\b(street|urban|graffiti|hip.hop|skateboard|underground)\b/)) {
      return 'Street and Urban Culture';
    }
    
    return 'General Design';
  }

  // Store last classification for context
  private static lastDomainClassification: any = null;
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

      console.log('🤖 Starting browser-compatible conversational AI analysis...', { userPrompt: latestUserPrompt });
      
      // Use browser-compatible GPT analysis instead of server-side LangGraph
      const conversationAnalysis = await this.analyzeBrowserConversation(
        latestUserPrompt,
        request.conversationHistory,
        request.currentContext
      );
      
      console.log('✅ Browser-compatible GPT analysis complete', conversationAnalysis);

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
        // Get domain classification for context-aware inference
        const domainClassification = PureEnhancedOCILBridge.lastDomainClassification;
        
        // Infer placement if not provided using AI-powered analysis
        const placement = request.currentContext.placement || await this.inferPlacement(latestUserPrompt, request.conversationHistory, domainClassification);
        const style = request.currentContext.stylePreference || await this.inferStyle(latestUserPrompt, request.conversationHistory, domainClassification);

        // Analyze placement requirements using Enhanced Collaborative Agents
        const placementAnalysis = await PureEnhancedOCILBridge.analyzePlacement(
          latestUserPrompt,
          placement,
          style,
          request.conversationHistory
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
          designType: await this.inferDesignType(latestUserPrompt, request.conversationHistory, domainClassification),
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
        // Need more information - use GPT's intelligent response
        return {
          success: true,
          readyToGenerate: false,
          response: conversationAnalysis.smart_question || "Could you provide more details about your design requirements?",
          contextUpdate: {
            ...request.currentContext,
            ...conversationAnalysis.extracted_context
          },
          confidence: conversationAnalysis.information_completeness,
          reasoning: 'Browser-compatible GPT conversation analysis - more information needed'
        };
      }

    } catch (error) {
      logger.error('OCIL conversation error', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
      
      // More detailed error for debugging
      console.error('🚨 Conversational AI Error Details:', {
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined,
        userPrompt: latestUserPrompt,
        sessionId: request.sessionId
      });
      
      return {
        success: false,
        readyToGenerate: false,
        response: `I'm having trouble analyzing your request. Error: ${error instanceof Error ? error.message : 'Unknown error'}. Could you try rephrasing what kind of design you'd like?`,
        confidence: 0,
        reasoning: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Browser-compatible GPT conversation analysis
   */
  private async analyzeBrowserConversation(
    userPrompt: string,
    conversationHistory: ConversationMessage[],
    currentContext: Partial<ConversationContext>
  ): Promise<{
    success: boolean;
    can_proceed: boolean;
    information_completeness: number;
    smart_question?: string;
    extracted_context?: Partial<ConversationContext>;
  }> {
    try {
      // Import the browser-compatible AI reliability system
      const { aiReliabilitySystem } = await import('../ai/aiReliabilitySystem');
      
      // Build conversation context for GPT
      const conversationContext = conversationHistory.map(msg => 
        `${msg.role}: ${msg.content}`
      ).join('\n');
      
      const analysisPrompt = `You are an expert design consultant analyzing a conversation to determine if you have enough information to create a design.

CONVERSATION HISTORY:
${conversationContext}

LATEST USER MESSAGE: "${userPrompt}"

CURRENT CONTEXT: ${JSON.stringify(currentContext, null, 2)}

Analyze this conversation and determine:
1. Do we have enough information to proceed with design generation?
2. What design requirements have been extracted?
3. What follow-up question would gather the most important missing information?

Consider these key requirements:
- Design type (logo, graphic, illustration, pattern, text)
- Style preference (gothic, minimalist, artistic, vintage, modern, etc.)
- Placement (front chest, back, sleeve, etc.)
- Target audience or mood

Respond with JSON:
{
  "can_proceed": true/false,
  "information_completeness": 0.0-1.0,
  "smart_question": "intelligent follow-up question if can_proceed is false",
  "extracted_context": {
    "designType": "extracted or inferred design type",
    "stylePreference": "extracted or inferred style",
    "placement": "extracted or inferred placement",
    "targetAudience": "extracted or inferred audience",
    "additionalNotes": "any other relevant details"
  },
  "reasoning": "explanation of your analysis"
}

Be intelligent about inference - if someone says "gothic design" you can infer they want a graphic/illustration with gothic style.`;

      const response = await aiReliabilitySystem.makeReliableAIRequest({
        prompt: analysisPrompt,
        priority: 'high',
        maxTokens: 1000,
        temperature: 0.3
      });

      const analysis = JSON.parse(response.content);
      
      return {
        success: true,
        can_proceed: analysis.can_proceed,
        information_completeness: analysis.information_completeness,
        smart_question: analysis.smart_question,
        extracted_context: analysis.extracted_context
      };

    } catch (error) {
      logger.error('Browser conversation analysis failed', { error });
      
      // Fallback to simple rule-based analysis
      const hasDesignIntent = /\b(design|create|make|want|need|gothic|minimalist|logo|graphic|illustration)\b/i.test(userPrompt);
      const hasStyle = /\b(gothic|dark|minimalist|vintage|modern|artistic|detailed|simple|complex|intricate)\b/i.test(userPrompt);
      
      if (hasDesignIntent && hasStyle) {
        return {
          success: true,
          can_proceed: true,
          information_completeness: 0.8,
          extracted_context: {
            designType: 'graphic',
            stylePreference: hasStyle ? userPrompt.match(/\b(gothic|dark|minimalist|vintage|modern|artistic|detailed|simple|complex|intricate)\b/i)?.[0] : undefined
          }
        };
      } else {
        return {
          success: true,
          can_proceed: false,
          information_completeness: 0.3,
          smart_question: "What style are you looking for? For example: gothic, minimalist, vintage, modern, or artistic?"
        };
      }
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

      // Check if bulk generation is requested
      const bulkGenerationConfig = {
        targetDesignCount: parseInt(process.env.VITE_DEFAULT_BULK_COUNT || '1'),
        enableBulkGeneration: process.env.VITE_BULK_GENERATION_ENABLED === 'true' && 
                             request.generationMetadata.userTier === 'premium'
      };

      // Generate design(s) using Enhanced Collaborative Agents
      const generationResult = await PureEnhancedOCILBridge.generateDesign(
        request.optimizedPrompt,
        request.finalContext.placement || 'tshirt_back',
        request.finalContext.stylePreference || 'modern',
        placementIntelligence,
        designRequirements,
        [], // No conversation history available at generation stage
        bulkGenerationConfig
      );

      if (!generationResult.success) {
        throw new Error(generationResult.error || 'Generation failed');
      }

      // Handle bulk vs single generation
      if (bulkGenerationConfig.enableBulkGeneration && generationResult.bulk_variations) {
        // Process bulk generation results
        const bulkResults = [];
        
        for (const variation of generationResult.bulk_variations) {
          try {
            const imageUrl = await this.callSupabaseGeneration(variation.enhanced_prompt);
            bulkResults.push({
              success: true,
              imageUrl,
              prompt: variation.enhanced_prompt,
              metadata: {
                modelUsed: generationResult.model_used,
                actualCost: generationResult.cost / generationResult.bulk_variations.length,
                processingTime: 30,
                qualityScore: variation.expected_quality,
                placementOptimized: generationResult.placement_optimized,
                printReady: generationResult.production_ready,
                variationId: variation.id,
                distinctnessScore: variation.distinctness_score
              }
            });
          } catch (error) {
            logger.error('Bulk variation generation failed', { 
              variationId: variation.id, 
              error: error instanceof Error ? error.message : String(error) 
            });
            bulkResults.push({
              success: false,
              error: `Variation ${variation.id} failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
              variationId: variation.id
            });
          }
        }

        return {
          success: true,
          bulkGeneration: true,
          results: bulkResults,
          metadata: {
            modelUsed: generationResult.model_used,
            totalCost: generationResult.cost,
            processingTime: bulkResults.length * 30,
            qualityScore: generationResult.research_quality,
            placementOptimized: generationResult.placement_optimized,
            printReady: generationResult.production_ready,
            bulkCount: bulkResults.length,
            successCount: bulkResults.filter(r => r.success).length
          }
        };
      } else {
        // Single generation (existing behavior)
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
      }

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

  private async callSupabaseGeneration(
    enhancedPrompt: string, 
    options: {
      timeout?: number;
      retries?: number;
      progressCallback?: (stage: string) => void;
    } = {}
  ): Promise<string> {
    const startTime = Date.now();
    const timeout = options.timeout || 300000; // 5 minutes default (realistic for single generation)
    const maxRetries = options.retries || 2;
    
    logger.info('🎨 Starting AI generation', {
      promptLength: enhancedPrompt.length,
      timeout: timeout / 1000 + 's',
      maxRetries
    });

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        options.progressCallback?.(`Attempting generation (${attempt}/${maxRetries})`);
        
        // Import Supabase client
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(
          import.meta.env.VITE_SUPABASE_URL!,
          import.meta.env.VITE_SUPABASE_ANON_KEY!
        );

        // Create abort controller for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);

        try {
          options.progressCallback?.('Sending request to AI service...');
          
          // Call existing quick-generate edge function with timeout
          const { data, error } = await supabase.functions.invoke('quick-generate', {
            body: {
              prompt: enhancedPrompt,
              enableOCIL: true,
              generationTimeout: timeout // Pass timeout to edge function
            }
          });

          clearTimeout(timeoutId);

          if (error) throw error;

          const generationTime = Date.now() - startTime;
          logger.info('✅ AI generation successful', {
            attempt,
            generationTime: generationTime + 'ms',
            imageUrl: data.imageUrl ? 'present' : 'missing'
          });

          options.progressCallback?.('Generation completed successfully');
          return data.imageUrl || data.url;

        } finally {
          clearTimeout(timeoutId);
        }

      } catch (error) {
        const attemptTime = Date.now() - startTime;
        logger.warn(`⚠️ Generation attempt ${attempt} failed`, {
          attempt,
          maxRetries,
          attemptTime: attemptTime + 'ms',
          error: error instanceof Error ? error.message : String(error)
        });

        // If this is the last attempt, throw the error
        if (attempt === maxRetries) {
          logger.error('🚨 All generation attempts failed', {
            totalAttempts: attempt,
            totalTime: attemptTime + 'ms',
            finalError: error instanceof Error ? error.message : String(error)
          });
          throw error;
        }

        // Wait before retry (exponential backoff)
        const retryDelay = Math.min(1000 * Math.pow(2, attempt - 1), 10000);
        logger.info(`⏳ Retrying in ${retryDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      }
    }

    throw new Error('Generation failed after all retries');
  }

  private async inferPlacement(userPrompt: string, conversationHistory: ConversationMessage[] = [], domainClassification?: any): Promise<string> {
    try {
      const { aiReliabilitySystem } = await import('../ai/aiReliabilitySystem');
      
      // Use domain classification context if available
      const domainContext = domainClassification ? `
DOMAIN CLASSIFICATION:
- Primary Domain: ${domainClassification.primaryDomain}
- Cultural Sensitivity: ${domainClassification.culturalSensitivity}
- Complexity Level: ${domainClassification.complexityLevel}
- Key Elements: ${domainClassification.keyElements?.join(', ') || 'Not specified'}` : '';

      const placementInferencePrompt = `As a garment placement specialist, analyze this design request to determine the optimal placement:

USER PROMPT: "${userPrompt}"
CONVERSATION CONTEXT: ${conversationHistory.map(msg => `${msg.role}: ${msg.content}`).join('\n')}${domainContext}

Consider these factors:
1. **Design Complexity**: Simple designs → front chest, Complex designs → back placement
2. **Content Type**: Logos → front chest, Artwork → back, Text → various
3. **Size Requirements**: Large designs need back/oversized placement
4. **Cultural Context**: Some designs work better in specific placements
5. **User Intent**: Direct placement mentions, implied preferences

Available placements:
- front_chest: Small to medium logos, simple text, brand elements
- tshirt_back: Standard back designs, medium complexity
- oversized_tshirt_back: Large, detailed artwork, posters, complex designs
- hoodie_back: Hoodie-specific designs, large format artwork
- sleeve: Accent designs, complementary elements

Provide placement analysis as JSON:
{
  "recommendedPlacement": "oversized_tshirt_back",
  "confidence": 0.88,
  "reasoning": "Detailed explanation for this placement choice",
  "alternatives": ["tshirt_back", "hoodie_back"],
  "sizeRequirement": "large|medium|small",
  "complexityMatch": 0.9,
  "culturalConsiderations": ["Any cultural placement preferences"]
}

Choose the placement that best matches the design's requirements and user intent.`;

      const response = await aiReliabilitySystem.makeReliableAIRequest({
        prompt: placementInferencePrompt,
        priority: 'normal',
        maxTokens: 800,
        temperature: 0.3
      });

      const analysis = JSON.parse(response.content);
      
      logger.info('🎯 AI Placement Inference', {
        prompt: userPrompt.substring(0, 50),
        recommendedPlacement: analysis.recommendedPlacement,
        confidence: analysis.confidence,
        reasoning: analysis.reasoning
      });

      return analysis.recommendedPlacement;

    } catch (error) {
      logger.error('AI placement inference failed, using fallback', { error, prompt: userPrompt });
      return this.fallbackPlacementInference(userPrompt);
    }
  }

  private async inferStyle(userPrompt: string, conversationHistory: ConversationMessage[] = [], domainClassification?: any): Promise<string> {
    try {
      const { aiReliabilitySystem } = await import('../ai/aiReliabilitySystem');
      
      const domainContext = domainClassification ? `
DOMAIN CLASSIFICATION:
- Primary Domain: ${domainClassification.primaryDomain}
- Suggested Style Elements: ${domainClassification.keyElements?.join(', ') || 'Not specified'}` : '';

      const styleInferencePrompt = `As a design style specialist, analyze this request to determine the optimal style approach:

USER PROMPT: "${userPrompt}"
CONVERSATION CONTEXT: ${conversationHistory.map(msg => `${msg.role}: ${msg.content}`).join('\n')}${domainContext}

Available styles:
- minimalist: Clean, simple, geometric, modern aesthetic
- detailed: Rich, complex, intricate artwork with many elements
- artistic: Creative, expressive, painterly, fine art approach
- corporate: Professional, business-appropriate, clean branding
- modern: Contemporary, trendy, current design aesthetics
- vintage: Retro, classic, nostalgic, historical styles
- streetwear: Urban, edgy, contemporary street fashion
- band_poster: Music-inspired, concert poster aesthetic

Analyze based on:
1. **Content References**: Historical, cultural, artistic style cues
2. **Aesthetic Keywords**: Clean, detailed, artistic, simple, etc.
3. **Domain Context**: How this domain typically expresses itself
4. **Target Audience**: Style preferences of likely users
5. **Production Considerations**: What works best for this style

Provide style analysis as JSON:
{
  "recommendedStyle": "vintage",
  "confidence": 0.92,
  "reasoning": "Detailed explanation for this style choice",
  "styleCharacteristics": ["Specific visual traits this style should have"],
  "domainAlignment": 0.9,
  "alternatives": ["modern", "artistic"]
}`;

      const response = await aiReliabilitySystem.makeReliableAIRequest({
        prompt: styleInferencePrompt,
        priority: 'normal',
        maxTokens: 800,
        temperature: 0.3
      });

      const analysis = JSON.parse(response.content);
      
      logger.info('🎨 AI Style Inference', {
        prompt: userPrompt.substring(0, 50),
        recommendedStyle: analysis.recommendedStyle,
        confidence: analysis.confidence,
        domainAlignment: analysis.domainAlignment
      });

      return analysis.recommendedStyle;

    } catch (error) {
      logger.error('AI style inference failed, using fallback', { error, prompt: userPrompt });
      return this.fallbackStyleInference(userPrompt);
    }
  }

  private async inferDesignType(userPrompt: string, conversationHistory: ConversationMessage[] = [], domainClassification?: any): Promise<ConversationContext['designType']> {
    try {
      const { aiReliabilitySystem } = await import('../ai/aiReliabilitySystem');
      
      const typeInferencePrompt = `As a design type specialist, classify this request into the most appropriate design category:

USER PROMPT: "${userPrompt}"
CONVERSATION CONTEXT: ${conversationHistory.map(msg => `${msg.role}: ${msg.content}`).join('\n')}

Available design types:
- logo: Brand identifiers, company logos, symbolic marks
- graphic: Illustrations, artwork, visual compositions
- illustration: Detailed drawings, artistic representations
- pattern: Repeating designs, textures, decorative patterns
- text: Typography-focused, text-based designs
- general: Mixed or unclear category designs

Analyze based on:
1. **Primary Content**: What is the main visual element
2. **Intent Keywords**: Logo, illustration, pattern, text references
3. **Complexity Indicators**: Simple mark vs detailed artwork
4. **Usage Context**: Branding vs artistic vs decorative

Provide type analysis as JSON:
{
  "recommendedType": "illustration",
  "confidence": 0.91,
  "reasoning": "Explanation for this type classification",
  "primaryElements": ["Main visual components expected"],
  "complexityLevel": "simple|moderate|complex"
}`;

      const response = await aiReliabilitySystem.makeReliableAIRequest({
        prompt: typeInferencePrompt,
        priority: 'normal',
        maxTokens: 600,
        temperature: 0.2
      });

      const analysis = JSON.parse(response.content);
      
      logger.info('📋 AI Design Type Inference', {
        prompt: userPrompt.substring(0, 50),
        recommendedType: analysis.recommendedType,
        confidence: analysis.confidence
      });

      return analysis.recommendedType as ConversationContext['designType'];

    } catch (error) {
      logger.error('AI design type inference failed, using fallback', { error, prompt: userPrompt });
      return this.fallbackDesignTypeInference(userPrompt);
    }
  }

  // Fallback inference methods
  private fallbackPlacementInference(userPrompt: string): string {
    const prompt = userPrompt.toLowerCase();
    
    if (prompt.match(/\b(back|rear)\b/)) {
      if (prompt.match(/\b(oversized|large|big|detailed|poster)\b/)) {
        return 'oversized_tshirt_back';
      } else if (prompt.match(/\b(hoodie|sweatshirt)\b/)) {
        return 'hoodie_back';
      } else {
        return 'tshirt_back';
      }
    } else if (prompt.match(/\b(front|chest|center)\b/)) {
      return 'front_chest';
    } else if (prompt.match(/\b(sleeve|arm)\b/)) {
      return 'sleeve';
    } else {
      // Intelligent content-based inference
      if (prompt.match(/\b(large|detailed|poster|artwork|illustration|complex)\b/)) {
        return 'oversized_tshirt_back';
      } else if (prompt.match(/\b(logo|brand|simple|small|text)\b/)) {
        return 'front_chest';
      } else {
        return 'tshirt_back';
      }
    }
  }

  private fallbackStyleInference(userPrompt: string): string {
    const prompt = userPrompt.toLowerCase();
    
    if (prompt.match(/\b(vintage|retro|classic|antique|old.school|nostalgic)\b/)) {
      return 'vintage';
    } else if (prompt.match(/\b(minimal|clean|simple|geometric|modern|sleek)\b/)) {
      return 'minimalist';
    } else if (prompt.match(/\b(street|urban|graffiti|hip.hop|edgy)\b/)) {
      return 'streetwear';
    } else if (prompt.match(/\b(band|music|concert|poster|album)\b/)) {
      return 'band_poster';
    } else if (prompt.match(/\b(art|artistic|creative|illustration|painterly)\b/)) {
      return 'artistic';
    } else if (prompt.match(/\b(detailed|complex|intricate|elaborate)\b/)) {
      return 'detailed';
    } else if (prompt.match(/\b(corporate|professional|business|brand)\b/)) {
      return 'corporate';
    } else {
      return 'modern';
    }
  }

  private fallbackDesignTypeInference(userPrompt: string): ConversationContext['designType'] {
    const prompt = userPrompt.toLowerCase();
    
    if (prompt.match(/\b(logo|brand|mark|symbol|emblem)\b/)) return 'logo';
    if (prompt.match(/\b(illustration|drawing|artwork|art|picture)\b/)) return 'illustration';
    if (prompt.match(/\b(pattern|texture|repeat|geometric)\b/)) return 'pattern';
    if (prompt.match(/\b(text|typography|font|letter|word)\b/)) return 'text';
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
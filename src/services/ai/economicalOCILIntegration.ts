/**
 * Economical OCIL Integration - Cost-Optimized Real AI Intelligence
 * Strategic model usage: GPT-3.5 for most tasks, GPT-4 only where critical
 */

import { 
  createOptimizedLLM, 
  createOptimizedEmbeddings, 
  selectOptimalModel,
  CostOptimizationMonitor,
  COMPONENT_CONFIGS 
} from './costOptimizedConfig';
import { HumanMessage, AIMessage, BaseMessage } from '@langchain/core/messages';
import { logger } from '@/utils/logger';

interface EconomicalOCILRequest {
  userMessage: string;
  conversationHistory: BaseMessage[];
  sessionId: string;
  userId?: string;
  userTier: 'free' | 'premium' | 'enterprise';
  budgetConstraint?: number; // Maximum cost per conversation
  prioritizeSpeed?: boolean;
}

interface EconomicalOCILResponse {
  response: string;
  readyToGenerate: boolean;
  optimizedPrompt?: string;
  designContext: any;
  confidence: number;
  reasoning: string[];
  processingTime: number;
  actualCost: number;
  modelUsage: Record<string, string>;
  costBreakdown: Record<string, number>;
  nextSteps: string[];
}

export class EconomicalOCILSystem {
  private initialized = false;
  
  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    logger.info('Initializing Economical OCIL system');
    this.initialized = true;
  }

  async processEconomicalConversation(request: EconomicalOCILRequest): Promise<EconomicalOCILResponse> {
    const startTime = Date.now();
    
    // Reset cost tracking for this conversation
    CostOptimizationMonitor.resetAnalytics();
    
    logger.info('Processing economical OCIL conversation', {
      userTier: request.userTier,
      budgetConstraint: request.budgetConstraint,
      messageLength: request.userMessage.length,
      sessionId: request.sessionId,
    });

    try {
      // Determine processing strategy based on user tier and constraints
      const strategy = this.determineProcessingStrategy(request);
      
      let result: EconomicalOCILResponse;
      
      switch (strategy) {
        case 'premium_intelligence':
          result = await this.processPremiumIntelligence(request);
          break;
          
        case 'balanced_intelligence':
          result = await this.processBalancedIntelligence(request);
          break;
          
        case 'economy_intelligence':
          result = await this.processEconomyIntelligence(request);
          break;
          
        case 'freemium_intelligence':
        default:
          result = await this.processFreemiumIntelligence(request);
          break;
      }
      
      const processingTime = Date.now() - startTime;
      const analytics = CostOptimizationMonitor.getAnalytics();
      
      result.processingTime = processingTime;
      result.actualCost = analytics.totalCost;
      result.costBreakdown = analytics.costByComponent;
      
      logger.info('Economical OCIL conversation completed', {
        strategy,
        processingTime,
        actualCost: analytics.totalCost,
        confidence: result.confidence,
        sessionId: request.sessionId,
      });
      
      return result;
      
    } catch (error) {
      logger.error('Economical OCIL conversation failed', {
        error: error instanceof Error ? error.message : String(error),
        sessionId: request.sessionId,
      });
      
      return this.generateFallbackResponse(request, Date.now() - startTime);
    }
  }

  private determineProcessingStrategy(request: EconomicalOCILRequest): string {
    // Budget constraint override
    if (request.budgetConstraint) {
      if (request.budgetConstraint < 0.02) return 'freemium_intelligence';
      if (request.budgetConstraint < 0.05) return 'economy_intelligence';
      if (request.budgetConstraint < 0.10) return 'balanced_intelligence';
    }
    
    // User tier-based strategy
    switch (request.userTier) {
      case 'enterprise': return 'premium_intelligence';
      case 'premium': return 'balanced_intelligence';
      case 'free': 
      default: 
        return request.prioritizeSpeed ? 'freemium_intelligence' : 'economy_intelligence';
    }
  }

  private async processPremiumIntelligence(request: EconomicalOCILRequest): Promise<EconomicalOCILResponse> {
    logger.info('Processing with premium intelligence (selective GPT-4 usage)');
    
    // Use GPT-4 for critical analysis, GPT-3.5 for supporting tasks
    const conversationLLM = createOptimizedLLM('high'); // GPT-4 for conversation
    const contextLLM = createOptimizedLLM('medium');    // GPT-3.5 for context
    const promptLLM = createOptimizedLLM('high');       // GPT-4 for final prompt
    
    // Step 1: Analyze conversation with GPT-4
    const conversationAnalysis = await this.analyzeConversationIntelligently(
      request.userMessage,
      request.conversationHistory,
      conversationLLM,
      'conversation_analysis'
    );
    
    // Step 2: Extract context with GPT-3.5 (cheaper)
    const contextExtraction = await this.extractDesignContext(
      request.userMessage,
      conversationAnalysis,
      contextLLM,
      'context_extraction'
    );
    
    // Step 3: Generate optimized prompt with GPT-4 (critical for quality)
    let optimizedPrompt = '';
    if (contextExtraction.readyToGenerate) {
      optimizedPrompt = await this.generateOptimizedPrompt(
        contextExtraction.context,
        promptLLM,
        'prompt_optimization'
      );
    }
    
    return {
      response: conversationAnalysis.response,
      readyToGenerate: contextExtraction.readyToGenerate,
      optimizedPrompt,
      designContext: contextExtraction.context,
      confidence: Math.max(conversationAnalysis.confidence, contextExtraction.confidence),
      reasoning: [...conversationAnalysis.reasoning, ...contextExtraction.reasoning],
      processingTime: 0,
      actualCost: 0,
      modelUsage: {
        conversation: 'gpt-4-1106-preview',
        context: 'gpt-3.5-turbo-1106', 
        prompt: 'gpt-4-1106-preview'
      },
      costBreakdown: {},
      nextSteps: this.generateNextSteps(contextExtraction),
    };
  }

  private async processBalancedIntelligence(request: EconomicalOCILRequest): Promise<EconomicalOCILResponse> {
    logger.info('Processing with balanced intelligence (mostly GPT-3.5)');
    
    // Use GPT-3.5 for most tasks, GPT-4 only for final prompt
    const standardLLM = createOptimizedLLM('medium');   // GPT-3.5 for most tasks
    const promptLLM = createOptimizedLLM('high');       // GPT-4 for final prompt only
    
    // Step 1: Analyze conversation with GPT-3.5
    const conversationAnalysis = await this.analyzeConversationIntelligently(
      request.userMessage,
      request.conversationHistory,
      standardLLM,
      'conversation_analysis'
    );
    
    // Step 2: Extract context with GPT-3.5
    const contextExtraction = await this.extractDesignContext(
      request.userMessage,
      conversationAnalysis,
      standardLLM,
      'context_extraction'
    );
    
    // Step 3: Generate optimized prompt with GPT-4 (only when ready)
    let optimizedPrompt = '';
    if (contextExtraction.readyToGenerate) {
      optimizedPrompt = await this.generateOptimizedPrompt(
        contextExtraction.context,
        promptLLM,
        'prompt_optimization'
      );
    }
    
    return {
      response: conversationAnalysis.response,
      readyToGenerate: contextExtraction.readyToGenerate,
      optimizedPrompt,
      designContext: contextExtraction.context,
      confidence: Math.max(conversationAnalysis.confidence, contextExtraction.confidence),
      reasoning: [...conversationAnalysis.reasoning, ...contextExtraction.reasoning],
      processingTime: 0,
      actualCost: 0,
      modelUsage: {
        conversation: 'gpt-3.5-turbo-1106',
        context: 'gpt-3.5-turbo-1106',
        prompt: 'gpt-4-1106-preview'
      },
      costBreakdown: {},
      nextSteps: this.generateNextSteps(contextExtraction),
    };
  }

  private async processEconomyIntelligence(request: EconomicalOCILRequest): Promise<EconomicalOCILResponse> {
    logger.info('Processing with economy intelligence (GPT-3.5 only)');
    
    // Use GPT-3.5 for everything, with optimized prompts
    const economyLLM = createOptimizedLLM('medium');
    
    // Single-step analysis to minimize API calls
    const combinedAnalysis = await this.analyzeCombinedIntelligently(
      request.userMessage,
      request.conversationHistory,
      economyLLM,
      'combined_analysis'
    );
    
    return {
      response: combinedAnalysis.response,
      readyToGenerate: combinedAnalysis.readyToGenerate,
      optimizedPrompt: combinedAnalysis.optimizedPrompt,
      designContext: combinedAnalysis.context,
      confidence: combinedAnalysis.confidence,
      reasoning: combinedAnalysis.reasoning,
      processingTime: 0,
      actualCost: 0,
      modelUsage: {
        combined: 'gpt-3.5-turbo-1106'
      },
      costBreakdown: {},
      nextSteps: this.generateNextSteps(combinedAnalysis),
    };
  }

  private async processFreemiumIntelligence(request: EconomicalOCILRequest): Promise<EconomicalOCILResponse> {
    logger.info('Processing with freemium intelligence (minimal cost)');
    
    // Use cheapest GPT-3.5 with minimal tokens
    const freemiumLLM = createOptimizedLLM('low', { maxTokens: 500 });
    
    // Ultra-simple analysis
    const simpleAnalysis = await this.analyzeSimple(
      request.userMessage,
      freemiumLLM,
      'simple_analysis'
    );
    
    return {
      response: simpleAnalysis.response,
      readyToGenerate: false, // Freemium users need premium for generation
      designContext: { originalUserPrompt: request.userMessage },
      confidence: 0.6,
      reasoning: ['Basic analysis completed'],
      processingTime: 0,
      actualCost: 0,
      modelUsage: {
        simple: 'gpt-3.5-turbo'
      },
      costBreakdown: {},
      nextSteps: ['Upgrade to premium for advanced features', 'Provide more details'],
    };
  }

  // Helper methods for AI analysis
  private async analyzeConversationIntelligently(
    userMessage: string,
    conversationHistory: BaseMessage[],
    llm: any,
    component: string
  ): Promise<{
    response: string;
    confidence: number;
    reasoning: string[];
    readyToGenerate: boolean;
  }> {
    const prompt = `Analyze this design conversation and provide intelligent guidance.

User Message: "${userMessage}"

Conversation History: ${conversationHistory.map(m => m.content).join('\n')}

Tasks:
1. Understand the user's design intent and requirements
2. Assess if we have enough information to proceed
3. Generate appropriate follow-up questions if needed
4. Provide confidence score (0-1) for proceeding to generation

Respond with JSON:
{
  "response": "conversational response to user",
  "confidence": 0.0-1.0,
  "reasoning": ["analysis step 1", "analysis step 2"],
  "readyToGenerate": boolean
}`;

    const tokens = this.estimateTokens(prompt);
    CostOptimizationMonitor.trackUsage(component, llm.modelName, tokens);

    const result = await llm.invoke([new HumanMessage(prompt)]);
    
    try {
      return JSON.parse(result.content);
    } catch (error) {
      return {
        response: "I'd like to help you create a design. Could you tell me more about what you have in mind?",
        confidence: 0.3,
        reasoning: ['JSON parsing failed, using fallback'],
        readyToGenerate: false,
      };
    }
  }

  private async extractDesignContext(
    userMessage: string,
    analysis: any,
    llm: any,
    component: string
  ): Promise<{
    context: any;
    confidence: number;
    reasoning: string[];
    readyToGenerate: boolean;
  }> {
    const prompt = `Extract design context from this conversation.

User Message: "${userMessage}"
Analysis: ${JSON.stringify(analysis)}

Extract:
- Design type (logo, illustration, pattern, etc.)
- Style preferences (minimalist, vintage, modern, etc.)
- Placement (front chest, back, sleeve, etc.)
- Target audience and emotional tone
- Print method requirements

Respond with JSON:
{
  "context": { extracted design context },
  "confidence": 0.0-1.0,
  "reasoning": ["extraction logic"],
  "readyToGenerate": boolean
}`;

    const tokens = this.estimateTokens(prompt);
    CostOptimizationMonitor.trackUsage(component, llm.modelName, tokens);

    const result = await llm.invoke([new HumanMessage(prompt)]);
    
    try {
      return JSON.parse(result.content);
    } catch (error) {
      return {
        context: { originalUserPrompt: userMessage },
        confidence: 0.3,
        reasoning: ['Context extraction failed'],
        readyToGenerate: false,
      };
    }
  }

  private async generateOptimizedPrompt(
    context: any,
    llm: any,
    component: string
  ): Promise<string> {
    const prompt = `Create an optimized DALL-E 3 prompt based on this design context:

${JSON.stringify(context, null, 2)}

Requirements:
- Include technical specifications for print production
- Specify style, composition, and quality requirements
- Add negative prompts to avoid common issues
- Optimize for commercial print quality

Generate a comprehensive, production-ready prompt:`;

    const tokens = this.estimateTokens(prompt);
    CostOptimizationMonitor.trackUsage(component, llm.modelName, tokens);

    const result = await llm.invoke([new HumanMessage(prompt)]);
    return result.content;
  }

  private async analyzeCombinedIntelligently(
    userMessage: string,
    conversationHistory: BaseMessage[],
    llm: any,
    component: string
  ): Promise<{
    response: string;
    readyToGenerate: boolean;
    optimizedPrompt?: string;
    context: any;
    confidence: number;
    reasoning: string[];
  }> {
    const prompt = `Perform complete design conversation analysis and optimization in one step.

User Message: "${userMessage}"
History: ${conversationHistory.map(m => m.content).join('\n')}

Tasks:
1. Analyze user intent and extract design requirements
2. Determine if ready to generate or need more info
3. If ready, create optimized DALL-E prompt
4. If not ready, ask intelligent follow-up questions

Respond with JSON:
{
  "response": "response to user",
  "readyToGenerate": boolean,
  "optimizedPrompt": "DALL-E prompt if ready",
  "context": { extracted context },
  "confidence": 0.0-1.0,
  "reasoning": ["analysis steps"]
}`;

    const tokens = this.estimateTokens(prompt);
    CostOptimizationMonitor.trackUsage(component, llm.modelName, tokens);

    const result = await llm.invoke([new HumanMessage(prompt)]);
    
    try {
      return JSON.parse(result.content);
    } catch (error) {
      return {
        response: "I understand you want to create a design. Could you provide more details about the style and placement?",
        readyToGenerate: false,
        context: { originalUserPrompt: userMessage },
        confidence: 0.3,
        reasoning: ['Combined analysis failed'],
      };
    }
  }

  private async analyzeSimple(
    userMessage: string,
    llm: any,
    component: string
  ): Promise<{
    response: string;
  }> {
    const prompt = `Provide a helpful response to this design request: "${userMessage}"

Keep it brief and ask one clarifying question to help them create a better design.`;

    const tokens = this.estimateTokens(prompt);
    CostOptimizationMonitor.trackUsage(component, llm.modelName, tokens);

    const result = await llm.invoke([new HumanMessage(prompt)]);
    
    return {
      response: result.content,
    };
  }

  private estimateTokens(text: string): number {
    // Rough estimation: ~4 characters per token
    return Math.ceil(text.length / 4);
  }

  private generateNextSteps(analysis: any): string[] {
    if (analysis.readyToGenerate) {
      return ['Generate AI design', 'Review and refine'];
    } else {
      return ['Continue conversation', 'Provide more details', 'Specify style preferences'];
    }
  }

  private generateFallbackResponse(
    request: EconomicalOCILRequest,
    processingTime: number
  ): EconomicalOCILResponse {
    return {
      response: "I'd be happy to help you create a design! Could you tell me what type of design you're looking for and where you'd like it placed?",
      readyToGenerate: false,
      designContext: { originalUserPrompt: request.userMessage },
      confidence: 0.3,
      reasoning: ['Fallback response due to error'],
      processingTime,
      actualCost: 0,
      modelUsage: { fallback: 'none' },
      costBreakdown: {},
      nextSteps: ['Try again', 'Provide more details'],
    };
  }
}

// Export cost-optimized system
export const economicalOCIL = new EconomicalOCILSystem();

// Helper function for message history
export function createMessageHistory(messages: { role: 'user' | 'assistant'; content: string }[]): BaseMessage[] {
  return messages.map(msg => 
    msg.role === 'user' ? new HumanMessage(msg.content) : new AIMessage(msg.content)
  );
}

export default economicalOCIL;
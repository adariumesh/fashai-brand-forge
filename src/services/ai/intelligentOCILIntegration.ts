/**
 * Intelligent OCIL Integration - Main Entry Point
 * Orchestrates all AI components for truly intelligent conversation
 */

import { designKnowledgeBase } from './designKnowledgeBase';
import { dynamicPromptGenerator } from './dynamicPromptGenerator';
import { conversationStateManager } from './conversationStateManager';
import { multiAgentOCIL } from './multiAgentOCIL';
import { intelligentOCIL } from './intelligentOCIL';
import { HumanMessage, AIMessage, BaseMessage } from '@langchain/core/messages';
import { logger } from '@/utils/logger';

// Main intelligence mode selection
type IntelligenceMode = 'standard' | 'multi_agent' | 'deep_analysis' | 'rapid_response';

interface IntelligentOCILRequest {
  userMessage: string;
  conversationHistory: BaseMessage[];
  sessionId: string;
  userId?: string;
  mode?: IntelligenceMode;
  preferences?: {
    prioritizeSpeed?: boolean;
    prioritizeQuality?: boolean;
    budgetConstraints?: boolean;
    expertiseLevel?: 'novice' | 'intermediate' | 'expert';
  };
}

interface IntelligentOCILResponse {
  response: string;
  readyToGenerate: boolean;
  optimizedPrompt?: string;
  designContext: any;
  confidence: number;
  reasoning: string[];
  processingTime: number;
  intelligenceMode: IntelligenceMode;
  agentInsights?: Record<string, any>;
  alternativeApproaches?: string[];
  nextSteps: string[];
  metadata: {
    tokensUsed: number;
    apiCalls: number;
    knowledgeRetrievals: number;
    processingStages: string[];
  };
}

export class IntelligentOCILOrchestrator {
  private initialized = false;
  
  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    logger.info('Initializing Intelligent OCIL system');
    
    try {
      // Initialize knowledge base with vector embeddings
      await designKnowledgeBase.initialize();
      
      // Log initialization success
      const stats = designKnowledgeBase.getStats();
      logger.info('Intelligent OCIL initialized successfully', {
        knowledgeEntries: stats.totalEntries,
        categories: Object.keys(stats.categoryCounts).length,
        averageConfidence: stats.averageConfidence,
      });
      
      this.initialized = true;
    } catch (error) {
      logger.error('Failed to initialize Intelligent OCIL', {
        error: error instanceof Error ? error.message : String(error),
      });
      throw new Error('Intelligent OCIL initialization failed');
    }
  }

  async processIntelligentConversation(request: IntelligentOCILRequest): Promise<IntelligentOCILResponse> {
    const startTime = Date.now();
    
    // Ensure system is initialized
    await this.initialize();
    
    logger.info('Processing intelligent OCIL conversation', {
      mode: request.mode || 'standard',
      messageLength: request.userMessage.length,
      historyLength: request.conversationHistory.length,
      sessionId: request.sessionId,
      userId: request.userId,
    });

    try {
      // Determine intelligence mode based on request and context
      const intelligenceMode = this.determineIntelligenceMode(request);
      
      let result: IntelligentOCILResponse;
      
      switch (intelligenceMode) {
        case 'multi_agent':
          result = await this.processMultiAgentMode(request, intelligenceMode);
          break;
          
        case 'deep_analysis':
          result = await this.processDeepAnalysisMode(request, intelligenceMode);
          break;
          
        case 'rapid_response': 
          result = await this.processRapidResponseMode(request, intelligenceMode);
          break;
          
        case 'standard':
        default:
          result = await this.processStandardMode(request, intelligenceMode);
          break;
      }
      
      const processingTime = Date.now() - startTime;
      result.processingTime = processingTime;
      
      logger.info('Intelligent OCIL conversation completed', {
        mode: intelligenceMode,
        processingTime,
        confidence: result.confidence,
        readyToGenerate: result.readyToGenerate,
        sessionId: request.sessionId,
      });
      
      return result;
      
    } catch (error) {
      logger.error('Intelligent OCIL conversation failed', {
        error: error instanceof Error ? error.message : String(error),
        sessionId: request.sessionId,
        userId: request.userId,
      });
      
      // Fallback to simple response
      return this.generateFallbackResponse(request, Date.now() - startTime);
    }
  }

  private determineIntelligenceMode(request: IntelligentOCILRequest): IntelligenceMode {
    // If mode is explicitly specified, use it
    if (request.mode) return request.mode;
    
    // Determine mode based on context and preferences
    const preferences = request.preferences || {};
    const conversationLength = request.conversationHistory.length;
    const messageComplexity = this.assessMessageComplexity(request.userMessage);
    
    // Multi-agent for complex, high-quality requests
    if (!preferences.prioritizeSpeed && 
        (preferences.prioritizeQuality || messageComplexity > 0.7 || conversationLength > 6)) {
      return 'multi_agent';
    }
    
    // Deep analysis for intermediate complexity
    if (messageComplexity > 0.5 && conversationLength > 2) {
      return 'deep_analysis';
    }
    
    // Rapid response for speed priority or simple requests
    if (preferences.prioritizeSpeed || messageComplexity < 0.3) {
      return 'rapid_response';
    }
    
    return 'standard';
  }

  private async processMultiAgentMode(
    request: IntelligentOCILRequest, 
    mode: IntelligenceMode
  ): Promise<IntelligentOCILResponse> {
    logger.info('Processing with multi-agent intelligence');
    
    // Use multi-agent collaboration for comprehensive analysis
    const collaboration = await multiAgentOCIL.collaborateOnDesign(
      request.userMessage,
      request.conversationHistory,
      request.sessionId
    );
    
    // Also get conversation state analysis
    const conversationResult = await conversationStateManager.processConversation(
      request.userMessage,
      request.conversationHistory,
      request.sessionId,
      request.userId
    );
    
    return {
      response: collaboration.collaborationSummary,
      readyToGenerate: collaboration.finalRecommendation?.readyToGenerate || false,
      optimizedPrompt: collaboration.optimizedPrompt,
      designContext: conversationResult.context,
      confidence: Math.max(collaboration.confidence, conversationResult.confidence),
      reasoning: [...collaboration.reasoning, ...conversationResult.reasoning.map(r => r.reasoning)],
      processingTime: 0, // Will be set by caller
      intelligenceMode: mode,
      agentInsights: collaboration.agentInsights,
      alternativeApproaches: [], // Would be populated by agents
      nextSteps: conversationResult.suggestedActions,
      metadata: {
        tokensUsed: 0, // Would track actual usage
        apiCalls: 5, // Estimate for multi-agent
        knowledgeRetrievals: 8, // Estimate
        processingStages: ['multi_agent_collaboration', 'conversation_analysis', 'synthesis'],
      },
    };
  }

  private async processDeepAnalysisMode(
    request: IntelligentOCILRequest, 
    mode: IntelligenceMode
  ): Promise<IntelligentOCILResponse> {
    logger.info('Processing with deep analysis intelligence');
    
    // Use the main intelligent OCIL with enhanced analysis
    const result = await intelligentOCIL.processIntelligentConversation(
      request.userMessage,
      request.conversationHistory
    );
    
    // Enhance with additional prompt optimization if ready
    let optimizedPrompt = result.optimizedPrompt;
    if (result.readyToGenerate && result.context) {
      const promptOptimization = await dynamicPromptGenerator.generateOptimizedPrompt(result.context);
      optimizedPrompt = promptOptimization.mainPrompt;
    }
    
    return {
      response: result.response,
      readyToGenerate: result.readyToGenerate,
      optimizedPrompt,
      designContext: result.context,
      confidence: result.confidence,
      reasoning: result.reasoning,
      processingTime: 0,
      intelligenceMode: mode,
      alternativeApproaches: result.suggestedQuestions || [],
      nextSteps: this.generateNextSteps(result),
      metadata: {
        tokensUsed: 0,
        apiCalls: 3,
        knowledgeRetrievals: 5,
        processingStages: ['conversation_analysis', 'context_extraction', 'prompt_optimization'],
      },
    };
  }

  private async processRapidResponseMode(
    request: IntelligentOCILRequest, 
    mode: IntelligenceMode
  ): Promise<IntelligentOCILResponse> {
    logger.info('Processing with rapid response intelligence');
    
    // Use conversation state manager for fast processing
    const result = await conversationStateManager.processConversation(
      request.userMessage,
      request.conversationHistory,
      request.sessionId,
      request.userId
    );
    
    return {
      response: result.response,
      readyToGenerate: result.readyToGenerate,
      optimizedPrompt: result.context.optimizedPrompt,
      designContext: result.context,
      confidence: result.confidence,
      reasoning: result.reasoning.map(r => r.reasoning),
      processingTime: 0,
      intelligenceMode: mode,
      nextSteps: result.suggestedActions,
      metadata: {
        tokensUsed: 0,
        apiCalls: 1,
        knowledgeRetrievals: 2,
        processingStages: ['rapid_conversation_analysis'],
      },
    };
  }

  private async processStandardMode(
    request: IntelligentOCILRequest, 
    mode: IntelligenceMode
  ): Promise<IntelligentOCILResponse> {
    logger.info('Processing with standard intelligence');
    
    // Use balanced approach with main intelligent OCIL
    const result = await intelligentOCIL.processIntelligentConversation(
      request.userMessage,
      request.conversationHistory
    );
    
    return {
      response: result.response,
      readyToGenerate: result.readyToGenerate,
      optimizedPrompt: result.optimizedPrompt,
      designContext: result.context,
      confidence: result.confidence,
      reasoning: result.reasoning,
      processingTime: 0,
      intelligenceMode: mode,
      nextSteps: this.generateNextSteps(result),
      metadata: {
        tokensUsed: 0,
        apiCalls: 2,
        knowledgeRetrievals: 3,
        processingStages: ['conversation_analysis', 'context_extraction'],
      },
    };
  }

  private assessMessageComplexity(message: string): number {
    // Simple complexity assessment based on message characteristics
    let complexity = 0;
    
    // Length factor
    if (message.length > 100) complexity += 0.2;
    if (message.length > 300) complexity += 0.2;
    
    // Technical terms
    const technicalTerms = ['print', 'screen', 'dtg', 'design', 'style', 'brand', 'placement'];
    const foundTerms = technicalTerms.filter(term => message.toLowerCase().includes(term)).length;
    complexity += (foundTerms / technicalTerms.length) * 0.3;
    
    // Multiple requirements
    const requirements = message.split(/[,;.]/).length;
    if (requirements > 3) complexity += 0.2;
    
    // Question complexity
    if (message.includes('?')) complexity += 0.1;
    
    return Math.min(complexity, 1.0);
  }

  private generateNextSteps(result: any): string[] {
    const steps: string[] = [];
    
    if (result.readyToGenerate) {
      steps.push('Generate AI design');
      steps.push('Review and refine');
    } else {
      steps.push('Continue conversation');
      if (result.suggestedQuestions?.length > 0) {
        steps.push('Answer clarifying questions');
      }
    }
    
    return steps;
  }

  private generateFallbackResponse(
    request: IntelligentOCILRequest, 
    processingTime: number
  ): IntelligentOCILResponse {
    return {
      response: "I understand you'd like to create a design. Could you tell me more about what you have in mind? For example, what type of design, where it should be placed, and what style you prefer?",
      readyToGenerate: false,
      designContext: { originalUserPrompt: request.userMessage },
      confidence: 0.3,
      reasoning: ['Fallback response due to system error'],
      processingTime,
      intelligenceMode: 'standard',
      nextSteps: ['Provide more details', 'Try rephrasing your request'],
      metadata: {
        tokensUsed: 0,
        apiCalls: 0,
        knowledgeRetrievals: 0,
        processingStages: ['fallback'],
      },
    };
  }

  // Analytics and monitoring
  async getSystemStats(): Promise<{
    knowledgeBase: any;
    processingStats: any;
    healthStatus: string;
  }> {
    return {
      knowledgeBase: designKnowledgeBase.getStats(),
      processingStats: {
        // Would track actual usage statistics
        totalConversations: 0,
        averageProcessingTime: 0,
        successRate: 0,
      },
      healthStatus: this.initialized ? 'healthy' : 'uninitialized',
    };
  }

  // Learning and improvement
  async provideFeedback(
    sessionId: string,
    feedback: 'positive' | 'negative' | 'neutral',
    details?: string
  ): Promise<void> {
    logger.info('Received intelligent OCIL feedback', {
      sessionId,
      feedback,
      details: details?.substring(0, 100),
    });
    
    // This would integrate with learning systems to improve future performance
    // Could update knowledge base confidence scores, prompt templates, etc.
  }
}

// Export singleton instance
export const intelligentOCILOrchestrator = new IntelligentOCILOrchestrator();

// Helper function to create proper message history
export function createMessageHistory(messages: { role: 'user' | 'assistant'; content: string }[]): BaseMessage[] {
  return messages.map(msg => 
    msg.role === 'user' ? new HumanMessage(msg.content) : new AIMessage(msg.content)
  );
}

// Export main interface for easy integration
export { IntelligentOCILRequest, IntelligentOCILResponse };
export default intelligentOCILOrchestrator;
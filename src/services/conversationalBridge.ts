/**
 * Minimal Conversational Bridge - Let OpenAI handle everything
 * 
 * Natural Chat → OpenAI Analysis → Your Agentic System
 */

import { logger } from '@/utils/logger';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface BridgeResponse {
  success: boolean;
  response: string;
  conversationComplete: boolean;
  extractedContext?: any;
  readyForAgentic: boolean;
  error?: string;
  sessionId?: string;
  progressTracking?: {
    bridgePhase: 'conversation' | 'analysis' | 'agentic_trigger';
    timestamp: Date;
    contextPreservationData?: any;
  };
  detailedLog?: {
    conversationAnalysis: any;
    contextExtractionAttempts: number;
    bridgePerformanceMetrics: any;
  };
}

class ConversationalBridge {
  private supabaseUrl: string;
  private supabaseKey: string;
  private conversationSessions: Map<string, {
    messages: ChatMessage[];
    extractedContext: any;
    bridgeStartTime: Date;
    analysisAttempts: number;
    progressLog: Array<{
      phase: string;
      timestamp: Date;
      data: any;
    }>;
  }> = new Map();

  constructor() {
    this.supabaseUrl = import.meta.env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
    this.supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
  }

  async processConversation(messages: ChatMessage[], sessionId?: string): Promise<BridgeResponse> {
    const currentSessionId = sessionId || `bridge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = new Date();
    
    // Initialize session tracking
    if (!this.conversationSessions.has(currentSessionId)) {
      this.conversationSessions.set(currentSessionId, {
        messages: [],
        extractedContext: {},
        bridgeStartTime: startTime,
        analysisAttempts: 0,
        progressLog: []
      });
    }

    const session = this.conversationSessions.get(currentSessionId)!;
    session.messages = messages;
    session.progressLog.push({
      phase: 'conversation_processing_started',
      timestamp: startTime,
      data: { messageCount: messages.length }
    });

    logger.info('🌉 Bridge processing conversation', {
      sessionId: currentSessionId,
      messageCount: messages.length,
      existingContext: Object.keys(session.extractedContext).length
    });
    try {
      // Step 1: Natural conversation with context preservation
      session.progressLog.push({
        phase: 'natural_chat_processing',
        timestamp: new Date(),
        data: { preservedContext: session.extractedContext }
      });
      
      const conversationResult = await this.handleChatWithContext(messages, session.extractedContext, currentSessionId);
      
      if (!conversationResult.success) {
        return {
          ...conversationResult,
          sessionId: currentSessionId,
          progressTracking: {
            bridgePhase: 'conversation',
            timestamp: new Date(),
            contextPreservationData: session.extractedContext
          },
          detailedLog: {
            conversationAnalysis: { failed: true, reason: 'chat_processing_failed' },
            contextExtractionAttempts: session.analysisAttempts,
            bridgePerformanceMetrics: this.getBridgeMetrics(session)
          }
        };
      }

      // Step 2: Enhanced analysis with context preservation
      session.analysisAttempts++;
      session.progressLog.push({
        phase: 'conversation_analysis_started',
        timestamp: new Date(),
        data: { attempt: session.analysisAttempts }
      });

      const analysisResult = await this.analyzeWithEnhancedContext(messages, conversationResult.response, session, currentSessionId);

      // Preserve and accumulate context
      if (analysisResult.context) {
        session.extractedContext = {
          ...session.extractedContext,
          ...analysisResult.context,
          // Keep conversation history for context
          conversationHistory: messages,
          lastAnalysisTimestamp: new Date(),
          bridgeSessionId: currentSessionId
        };
      }

      session.progressLog.push({
        phase: 'conversation_analysis_complete',
        timestamp: new Date(),
        data: {
          isComplete: analysisResult.isComplete,
          contextKeys: Object.keys(session.extractedContext)
        }
      });

      const bridgeResponse: BridgeResponse = {
        success: true,
        response: conversationResult.response,
        conversationComplete: analysisResult.isComplete,
        extractedContext: session.extractedContext,
        readyForAgentic: analysisResult.isComplete,
        sessionId: currentSessionId,
        progressTracking: {
          bridgePhase: analysisResult.isComplete ? 'agentic_trigger' : 'analysis',
          timestamp: new Date(),
          contextPreservationData: {
            totalContextKeys: Object.keys(session.extractedContext).length,
            conversationRounds: session.analysisAttempts,
            cumulativeContext: session.extractedContext
          }
        },
        detailedLog: {
          conversationAnalysis: analysisResult,
          contextExtractionAttempts: session.analysisAttempts,
          bridgePerformanceMetrics: this.getBridgeMetrics(session)
        }
      };

      logger.info('✅ Bridge conversation processed', {
        sessionId: currentSessionId,
        isComplete: analysisResult.isComplete,
        contextPreserved: Object.keys(session.extractedContext).length,
        totalAttempts: session.analysisAttempts
      });

      return bridgeResponse;

    } catch (error) {
      // Enhanced error handling with context preservation
      session.progressLog.push({
        phase: 'bridge_error',
        timestamp: new Date(),
        data: { 
          error: error instanceof Error ? error.message : String(error),
          preservedContext: session.extractedContext
        }
      });

      logger.error('❌ Conversational bridge error:', {
        error: error instanceof Error ? error.message : String(error),
        sessionId: currentSessionId,
        preservedContext: Object.keys(session.extractedContext),
        progressLog: session.progressLog
      });
      
      return {
        success: false,
        response: "I'm having trouble right now. Could you describe your design idea?",
        conversationComplete: false,
        readyForAgentic: false,
        error: error instanceof Error ? error.message : String(error),
        sessionId: currentSessionId,
        progressTracking: {
          bridgePhase: 'conversation',
          timestamp: new Date(),
          contextPreservationData: session.extractedContext
        },
        detailedLog: {
          conversationAnalysis: { failed: true, error: error instanceof Error ? error.message : String(error) },
          contextExtractionAttempts: session.analysisAttempts,
          bridgePerformanceMetrics: this.getBridgeMetrics(session)
        }
      };
    }
  }

  /**
   * Get bridge performance metrics for logging
   */
  private getBridgeMetrics(session: any): any {
    const now = new Date();
    const totalDuration = now.getTime() - session.bridgeStartTime.getTime();
    
    return {
      totalDurationMs: totalDuration,
      analysisAttempts: session.analysisAttempts,
      progressLogEntries: session.progressLog.length,
      contextAccumulationSize: Object.keys(session.extractedContext).length,
      averagePhaseTime: session.progressLog.length > 0 ? totalDuration / session.progressLog.length : 0
    };
  }

  /**
   * Handle chat with preserved context awareness
   */
  private async handleChatWithContext(
    messages: ChatMessage[], 
    preservedContext: any, 
    sessionId: string
  ): Promise<{success: boolean, response: string}> {
    // Enhanced system prompt with context awareness
    const contextAwarePrompt = preservedContext && Object.keys(preservedContext).length > 0 
      ? `PRESERVED CONTEXT FROM PREVIOUS CONVERSATION:
${JSON.stringify(preservedContext, null, 2)}

Continue naturally from where you left off. Build on what you already know about their vision.` 
      : '';

    const systemPrompt: ChatMessage = {
      role: 'system',
      content: `You are a creative design assistant helping users create custom designs. Be conversational, natural, and engaging.

${contextAwarePrompt}

Your goal is to understand what they want to create through natural conversation:
- What type of design (logo, graphic, illustration, text-based)
- What style or theme they prefer  
- Colors they like
- Where it goes (front, back, sleeve of shirt/hoodie)
- Who it's for or what vibe they want

Have a natural back-and-forth conversation. Ask follow-up questions. Be curious about their vision.

When you feel you understand their vision well enough to create something great, naturally transition like:
"I love this direction! I think I have a clear picture of what you want now."
"This sounds amazing! I have enough to work with now."
"Perfect! I can definitely create something awesome based on this."

Be natural - don't use the exact same phrase every time.`
    };

    const conversationMessages = [systemPrompt, ...messages];

    const response = await fetch(`${this.supabaseUrl}/functions/v1/ai-chat-request`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.supabaseKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: conversationMessages,
        maxTokens: 300,
        temperature: 0.8
      })
    });

    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Chat failed');
    }

    return {
      success: true,
      response: data.content
    };
  }

  /**
   * Enhanced analysis with accumulated context preservation
   */
  private async analyzeWithEnhancedContext(
    messages: ChatMessage[], 
    latestResponse: string, 
    session: any, 
    sessionId: string
  ): Promise<{isComplete: boolean, context?: any}> {
    // Use AI to intelligently determine if conversation is complete
    const completionAnalysisPrompt = `Analyze this conversation to determine if the design assistant has gathered enough information to create a design.

Latest assistant response: "${latestResponse}"

Full conversation:
${messages.map(m => `${m.role}: ${m.content}`).join('\n')}

Does the assistant's latest response indicate they're ready to create the design? 
Look for natural transitions like:
- "I have a clear picture"
- "I can create something great"
- "I have enough to work with"
- "This sounds amazing, I'm ready to design"
- Similar natural phrases indicating readiness

Respond with only "YES" if ready to create, or "NO" if more conversation needed.`;

    try {
      const completionResponse = await fetch(`${this.supabaseUrl}/functions/v1/ai-chat-request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.supabaseKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: completionAnalysisPrompt }],
          maxTokens: 10,
          temperature: 0.1
        })
      });

      const completionData = await completionResponse.json();
      const isComplete = completionData.success && completionData.content.trim().toUpperCase().includes('YES');
      
      if (!isComplete) {
        return { isComplete: false };
      }
    } catch (error) {
      // Fallback to simple keyword detection
      const completionKeywords = [
        'clear picture', 'ready to', 'have enough', 'can create', 'sounds amazing',
        'love this direction', 'perfect', 'awesome', 'great', 'ready', 'let me create'
      ];
      
      const isComplete = completionKeywords.some(keyword => 
        latestResponse.toLowerCase().includes(keyword.toLowerCase())
      );
      
      if (!isComplete) {
        return { isComplete: false };
      }
    }

    // Enhanced context extraction with preservation of accumulated knowledge
    const conversationText = messages.map(m => `${m.role}: ${m.content}`).join('\n');
    const preservedContextText = Object.keys(session.extractedContext).length > 0 
      ? `\n\nPREVIOUSLY EXTRACTED CONTEXT:\n${JSON.stringify(session.extractedContext, null, 2)}` 
      : '';
    
    const extractionPrompt = `Analyze this design conversation and extract all the creative details mentioned.

CURRENT CONVERSATION:
${conversationText}
${preservedContextText}

Extract and MERGE with any previously extracted context to create a comprehensive understanding. Return as JSON:
{
  "userPrompt": "Combine EVERYTHING the user said across all conversations into one comprehensive, coherent description",
  "domain": "Main theme or category (e.g. 'Gothic Art', 'Nature', 'Music', 'Sports')",
  "designType": "What type of design (logo, illustration, graphic, pattern, text-based)",
  "style": "Style or aesthetic they want (e.g. 'dark gothic', 'minimalist', 'vintage', 'modern')",
  "colors": ["ALL colors mentioned across all conversations"],
  "placement": "Where on garment (front, back, sleeve, etc)",
  "targetAudience": "Who this is for or what vibe they want",
  "mood": "Overall feeling or atmosphere they described",
  "specificElements": ["ALL specific elements, symbols, or details mentioned"],
  "contextEvolution": "How their vision has evolved or been refined through conversation",
  "bridgeSessionId": "${sessionId}",
  "conversationRounds": ${session.analysisAttempts}
}

Be comprehensive - capture their COMPLETE creative vision including everything from previous conversations.`;

    try {
      const response = await fetch(`${this.supabaseUrl}/functions/v1/ai-chat-request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.supabaseKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: extractionPrompt }],
          maxTokens: 200,
          temperature: 0.1
        })
      });

      const data = await response.json();
      
      if (data.success) {
        const context = JSON.parse(data.content);
        return { isComplete: true, context };
      }
    } catch (error) {
      logger.warn('Context extraction failed', error);
    }

    // Fallback - just use the user's messages
    return {
      isComplete: true,
      context: {
        userPrompt: messages.filter(m => m.role === 'user').map(m => m.content).join(' '),
        domain: 'Design'
      }
    };
  }

  /**
   * Enhanced agentic trigger with context preservation and progress integration
   */
  async triggerAgenticSystem(
    context: any, 
    userTier: 'free' | 'premium' = 'free',
    bridgeSessionId?: string
  ): Promise<any> {
    const triggerStartTime = new Date();
    const sessionId = context.bridgeSessionId || bridgeSessionId || `agentic_${Date.now()}`;
    
    // Update bridge session progress
    if (bridgeSessionId && this.conversationSessions.has(bridgeSessionId)) {
      const session = this.conversationSessions.get(bridgeSessionId)!;
      session.progressLog.push({
        phase: 'agentic_system_trigger',
        timestamp: triggerStartTime,
        data: {
          contextTransferred: Object.keys(context),
          userTier,
          agenticSessionId: sessionId
        }
      });
    }
    try {
      logger.info('🤖 Connecting to agentic system with enhanced context', {
        contextKeys: Object.keys(context),
        bridgeSessionId,
        agenticSessionId: sessionId,
        contextEvolution: context.contextEvolution
      });

      // Call server-side agentic design workflow
      const agenticRequest = {
        userPrompt: context.userPrompt || 'Create a design',
        domain: context.domain || 'Design',
        targetDesignCount: userTier === 'premium' ? 25 : 10,
        userTier,
        designContext: {
          placement: context.placement,
          style: context.style,
          targetAudience: context.targetAudience,
          colors: context.colors,
          mood: context.mood,
          specificElements: context.specificElements
        },
        conversationHistory: context.conversationHistory
      };

      console.log('🔍 Attempting to call agentic Edge Function:', {
        url: `${this.supabaseUrl}/functions/v1/agentic-design-workflow`,
        hasAuth: !!this.supabaseKey,
        request: agenticRequest
      });

      const response = await fetch(`${this.supabaseUrl}/functions/v1/agentic-design-workflow`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.supabaseKey}`
        },
        body: JSON.stringify(agenticRequest)
      });

      console.log('🔍 Edge Function response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('🚨 Edge Function failed with:', errorText);
        throw new Error(`Agentic system failed: ${response.status} - ${errorText}`);
      }

      const result = await response.json();
      console.log('🎯 Real agentic result received:', result);

      // Log successful bridge-to-agentic handoff
      const handoffDuration = new Date().getTime() - triggerStartTime.getTime();
      
      if (bridgeSessionId && this.conversationSessions.has(bridgeSessionId)) {
        const session = this.conversationSessions.get(bridgeSessionId)!;
        session.progressLog.push({
          phase: 'agentic_system_connected',
          timestamp: new Date(),
          data: {
            success: result.success,
            handoffDurationMs: handoffDuration,
            agentProgress: result.agentProgress,
            promptCount: result.optimizedPrompts?.length || 0,
            confidence: result.confidence
          }
        });
      }

      logger.info('✅ Bridge-to-agentic handoff successful', {
        bridgeSessionId,
        agenticSessionId: sessionId,
        success: result.success,
        agentProgress: result.agentProgress,
        handoffDurationMs: handoffDuration,
        confidence: result.confidence
      });

      return {
        ...result,
        bridgeHandoff: {
          bridgeSessionId,
          agenticSessionId: sessionId,
          contextTransferred: Object.keys(context).length,
          handoffDurationMs: handoffDuration,
          conversationPreserved: true
        }
      };

    } catch (error) {
      // Enhanced error handling with bridge context preservation
      const errorDuration = new Date().getTime() - triggerStartTime.getTime();
      
      if (bridgeSessionId && this.conversationSessions.has(bridgeSessionId)) {
        const session = this.conversationSessions.get(bridgeSessionId)!;
        session.progressLog.push({
          phase: 'agentic_system_error',
          timestamp: new Date(),
          data: {
            error: error instanceof Error ? error.message : String(error),
            errorDurationMs: errorDuration,
            contextPreserved: Object.keys(context)
          }
        });
      }

      logger.error('❌ Bridge-to-agentic handoff failed:', {
        error: error instanceof Error ? error.message : String(error),
        bridgeSessionId,
        contextPreserved: Object.keys(context),
        errorDurationMs: errorDuration
      });
      
      throw error;
    }
  }

  /**
   * Get conversation session for debugging/monitoring
   */
  getSession(sessionId: string) {
    return this.conversationSessions.get(sessionId);
  }

  /**
   * Clear old sessions to prevent memory leaks
   */
  cleanupOldSessions(maxAgeMs: number = 24 * 60 * 60 * 1000) { // 24 hours
    const now = new Date();
    for (const [sessionId, session] of this.conversationSessions.entries()) {
      if (now.getTime() - session.bridgeStartTime.getTime() > maxAgeMs) {
        this.conversationSessions.delete(sessionId);
      }
    }
  }
  }

export const conversationalBridge = new ConversationalBridge();
export default conversationalBridge;
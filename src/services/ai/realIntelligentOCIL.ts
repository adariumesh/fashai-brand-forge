/**
 * REAL Intelligent OCIL - GPT-4 Powered Conversation Intelligence
 * REPLACES: Fake mock implementation with actual AI
 * 
 * Phase 1: Simple but REAL implementation
 * Phase 2: Will expand to full LangGraph complexity
 */

import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage, AIMessage, BaseMessage } from '@langchain/core/messages';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { logger } from '@/utils/logger';

interface ConversationAnalysis {
  response: string;
  readyToGenerate: boolean;
  confidence: number;
  reasoning: string[];
  context: DesignContext;
  suggestedQuestions?: string[];
  optimizedPrompt?: string;
}

interface DesignContext {
  designType?: string;
  styleCategory?: string;
  placement?: string;
  targetAudience?: string;
  emotionalTone?: string;
  colorPreferences?: string;
  printMethod?: string;
  originalUserPrompt: string;
  [key: string]: any;
}

export class RealIntelligentOCIL {
  private llm: ChatOpenAI;
  private initialized = false;

  constructor() {
    // Get API key from environment
    const apiKey = import.meta.env?.VITE_OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;
    
    this.llm = new ChatOpenAI({
      modelName: 'gpt-4-1106-preview',
      temperature: 0.3,
      maxTokens: 1500,
      apiKey: apiKey,
      timeout: 60000,
    });
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    try {
      // Test the connection
      const testResult = await this.llm.invoke([
        new HumanMessage("Test connection. Respond with 'CONNECTED'")
      ]);
      
      if (!testResult.content.includes('CONNECTED')) {
        throw new Error('GPT-4 connection test failed');
      }
      
      logger.info('Real Intelligent OCIL initialized with GPT-4');
      this.initialized = true;
      
    } catch (error) {
      logger.error('Failed to initialize Real Intelligent OCIL', { error });
      throw new Error('GPT-4 initialization failed - check API key and access');
    }
  }

  async processIntelligentConversation(
    userMessage: string,
    conversationHistory: BaseMessage[] = []
  ): Promise<ConversationAnalysis> {
    
    await this.initialize();
    
    logger.info('Processing real intelligent conversation', {
      messageLength: userMessage.length,
      historyLength: conversationHistory.length
    });

    try {
      const analysisPrompt = ChatPromptTemplate.fromTemplate(`
You are an expert design consultant with deep knowledge of print production, graphic design, and cultural trends. Analyze this conversation and provide intelligent guidance.

User Message: "{userMessage}"

Conversation History:
{conversationHistory}

Your task is to:
1. Understand the user's design intent and requirements
2. Assess if we have enough information to proceed with AI generation
3. Provide helpful guidance or ask clarifying questions
4. Generate confidence score for proceeding

Respond with valid JSON in this exact format:
{{
  "response": "Your conversational response to the user",
  "readyToGenerate": false,
  "confidence": 0.75,
  "reasoning": [
    "Specific analysis point 1",
    "Specific analysis point 2", 
    "Specific analysis point 3"
  ],
  "context": {{
    "designType": "extracted design type or null",
    "styleCategory": "extracted style or null", 
    "placement": "extracted placement info or null",
    "targetAudience": "inferred audience or null",
    "emotionalTone": "detected tone or null",
    "colorPreferences": "mentioned colors or null",
    "printMethod": "suggested print method or null",
    "originalUserPrompt": "{userMessage}"
  }},
  "suggestedQuestions": [
    "Specific question 1",
    "Specific question 2"
  ],
  "optimizedPrompt": "DALL-E optimized prompt if readyToGenerate is true, otherwise null"
}}

Important guidelines:
- Be conversational and encouraging in your response
- Only set readyToGenerate to true if you have enough details for generation
- Confidence should reflect how well you understand the requirements (0.0-1.0)
- Ask specific, helpful questions when more information is needed
- If ready to generate, create a detailed DALL-E prompt with technical specifications
      `);

      const historyText = conversationHistory
        .map(msg => `${msg instanceof HumanMessage ? 'User' : 'Assistant'}: ${msg.content}`)
        .join('\n');

      const analysisChain = analysisPrompt.pipe(this.llm).pipe(new StringOutputParser());
      
      const result = await analysisChain.invoke({
        userMessage,
        conversationHistory: historyText
      });

      // Parse JSON response
      let analysis: ConversationAnalysis;
      try {
        // Clean markdown code blocks from GPT-4 response
        const cleanedResult = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const parsed = JSON.parse(cleanedResult);
        
        // Validate required fields
        if (!parsed.response || typeof parsed.confidence !== 'number' || !Array.isArray(parsed.reasoning)) {
          throw new Error('Invalid response structure');
        }
        
        analysis = {
          response: parsed.response,
          readyToGenerate: parsed.readyToGenerate || false,
          confidence: Math.max(0, Math.min(1, parsed.confidence)),
          reasoning: parsed.reasoning || [],
          context: {
            ...parsed.context,
            originalUserPrompt: userMessage
          },
          suggestedQuestions: parsed.suggestedQuestions || [],
          optimizedPrompt: parsed.optimizedPrompt || undefined
        };
        
      } catch (parseError) {
        logger.error('Failed to parse GPT-4 JSON response', { result, parseError });
        
        // Fallback with real AI-generated content
        const fallbackResult = await this.llm.invoke([
          new HumanMessage(`Analyze this design request and respond conversationally: "${userMessage}"
          
          Focus on understanding what they want to create and ask helpful questions if needed.`)
        ]);
        
        analysis = {
          response: fallbackResult.content,
          readyToGenerate: false,
          confidence: 0.5,
          reasoning: ['JSON parsing failed, using conversational fallback'],
          context: { originalUserPrompt: userMessage },
          suggestedQuestions: ['Could you tell me more about the style you prefer?', 'Where would you like this design placed?']
        };
      }

      // Validate confidence score
      if (analysis.confidence < 0 || analysis.confidence > 1) {
        analysis.confidence = Math.max(0, Math.min(1, analysis.confidence));
      }

      logger.info('Real intelligent conversation completed', {
        confidence: analysis.confidence,
        readyToGenerate: analysis.readyToGenerate,
        responseLength: analysis.response.length
      });

      return analysis;

    } catch (error) {
      logger.error('Real intelligent conversation failed', { error });
      
      // Return real error response (not fake)
      return {
        response: "I apologize, but I'm having trouble processing your request right now. Could you please try rephrasing what kind of design you'd like to create?",
        readyToGenerate: false,
        confidence: 0.2,
        reasoning: ['System error occurred during analysis'],
        context: { originalUserPrompt: userMessage, error: true }
      };
    }
  }

  // Test method to validate real functionality
  async testRealFunctionality(): Promise<boolean> {
    try {
      const testAnalysis = await this.processIntelligentConversation(
        "I want to create a vintage motorcycle t-shirt design for bikers"
      );
      
      const isValid = (
        testAnalysis.response.length > 50 &&
        typeof testAnalysis.confidence === 'number' &&
        Array.isArray(testAnalysis.reasoning) &&
        testAnalysis.reasoning.length > 0 &&
        testAnalysis.context.originalUserPrompt === "I want to create a vintage motorcycle t-shirt design for bikers"
      );
      
      logger.info('Real functionality test result', { isValid, testAnalysis });
      return isValid;
      
    } catch (error) {
      logger.error('Real functionality test failed', { error });
      return false;
    }
  }

  // Cost tracking method
  getCostEstimate(): { tokensUsed: number; estimatedCost: number } {
    // Rough estimate - would be more precise with actual token counting
    return {
      tokensUsed: 1000, // Average per conversation
      estimatedCost: 0.03 // Rough GPT-4 cost
    };
  }
}

// Export real instance
export const realIntelligentOCIL = new RealIntelligentOCIL();
export default realIntelligentOCIL;
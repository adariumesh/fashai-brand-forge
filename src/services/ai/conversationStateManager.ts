/**
 * Real-Time Conversation State Management with LangGraph
 * Sophisticated conversation flow with AI-powered state transitions
 */

import { StateGraph, END, START } from '@langchain/langgraph';
import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage, AIMessage, BaseMessage } from '@langchain/core/messages';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { RunnableSequence } from '@langchain/core/runnables';
import { designKnowledgeBase } from './designKnowledgeBase';
import { dynamicPromptGenerator } from './dynamicPromptGenerator';
import { logger } from '@/utils/logger';

// Enhanced conversation state with AI reasoning
interface ConversationState {
  messages: BaseMessage[];
  extractedContext: DesignContext;
  conversationStage: 'discovery' | 'specification' | 'validation' | 'optimization' | 'ready';
  confidenceScore: number;
  contextCompleteness: number;
  userIntent: 'create_new' | 'modify_existing' | 'explore_options' | 'get_advice' | 'clarify_requirements';
  emotionalState: 'excited' | 'frustrated' | 'confident' | 'uncertain' | 'impatient';
  informationGaps: string[];
  priorityGaps: string[];
  collectedContext: Partial<DesignContext>;
  reasoningTrace: ConversationReasoning[];
  suggestedQuestions: IntelligentQuestion[];
  conversationMetadata: ConversationMetadata;
  nextAction: 'ask_question' | 'gather_context' | 'validate_understanding' | 'generate_prompt' | 'refine_requirements';
}

interface DesignContext {
  // Core design elements (expanded from previous)
  designType: 'logo' | 'illustration' | 'pattern' | 'typography' | 'mixed' | 'abstract' | 'photographic';
  designSubtype: string; // AI-extracted specific subtype
  styleCategory: 'minimalist' | 'maximalist' | 'vintage' | 'modern' | 'artistic' | 'corporate' | 'streetwear' | 'luxury';
  visualStyle: string; // Natural language description
  aestheticKeywords: string[]; // AI-extracted style descriptors
  
  // Production specifications
  placement: 'front_chest' | 'back_full' | 'sleeve' | 'pocket' | 'hem' | 'all_over' | 'wrap_around';
  printMethod: 'screen_print' | 'dtg' | 'sublimation' | 'embroidery' | 'vinyl' | 'foil' | 'mixed';
  colorComplexity: 'single' | 'two_color' | 'multi_color' | 'full_color' | 'gradient' | 'metallic';
  sizeCategory: 'small' | 'medium' | 'large' | 'oversized' | 'custom';
  garmentType: 'tshirt' | 'hoodie' | 'tank' | 'longsleeve' | 'polo' | 'jacket' | 'hat' | 'bag';
  
  // Semantic understanding
  emotionalTone: string; // AI-detected emotional intent
  brandPersonality: string; // AI-inferred brand characteristics
  targetAudience: string; // Detailed audience profile
  culturalContext: string; // Cultural and demographic insights
  usageContext: string; // When/where will this be worn/used
  
  // Quality and business requirements
  detailLevel: 'simple' | 'moderate' | 'detailed' | 'highly_intricate';
  originalityLevel: 'template_based' | 'semi_original' | 'highly_original' | 'completely_unique';
  professionalLevel: 'casual' | 'business' | 'premium' | 'luxury' | 'mass_market';
  budgetTier: 'economy' | 'standard' | 'premium' | 'luxury';
  timelineUrgency: 'flexible' | 'standard' | 'urgent' | 'rush';
  
  // Creative direction
  inspirationSources: string[]; // What inspired this design
  moodKeywords: string[]; // Emotional descriptors
  avoidanceList: string[]; // What NOT to include
  mustHaveElements: string[]; // Required elements
  
  // Technical preferences
  preferredColors: string[];
  colorRestrictions: string[];
  textElements: string[];
  symbolElements: string[];
  
  // User input context
  originalUserPrompt: string;
  refinedUserPrompt: string;
  conversationHistory: string[];
}

interface ConversationReasoning {
  step: string;
  reasoning: string;
  confidence: number;
  timestamp: Date;
  dataUsed: string[];
}

interface IntelligentQuestion {
  question: string;
  purpose: 'clarify_intent' | 'gather_context' | 'validate_understanding' | 'explore_options';
  priority: 'critical' | 'important' | 'helpful' | 'optional';
  expectedResponseType: 'choice' | 'description' | 'preference' | 'confirmation';
  contextArea: string; // Which part of DesignContext this targets
  reasoning: string; // Why this question is being asked
}

interface ConversationMetadata {
  sessionId: string;
  userId?: string;
  startTime: Date;
  lastActivity: Date;
  messageCount: number;
  topicChanges: number;
  frustrationIndicators: number;
  clarificationRequests: number;
  totalProcessingTime: number;
}

export class ConversationStateManager {
  private llm: ChatOpenAI;
  private conversationGraph: StateGraph<ConversationState>;
  private contextAnalyzer: RunnableSequence;
  private questionGenerator: RunnableSequence;
  private intentClassifier: RunnableSequence;
  private emotionDetector: RunnableSequence;
  
  constructor() {
    // Get API key from environment - handle both Vite and Node environments
    const apiKey = import.meta.env?.VITE_OPENAI_API_KEY || 
                   process.env.VITE_OPENAI_API_KEY || 
                   process.env.OPENAI_API_KEY;
    
    if (!apiKey) {
      console.warn('OpenAI API key not found - conversation state manager will work with limited functionality');
    }
    
    this.llm = new ChatOpenAI({
      modelName: 'gpt-4-1106-preview',
      temperature: 0.4, // Balanced for conversation analysis
      maxTokens: 1500,
      apiKey: apiKey,
    });
    
    this.initializeAnalysisChains();
    this.initializeConversationGraph();
  }

  private initializeAnalysisChains() {
    // Context analysis chain
    const contextTemplate = ChatPromptTemplate.fromTemplate(`
You are an expert design consultant analyzing user conversations to extract design requirements.

CONVERSATION HISTORY:
{conversationHistory}

LATEST USER MESSAGE:
"{latestMessage}"

CURRENT CONTEXT:
{currentContext}

TASK: Extract and update design context information from the conversation.

Analyze for:
1. Design type and style preferences
2. Production requirements and constraints
3. Emotional tone and brand personality
4. Target audience and usage context
5. Technical specifications and preferences
6. Budget and timeline implications
7. Cultural and aesthetic context

Pay special attention to:
- Subtle preferences and unstated assumptions
- Emotional language and sentiment
- Industry or domain-specific context
- Quality expectations and professional level
- Creative inspirations and references

Return a JSON object with extracted context updates and confidence scores.

RESPONSE FORMAT:
{{
  "extractedContext": {{...}},
  "confidence": 0.0-1.0,
  "reasoning": "explanation of extraction logic",
  "keyInsights": ["insight1", "insight2", ...],
  "uncertainties": ["area1", "area2", ...]
}}
    `);

    this.contextAnalyzer = RunnableSequence.from([
      contextTemplate,
      this.llm,
      new StringOutputParser(),
    ]);

    // Intelligent question generator
    const questionTemplate = ChatPromptTemplate.fromTemplate(`
Generate the most valuable next question to ask the user based on conversation context.

CONVERSATION STATE:
{conversationState}

INFORMATION GAPS:
{informationGaps}

DESIGN KNOWLEDGE:
{relevantKnowledge}

REQUIREMENTS:
1. Ask only ONE question at a time
2. Make it natural and conversational
3. Prioritize critical missing information
4. Consider user's emotional state and expertise level
5. Build on previous conversation naturally
6. Avoid overwhelming the user with options

Generate a question that will most efficiently advance the conversation toward a complete design brief.

RESPONSE FORMAT:
{{
  "question": "the question to ask",
  "purpose": "clarify_intent|gather_context|validate_understanding|explore_options",
  "priority": "critical|important|helpful|optional",
  "reasoning": "why this question is most valuable now",
  "expectedResponseType": "choice|description|preference|confirmation",
  "contextArea": "which design context area this targets"
}}
    `);

    this.questionGenerator = RunnableSequence.from([
      questionTemplate,
      this.llm,
      new StringOutputParser(),
    ]);

    // Intent classification chain
    const intentTemplate = ChatPromptTemplate.fromTemplate(`
Classify the user's intent from their latest message in the context of the conversation.

CONVERSATION CONTEXT: {conversationContext}
LATEST MESSAGE: "{latestMessage}"

Classify the intent as one of:
- create_new: User wants to create a new design from scratch
- modify_existing: User wants to modify or iterate on something
- explore_options: User is exploring possibilities and needs guidance
- get_advice: User seeks expert advice or recommendations
- clarify_requirements: User is providing clarification or more details

Also detect:
- Confidence level (confident, uncertain, confused)
- Emotional state (excited, frustrated, impatient, satisfied)
- Expertise level (novice, intermediate, expert)
- Decision readiness (exploring, narrowing, decided)

RESPONSE FORMAT:
{{
  "intent": "classified_intent",
  "confidence": 0.0-1.0,
  "emotionalState": "detected_emotion",
  "expertiseLevel": "detected_level",
  "decisionReadiness": "detected_readiness",
  "reasoning": "explanation of classification"
}}
    `);

    this.intentClassifier = RunnableSequence.from([
      intentTemplate,
      this.llm,
      new StringOutputParser(),
    ]);
  }

  private initializeConversationGraph() {
    // Create state graph with sophisticated conversation flow
    this.conversationGraph = new StateGraph<ConversationState>({
      channels: {
        messages: [],
        extractedContext: {} as DesignContext,
        conversationStage: 'discovery',
        confidenceScore: 0,
        contextCompleteness: 0,
        userIntent: 'create_new',
        emotionalState: 'uncertain',
        informationGaps: [],
        priorityGaps: [],
        collectedContext: {},
        reasoningTrace: [],
        suggestedQuestions: [],
        conversationMetadata: {} as ConversationMetadata,
        nextAction: 'ask_question',
      }
    });

    // Add conversation nodes
    this.conversationGraph.addNode("analyze_message", this.analyzeMessageNode.bind(this));
    this.conversationGraph.addNode("extract_context", this.extractContextNode.bind(this));
    this.conversationGraph.addNode("assess_completeness", this.assessCompletenessNode.bind(this));
    this.conversationGraph.addNode("generate_questions", this.generateQuestionsNode.bind(this));
    this.conversationGraph.addNode("validate_understanding", this.validateUnderstandingNode.bind(this));
    this.conversationGraph.addNode("prepare_generation", this.prepareGenerationNode.bind(this));
    this.conversationGraph.addNode("handle_frustration", this.handleFrustrationNode.bind(this));

    // Define conversation flow with conditional routing
    this.conversationGraph.addEdge(START, "analyze_message");
    this.conversationGraph.addEdge("analyze_message", "extract_context");
    this.conversationGraph.addEdge("extract_context", "assess_completeness");
    
    this.conversationGraph.addConditionalEdges(
      "assess_completeness",
      this.routeConversationFlow.bind(this),
      {
        generate_questions: "generate_questions",
        validate_understanding: "validate_understanding", 
        prepare_generation: "prepare_generation",
        handle_frustration: "handle_frustration",
      }
    );

    this.conversationGraph.addEdge("generate_questions", END);
    this.conversationGraph.addEdge("validate_understanding", END);
    this.conversationGraph.addEdge("prepare_generation", END);
    this.conversationGraph.addEdge("handle_frustration", "generate_questions");
  }

  // LangGraph node implementations
  private async analyzeMessageNode(state: ConversationState): Promise<Partial<ConversationState>> {
    const latestMessage = state.messages[state.messages.length - 1];
    
    logger.info('Analyzing conversation message', {
      messageLength: latestMessage.content.length,
      stage: state.conversationStage,
      messageCount: state.messages.length,
    });

    // Classify user intent and emotional state
    const intentResult = await this.intentClassifier.invoke({
      conversationContext: JSON.stringify({
        stage: state.conversationStage,
        previousIntent: state.userIntent,
        messageCount: state.messages.length,
      }),
      latestMessage: latestMessage.content,
    });

    const intent = JSON.parse(intentResult);

    // Update conversation metadata
    const updatedMetadata = {
      ...state.conversationMetadata,
      lastActivity: new Date(),
      messageCount: state.messages.length,
    };

    // Detect frustration indicators
    if (intent.emotionalState === 'frustrated') {
      updatedMetadata.frustrationIndicators = (updatedMetadata.frustrationIndicators || 0) + 1;
    }

    return {
      userIntent: intent.intent,
      emotionalState: intent.emotionalState,
      conversationMetadata: updatedMetadata,
      reasoningTrace: [
        ...state.reasoningTrace,
        {
          step: 'analyze_message',
          reasoning: intent.reasoning,
          confidence: intent.confidence,
          timestamp: new Date(),
          dataUsed: ['user_message', 'conversation_history'],
        }
      ],
    };
  }

  private async extractContextNode(state: ConversationState): Promise<Partial<ConversationState>> {
    const latestMessage = state.messages[state.messages.length - 1];
    
    // Extract context using AI analysis
    const contextResult = await this.contextAnalyzer.invoke({
      conversationHistory: state.messages.slice(0, -1).map(m => `${m.constructor.name}: ${m.content}`).join('\n'),
      latestMessage: latestMessage.content,
      currentContext: JSON.stringify(state.extractedContext, null, 2),
    });

    const extracted = JSON.parse(contextResult);

    // Merge extracted context with existing context
    const updatedContext = {
      ...state.extractedContext,
      ...extracted.extractedContext,
      conversationHistory: [
        ...(state.extractedContext.conversationHistory || []),
        latestMessage.content,
      ],
    };

    return {
      extractedContext: updatedContext,
      reasoningTrace: [
        ...state.reasoningTrace,
        {
          step: 'extract_context',
          reasoning: extracted.reasoning,
          confidence: extracted.confidence,
          timestamp: new Date(),
          dataUsed: extracted.keyInsights,
        }
      ],
    };
  }

  private async assessCompletenessNode(state: ConversationState): Promise<Partial<ConversationState>> {
    // Assess context completeness using AI
    const completenessScore = await this.calculateContextCompleteness(state.extractedContext);
    const informationGaps = await this.identifyInformationGaps(state.extractedContext);
    const priorityGaps = this.prioritizeGaps(informationGaps, state.userIntent);

    // Determine conversation stage based on completeness
    let newStage = state.conversationStage;
    if (completenessScore < 0.4) {
      newStage = 'discovery';
    } else if (completenessScore < 0.7) {
      newStage = 'specification';
    } else if (completenessScore < 0.85) {
      newStage = 'validation';
    } else {
      newStage = 'ready';
    }

    return {
      contextCompleteness: completenessScore,
      conversationStage: newStage,
      informationGaps,
      priorityGaps,
      confidenceScore: Math.min(completenessScore + 0.1, 1.0),
    };
  }

  private async generateQuestionsNode(state: ConversationState): Promise<Partial<ConversationState>> {
    // Retrieve relevant knowledge for context
    const relevantKnowledge = await designKnowledgeBase.semanticSearch(
      state.extractedContext.originalUserPrompt || 'design requirements',
      { maxResults: 3, minSimilarity: 0.6 }
    );

    // Generate intelligent question
    const questionResult = await this.questionGenerator.invoke({
      conversationState: JSON.stringify({
        stage: state.conversationStage,
        completeness: state.contextCompleteness,
        userIntent: state.userIntent,
        emotionalState: state.emotionalState,
      }),
      informationGaps: JSON.stringify(state.priorityGaps),
      relevantKnowledge: relevantKnowledge.map(k => k.content).join('\n'),
    });

    const question = JSON.parse(questionResult);

    return {
      suggestedQuestions: [{
        question: question.question,
        purpose: question.purpose,
        priority: question.priority,
        expectedResponseType: question.expectedResponseType,
        contextArea: question.contextArea,
        reasoning: question.reasoning,
      }],
      nextAction: 'ask_question',
      reasoningTrace: [
        ...state.reasoningTrace,
        {
          step: 'generate_questions',
          reasoning: question.reasoning,
          confidence: 0.8,
          timestamp: new Date(),
          dataUsed: ['information_gaps', 'conversation_state', 'design_knowledge'],
        }
      ],
    };
  }

  private async validateUnderstandingNode(state: ConversationState): Promise<Partial<ConversationState>> {
    // Generate validation summary of current understanding
    const validationPrompt = ChatPromptTemplate.fromTemplate(`
Summarize your understanding of the user's design requirements based on the conversation.

EXTRACTED CONTEXT: {context}
CONFIDENCE LEVEL: {confidence}

Create a clear summary that:
1. Confirms key design elements
2. Highlights any assumptions made
3. Identifies remaining uncertainties
4. Asks for final confirmation

Be conversational and show expertise while remaining humble about uncertainties.
    `);

    const validationChain = RunnableSequence.from([
      validationPrompt,
      this.llm,
      new StringOutputParser(),
    ]);

    const validationMessage = await validationChain.invoke({
      context: JSON.stringify(state.extractedContext, null, 2),
      confidence: state.confidenceScore,
    });

    return {
      suggestedQuestions: [{
        question: validationMessage,
        purpose: 'validate_understanding',
        priority: 'important',
        expectedResponseType: 'confirmation',
        contextArea: 'overall_requirements',
        reasoning: 'Confirming complete understanding before proceeding to generation',
      }],
      nextAction: 'validate_understanding',
    };
  }

  private async prepareGenerationNode(state: ConversationState): Promise<Partial<ConversationState>> {
    // Generate optimized prompt using the dynamic prompt generator
    const optimizedPrompt = await dynamicPromptGenerator.generateOptimizedPrompt(state.extractedContext);

    return {
      nextAction: 'generate_prompt',
      conversationStage: 'ready',
      confidenceScore: Math.max(state.confidenceScore, optimizedPrompt.confidenceScore),
      extractedContext: {
        ...state.extractedContext,
        optimizedPrompt: optimizedPrompt.mainPrompt,
        generationMetadata: {
          confidence: optimizedPrompt.confidenceScore,
          reasoning: optimizedPrompt.reasoning,
          alternatives: optimizedPrompt.alternativePrompts,
        },
      },
    };
  }

  private async handleFrustrationNode(state: ConversationState): Promise<Partial<ConversationState>> {
    // Handle user frustration with empathetic response
    const frustrationResponse = await this.generateEmpathicResponse(state);

    return {
      suggestedQuestions: [{
        question: frustrationResponse,
        purpose: 'clarify_intent',
        priority: 'critical',
        expectedResponseType: 'description',
        contextArea: 'user_satisfaction',
        reasoning: 'Addressing user frustration to improve conversation flow',
      }],
      nextAction: 'ask_question',
      emotionalState: 'uncertain', // Reset emotional state
    };
  }

  // Routing logic for conversation flow
  private routeConversationFlow(state: ConversationState): string {
    // Handle frustration first
    if (state.emotionalState === 'frustrated' || 
        (state.conversationMetadata.frustrationIndicators || 0) > 2) {
      return 'handle_frustration';
    }

    // Route based on context completeness and conversation stage
    if (state.contextCompleteness >= 0.85) {
      return 'prepare_generation';
    }

    if (state.contextCompleteness >= 0.7 && state.conversationStage === 'specification') {
      return 'validate_understanding';
    }

    return 'generate_questions';
  }

  // Main conversation processing method
  async processConversation(
    userMessage: string,
    conversationHistory: BaseMessage[] = [],
    sessionId: string,
    userId?: string
  ): Promise<{
    response: string;
    context: DesignContext;
    stage: ConversationState['conversationStage'];
    readyToGenerate: boolean;
    confidence: number;
    reasoning: ConversationReasoning[];
    suggestedActions: string[];
    metadata: ConversationMetadata;
  }> {
    try {
      logger.info('Processing intelligent conversation', {
        messageLength: userMessage.length,
        historyLength: conversationHistory.length,
        sessionId,
        userId,
      });

      // Initialize conversation state
      const initialState: ConversationState = {
        messages: [...conversationHistory, new HumanMessage(userMessage)],
        extractedContext: {} as DesignContext,
        conversationStage: 'discovery',
        confidenceScore: 0,
        contextCompleteness: 0,
        userIntent: 'create_new',
        emotionalState: 'uncertain',
        informationGaps: [],
        priorityGaps: [],
        collectedContext: {},
        reasoningTrace: [],
        suggestedQuestions: [],
        conversationMetadata: {
          sessionId,
          userId,
          startTime: new Date(),
          lastActivity: new Date(),
          messageCount: conversationHistory.length + 1,
          topicChanges: 0,
          frustrationIndicators: 0,
          clarificationRequests: 0,
          totalProcessingTime: 0,
        },
        nextAction: 'ask_question',
      };

      // Process through conversation graph
      const startTime = Date.now();
      const compiledGraph = this.conversationGraph.compile();
      const finalState = await compiledGraph.invoke(initialState);
      const processingTime = Date.now() - startTime;

      // Generate contextual response
      const response = this.generateResponse(finalState);

      return {
        response,
        context: finalState.extractedContext,
        stage: finalState.conversationStage,
        readyToGenerate: finalState.nextAction === 'generate_prompt',
        confidence: finalState.confidenceScore,
        reasoning: finalState.reasoningTrace,
        suggestedActions: this.generateSuggestedActions(finalState),
        metadata: {
          ...finalState.conversationMetadata,
          totalProcessingTime: processingTime,
        },
      };

    } catch (error) {
      logger.error('Conversation processing failed', {
        error: error instanceof Error ? error.message : String(error),
        sessionId,
        userId,
      });

      throw new Error(`Conversation processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Helper methods
  private async calculateContextCompleteness(context: DesignContext): Promise<number> {
    const requiredFields = [
      'designType', 'styleCategory', 'placement', 'printMethod', 
      'targetAudience', 'emotionalTone', 'detailLevel'
    ];
    
    const filledFields = requiredFields.filter(field => 
      context[field as keyof DesignContext] && 
      String(context[field as keyof DesignContext]).trim().length > 0
    );
    
    let baseScore = filledFields.length / requiredFields.length;
    
    // Bonus for rich context
    if (context.visualStyle?.length > 10) baseScore += 0.05;
    if (context.inspirationSources?.length > 0) baseScore += 0.05;
    if (context.moodKeywords?.length > 2) baseScore += 0.05;
    
    return Math.min(baseScore, 1.0);
  }

  private async identifyInformationGaps(context: DesignContext): Promise<string[]> {
    const gaps: string[] = [];
    
    if (!context.designType) gaps.push('design_type');
    if (!context.styleCategory) gaps.push('style_category');
    if (!context.placement) gaps.push('placement');
    if (!context.printMethod) gaps.push('print_method');
    if (!context.targetAudience) gaps.push('target_audience');
    if (!context.emotionalTone) gaps.push('emotional_tone');
    if (!context.detailLevel) gaps.push('detail_level');
    if (!context.colorComplexity) gaps.push('color_complexity');
    
    return gaps;
  }

  private prioritizeGaps(gaps: string[], userIntent: ConversationState['userIntent']): string[] {
    const priorityOrder = {
      'design_type': 10,
      'style_category': 9,
      'placement': 8,
      'target_audience': 7,
      'print_method': 6,
      'emotional_tone': 5,
      'detail_level': 4,
      'color_complexity': 3,
    };

    return gaps.sort((a, b) => 
      (priorityOrder[a as keyof typeof priorityOrder] || 0) - 
      (priorityOrder[b as keyof typeof priorityOrder] || 0)
    ).reverse();
  }

  private generateResponse(state: ConversationState): string {
    if (state.suggestedQuestions.length > 0) {
      return state.suggestedQuestions[0].question;
    }

    return "I understand your design requirements better now. Let me help you create something amazing!";
  }

  private generateSuggestedActions(state: ConversationState): string[] {
    const actions: string[] = [];
    
    if (state.nextAction === 'generate_prompt') {
      actions.push('Generate AI design');
    } else {
      actions.push('Continue conversation');
    }
    
    if (state.contextCompleteness > 0.5) {
      actions.push('Review requirements');
    }
    
    if (state.informationGaps.length > 0) {
      actions.push('Fill information gaps');
    }
    
    return actions;
  }

  private async generateEmpathicResponse(state: ConversationState): Promise<string> {
    // Generate empathetic response for frustrated users
    return `I understand this might be frustrating. Let me try a different approach. Could you describe your design idea in just a few words - what's the main thing you want people to see and feel when they look at it?`;
  }
}

// Export singleton instance
export const conversationStateManager = new ConversationStateManager();
export default conversationStateManager;
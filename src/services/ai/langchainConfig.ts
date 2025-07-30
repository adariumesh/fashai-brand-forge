/**
 * LangChain Configuration for Intelligent OCIL
 * Dependencies and setup for real AI intelligence
 */

// Required npm packages for true AI intelligence:
// npm install @langchain/openai @langchain/core langchain @langchain/langgraph

export const LANGCHAIN_CONFIG = {
  // OpenAI Models
  CONVERSATION_MODEL: 'gpt-4-1106-preview',
  ANALYSIS_MODEL: 'gpt-4-1106-preview', 
  EMBEDDING_MODEL: 'text-embedding-3-large',
  
  // LangGraph Configuration
  GRAPH_CONFIG: {
    maxConcurrency: 3,
    recursionLimit: 10,
    streamMode: 'values' as const,
  },
  
  // Agent Configuration
  AGENT_CONFIG: {
    maxIterations: 3,
    earlyStoppingMethod: 'generate' as const,
    verbose: true,
    returnIntermediateSteps: true,
  },
  
  // Vector Store Configuration
  VECTOR_CONFIG: {
    chunkSize: 1000,
    chunkOverlap: 200,
    similarityThreshold: 0.7,
    maxResults: 5,
  },
  
  // Memory Configuration
  MEMORY_CONFIG: {
    maxTokens: 8000,
    returnMessages: true,
    memoryKey: 'chat_history',
  },
} as const;

// Environment variables needed
export const REQUIRED_ENV_VARS = [
  'OPENAI_API_KEY',
  'LANGCHAIN_API_KEY', // Optional: for LangSmith tracing
  'LANGCHAIN_PROJECT', // Optional: for LangSmith project
] as const;

// LangChain tool configurations
export const TOOL_CONFIGS = {
  DESIGN_ANALYZER: {
    name: 'design_analyzer',
    description: 'Analyzes design concepts for feasibility and production constraints',
    temperature: 0.3,
    maxTokens: 1500,
  },
  
  CONVERSATION_ANALYZER: {
    name: 'conversation_analyzer', 
    description: 'Extracts design intent and context from user conversations',
    temperature: 0.4,
    maxTokens: 1000,
  },
  
  PROMPT_OPTIMIZER: {
    name: 'prompt_optimizer',
    description: 'Optimizes prompts for AI image generation based on design context',
    temperature: 0.2,
    maxTokens: 2000,
  },
  
  KNOWLEDGE_RETRIEVER: {
    name: 'knowledge_retriever',
    description: 'Retrieves relevant design and production knowledge from vector store',
    temperature: 0.1,
    maxTokens: 800,
  },
} as const;

// Prompt templates for different agents
export const AGENT_PROMPTS = {
  CONVERSATION_ANALYST: `
You are an expert design conversation analyst with deep understanding of:
- Visual design principles and terminology
- Print production workflows and constraints  
- User psychology and communication patterns
- Cultural and aesthetic contexts

Your role is to:
1. Extract nuanced design intent from natural language
2. Identify emotional and aesthetic preferences
3. Understand unstated requirements and assumptions
4. Recognize cultural, demographic, and contextual clues
5. Assess conversation completeness and next steps

Always consider:
- What the user really wants vs what they're asking for
- Production feasibility and cost implications
- Cultural sensitivity and appropriateness
- Commercial viability and target audience fit

Respond with structured analysis including confidence scores and reasoning.
`,

  DESIGN_ANALYST: `
You are a senior design consultant with 15+ years experience in:
- Print production (screen printing, DTG, sublimation, embroidery)
- Brand identity and visual communication
- Fashion and apparel design trends
- Commercial design viability
- Technical production constraints

Your role is to:
1. Evaluate design concepts for production feasibility
2. Identify potential technical challenges and solutions
3. Suggest optimizations for quality and cost
4. Recommend alternative approaches when needed
5. Ensure designs meet commercial standards

Consider these factors:
- Print method capabilities and limitations
- Color requirements and separations
- Sizing and placement constraints  
- Material compatibility
- Cost-effectiveness at different quantities
- Market appeal and trends

Provide detailed technical analysis with actionable recommendations.
`,

  PROMPT_OPTIMIZER: `
You are a specialist in AI image generation and prompt engineering with expertise in:
- DALL-E 3, Midjourney, and Stable Diffusion capabilities
- Print-ready design requirements
- Visual composition and aesthetics
- Technical production specifications

Your role is to:
1. Create detailed, technically precise prompts
2. Include all necessary production specifications
3. Optimize for print-ready outputs
4. Ensure proper composition and color management
5. Account for AI model strengths and limitations

Include in optimized prompts:
- Exact style and aesthetic direction
- Technical specifications (DPI, dimensions, print method)
- Color requirements and limitations
- Composition guidelines
- Quality and detail specifications
- Negative prompts to avoid common issues

Generate prompts that maximize first-attempt success rate.
`,
} as const;

// Vector store knowledge categories
export const KNOWLEDGE_CATEGORIES = {
  PRINT_METHODS: 'print_production',
  DESIGN_STYLES: 'visual_styles', 
  PLACEMENT_SPECS: 'garment_placement',
  COLOR_THEORY: 'color_management',
  TYPOGRAPHY: 'text_design',
  BRAND_GUIDELINES: 'brand_identity',
  TARGET_AUDIENCES: 'demographic_insights',
  CULTURAL_CONTEXT: 'cultural_awareness',
  TREND_ANALYSIS: 'design_trends',
  TECHNICAL_SPECS: 'production_requirements',
} as const;

// Performance monitoring
export const MONITORING_CONFIG = {
  trackLatency: true,
  trackTokenUsage: true,
  trackAccuracy: true,
  trackUserSatisfaction: true,
  
  metrics: {
    conversationLength: 'average_turns_to_completion',
    contextAccuracy: 'extracted_context_accuracy',
    generationSuccess: 'first_attempt_success_rate',
    userSatisfaction: 'user_rating_score',
  },
} as const;
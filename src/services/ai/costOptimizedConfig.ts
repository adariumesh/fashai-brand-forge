/**
 * Cost-Optimized AI Model Configuration
 * Using cheaper models strategically while maintaining quality
 */

import { ChatOpenAI, OpenAIEmbeddings } from '@langchain/openai';

// Model cost tiers (per 1K tokens)
export const MODEL_COSTS = {
  // GPT Models (Input/Output cost per 1K tokens)
  'gpt-4-1106-preview': { input: 0.01, output: 0.03 }, // Most expensive
  'gpt-4': { input: 0.03, output: 0.06 },              // Even more expensive  
  'gpt-3.5-turbo': { input: 0.0015, output: 0.002 },  // 15x cheaper!
  'gpt-3.5-turbo-1106': { input: 0.001, output: 0.002 }, // 20x cheaper!
  
  // Embedding Models (per 1K tokens)
  'text-embedding-3-large': 0.00013,   // Most expensive, 3072 dimensions
  'text-embedding-3-small': 0.00002,   // 6.5x cheaper, 1536 dimensions
  'text-embedding-ada-002': 0.0001,    // Legacy but cheaper
} as const;

// Intelligence level requirements for different tasks
type IntelligenceLevel = 'high' | 'medium' | 'low';

interface ModelSelection {
  conversationAnalysis: IntelligenceLevel;
  contextExtraction: IntelligenceLevel;
  questionGeneration: IntelligenceLevel;
  promptOptimization: IntelligenceLevel;
  agentCollaboration: IntelligenceLevel;
  vectorEmbeddings: IntelligenceLevel;
}

// Cost-optimized model mapping
export const COST_OPTIMIZED_MODELS = {
  high: {
    model: 'gpt-4-1106-preview',
    temperature: 0.4,
    maxTokens: 1500,
    rationale: 'Complex reasoning required'
  },
  medium: {
    model: 'gpt-3.5-turbo-1106', 
    temperature: 0.3,
    maxTokens: 1000,
    rationale: 'Standard analysis sufficient'
  },
  low: {
    model: 'gpt-3.5-turbo',
    temperature: 0.2,
    maxTokens: 800,
    rationale: 'Simple processing only'
  }
} as const;

export const EMBEDDING_OPTIONS = {
  high: {
    model: 'text-embedding-3-large',
    dimensions: 3072,
    rationale: 'Maximum semantic understanding'
  },
  medium: {
    model: 'text-embedding-3-small', 
    dimensions: 1536,
    rationale: 'Good semantic understanding, 6x cheaper'
  },
  low: {
    model: 'text-embedding-ada-002',
    dimensions: 1536,
    rationale: 'Basic semantic understanding, legacy model'
  }
} as const;

// Strategic model selection for different use cases
export const MODEL_STRATEGIES = {
  
  // PREMIUM STRATEGY: Quality over cost
  premium: {
    conversationAnalysis: 'high' as IntelligenceLevel,
    contextExtraction: 'high' as IntelligenceLevel,
    questionGeneration: 'medium' as IntelligenceLevel,
    promptOptimization: 'high' as IntelligenceLevel,
    agentCollaboration: 'high' as IntelligenceLevel,
    vectorEmbeddings: 'high' as IntelligenceLevel,
    estimatedCostPerConversation: 0.15,
  },
  
  // BALANCED STRATEGY: Good quality, reasonable cost
  balanced: {
    conversationAnalysis: 'medium' as IntelligenceLevel,
    contextExtraction: 'medium' as IntelligenceLevel, 
    questionGeneration: 'medium' as IntelligenceLevel,
    promptOptimization: 'high' as IntelligenceLevel,    // Keep high for generation quality
    agentCollaboration: 'medium' as IntelligenceLevel,
    vectorEmbeddings: 'medium' as IntelligenceLevel,
    estimatedCostPerConversation: 0.04,
  },
  
  // ECONOMY STRATEGY: Minimize cost while maintaining functionality
  economy: {
    conversationAnalysis: 'medium' as IntelligenceLevel,
    contextExtraction: 'low' as IntelligenceLevel,
    questionGeneration: 'low' as IntelligenceLevel,
    promptOptimization: 'medium' as IntelligenceLevel,  // Don't compromise final prompt
    agentCollaboration: 'low' as IntelligenceLevel,     // Simplified agents
    vectorEmbeddings: 'medium' as IntelligenceLevel,    // Keep semantic search quality
    estimatedCostPerConversation: 0.02,
  },
  
  // FREEMIUM STRATEGY: Minimal cost for free users
  freemium: {
    conversationAnalysis: 'low' as IntelligenceLevel,
    contextExtraction: 'low' as IntelligenceLevel,
    questionGeneration: 'low' as IntelligenceLevel,
    promptOptimization: 'medium' as IntelligenceLevel,  // Still need decent prompts
    agentCollaboration: 'low' as IntelligenceLevel,     // Basic single agent
    vectorEmbeddings: 'low' as IntelligenceLevel,
    estimatedCostPerConversation: 0.015,
  }
} as const;

// Factory function to create cost-optimized LLM instances
export function createOptimizedLLM(
  intelligenceLevel: IntelligenceLevel,
  customConfig?: Partial<typeof COST_OPTIMIZED_MODELS.high>
): ChatOpenAI {
  const config = COST_OPTIMIZED_MODELS[intelligenceLevel];
  
  return new ChatOpenAI({
    modelName: config.model,
    temperature: customConfig?.temperature ?? config.temperature,
    maxTokens: customConfig?.maxTokens ?? config.maxTokens,
    // Add request timeout and retry logic for cheaper models
    timeout: intelligenceLevel === 'low' ? 30000 : 60000,
    maxRetries: intelligenceLevel === 'low' ? 2 : 3,
  });
}

// Factory function for cost-optimized embeddings
export function createOptimizedEmbeddings(
  intelligenceLevel: IntelligenceLevel
): OpenAIEmbeddings {
  const config = EMBEDDING_OPTIONS[intelligenceLevel];
  
  return new OpenAIEmbeddings({
    modelName: config.model,
    dimensions: config.dimensions,
    // Batch embeddings for efficiency
    batchSize: intelligenceLevel === 'low' ? 100 : 50,
  });
}

// Usage analytics and monitoring
export class CostOptimizationMonitor {
  private static costs: Record<string, number> = {};
  private static requests: Record<string, number> = {};
  
  static trackUsage(component: string, model: string, tokens: number): void {
    const cost = this.calculateCost(model, tokens);
    
    this.costs[component] = (this.costs[component] || 0) + cost;
    this.requests[component] = (this.requests[component] || 0) + 1;
    
    // Log expensive operations
    if (cost > 0.05) {
      console.warn(`High-cost operation: ${component} using ${model} cost $${cost.toFixed(4)}`);
    }
  }
  
  static calculateCost(model: string, tokens: number): number {
    const costs = MODEL_COSTS[model as keyof typeof MODEL_COSTS];
    if (!costs) return 0;
    
    if (typeof costs === 'object') {
      // GPT models have input/output costs - estimate 70% input, 30% output
      return (tokens * 0.7 * costs.input + tokens * 0.3 * costs.output) / 1000;
    } else {
      // Embedding models have single cost
      return (tokens * costs) / 1000;
    }
  }
  
  static getAnalytics(): {
    totalCost: number;
    costByComponent: Record<string, number>;
    requestsByComponent: Record<string, number>;
    averageCostPerRequest: Record<string, number>;
  } {
    const totalCost = Object.values(this.costs).reduce((sum, cost) => sum + cost, 0);
    
    const averageCostPerRequest: Record<string, number> = {};
    Object.keys(this.costs).forEach(component => {
      averageCostPerRequest[component] = this.costs[component] / (this.requests[component] || 1);
    });
    
    return {
      totalCost,
      costByComponent: { ...this.costs },
      requestsByComponent: { ...this.requests },
      averageCostPerRequest,
    };
  }
  
  static resetAnalytics(): void {
    this.costs = {};
    this.requests = {};
  }
}

// Real-time cost optimization decisions
export function selectOptimalModel(
  task: keyof ModelSelection,
  userTier: 'free' | 'premium' | 'enterprise',
  budgetConstraint?: number
): IntelligenceLevel {
  // User tier-based defaults
  const strategies = {
    free: MODEL_STRATEGIES.freemium,
    premium: MODEL_STRATEGIES.balanced,
    enterprise: MODEL_STRATEGIES.premium,
  };
  
  let baseLevel = strategies[userTier][task];
  
  // Apply budget constraints
  if (budgetConstraint && budgetConstraint < 0.05) {
    // Force economy mode if budget is very tight
    baseLevel = baseLevel === 'high' ? 'medium' : 'low';
  }
  
  return baseLevel;
}

// Export model configurations for different components
export const COMPONENT_CONFIGS = {
  conversationStateManager: {
    strategy: 'balanced',
    primaryModel: 'medium' as IntelligenceLevel,
    fallbackModel: 'low' as IntelligenceLevel,
  },
  
  dynamicPromptGenerator: {
    strategy: 'premium', // Don't compromise on final prompt quality
    primaryModel: 'high' as IntelligenceLevel,
    fallbackModel: 'medium' as IntelligenceLevel,
  },
  
  multiAgentSystem: {
    strategy: 'balanced',
    agentModels: {
      creative_director: 'medium' as IntelligenceLevel,
      production_specialist: 'high' as IntelligenceLevel,  // Technical accuracy critical
      market_analyst: 'low' as IntelligenceLevel,
      user_experience_advocate: 'low' as IntelligenceLevel,
      ai_optimization_specialist: 'high' as IntelligenceLevel, // Technical accuracy critical
    },
    coordinatorModel: 'medium' as IntelligenceLevel,
  },
  
  knowledgeBase: {
    strategy: 'balanced',
    embeddingModel: 'medium' as IntelligenceLevel,
    searchModel: 'low' as IntelligenceLevel,
  },
} as const;
// OCIL Cost Calculator - Real-time conversation and generation cost tracking
// Updated for GPT-4o Mini: 85% cheaper than GPT-4 for conversations
export interface ConversationCosts {
  conversationCost: number;
  generationCost: number;
  totalCost: number;
  costSavings: number;
  savingsPercentage: number;
  breakdown: {
    gpt4Messages: number;
    gpt4Cost: number;
    generationMethod: string;
    generationCost: number;
  };
}

export interface CostConfig {
  gpt4InputCostPer1k: number;   // $0.00015 (GPT-4o Mini)
  gpt4OutputCostPer1k: number;  // $0.0006 (GPT-4o Mini)
  dalleE3Cost: number;          // 4¢
  stableDiffusion3Cost: number; // 2¢
}

// Current OpenAI pricing (as of 2025) - Updated for GPT-4o Mini
const DEFAULT_COST_CONFIG: CostConfig = {
  gpt4InputCostPer1k: 0.00015,  // $0.15 per 1M = $0.00015 per 1K tokens (GPT-4o Mini)
  gpt4OutputCostPer1k: 0.0006,  // $0.60 per 1M = $0.0006 per 1K tokens (GPT-4o Mini)
  dalleE3Cost: 0.04,            // 4¢ per DALL-E 3 image
  stableDiffusion3Cost: 0.02    // 2¢ per SD3 image (estimated)
};

// Token estimation for conversation messages
export function estimateTokens(text: string): number {
  // Rough estimation: 1 token ≈ 4 characters for English
  // GPT-4 tokenizer is more complex, but this gives ballpark
  return Math.ceil(text.length / 4);
}

// Calculate GPT-4 conversation costs
export function calculateConversationCost(
  messages: Array<{role: string, content: string}>,
  config: CostConfig = DEFAULT_COST_CONFIG
): number {
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  
  // System prompt tokens (estimated)
  const systemPromptTokens = 150; // Typical system prompt size
  totalInputTokens += systemPromptTokens;
  
  messages.forEach(message => {
    const tokens = estimateTokens(message.content);
    
    if (message.role === 'user') {
      totalInputTokens += tokens;
    } else if (message.role === 'assistant') {
      totalOutputTokens += tokens;
      // Each assistant response also includes conversation history as input
      totalInputTokens += Math.floor(tokens * 0.3); // Estimated context
    }
  });
  
  const inputCost = (totalInputTokens / 1000) * config.gpt4InputCostPer1k;
  const outputCost = (totalOutputTokens / 1000) * config.gpt4OutputCostPer1k;
  
  return inputCost + outputCost;
}

// Calculate generation costs with OCIL routing
export function calculateGenerationCost(
  modelUsed: 'openai-dalle3' | 'huggingface-sd3',
  config: CostConfig = DEFAULT_COST_CONFIG
): { cost: number; savings: number; savingsPercentage: number } {
  const cost = modelUsed === 'openai-dalle3' 
    ? config.dalleE3Cost 
    : config.stableDiffusion3Cost;
    
  const baselineCost = config.dalleE3Cost; // DALL-E 3 is baseline
  const savings = baselineCost - cost;
  const savingsPercentage = Math.round((savings / baselineCost) * 100);
  
  return { cost, savings, savingsPercentage };
}

// Calculate total OCIL conversation costs
export function calculateOCILCosts(
  conversationMessages: Array<{role: string, content: string}>,
  generationModel: 'openai-dalle3' | 'huggingface-sd3',
  config: CostConfig = DEFAULT_COST_CONFIG
): ConversationCosts {
  
  const conversationCost = calculateConversationCost(conversationMessages, config);
  const generationResult = calculateGenerationCost(generationModel, config);
  
  const totalCost = conversationCost + generationResult.cost;
  
  return {
    conversationCost,
    generationCost: generationResult.cost,
    totalCost,
    costSavings: generationResult.savings,
    savingsPercentage: generationResult.savingsPercentage,
    breakdown: {
      gpt4Messages: conversationMessages.length,
      gpt4Cost: conversationCost,
      generationMethod: generationModel,
      generationCost: generationResult.cost
    }
  };
}

// Real-time cost tracking for development
export class OCILCostTracker {
  private conversations: Map<string, Array<{role: string, content: string}>> = new Map();
  private costs: Map<string, ConversationCosts> = new Map();
  
  startConversation(conversationId: string): void {
    this.conversations.set(conversationId, []);
  }
  
  addMessage(conversationId: string, role: string, content: string): void {
    const messages = this.conversations.get(conversationId) || [];
    messages.push({ role, content });
    this.conversations.set(conversationId, messages);
    
    // Update cost calculation in real-time
    this.updateCosts(conversationId);
  }
  
  setGeneration(conversationId: string, model: 'openai-dalle3' | 'huggingface-sd3'): void {
    const messages = this.conversations.get(conversationId) || [];
    const costs = calculateOCILCosts(messages, model);
    this.costs.set(conversationId, costs);
    
    console.log(`💰 OCIL Costs for ${conversationId}:`, {
      conversation: `$${costs.conversationCost.toFixed(4)}`,
      generation: `$${costs.generationCost.toFixed(4)}`,
      total: `$${costs.totalCost.toFixed(4)}`,
      savings: `$${costs.costSavings.toFixed(4)} (${costs.savingsPercentage}%)`
    });
  }
  
  private updateCosts(conversationId: string): void {
    const messages = this.conversations.get(conversationId) || [];
    const conversationCost = calculateConversationCost(messages);
    
    console.log(`💬 Conversation cost so far: $${conversationCost.toFixed(4)} (${messages.length} messages)`);
  }
  
  getCosts(conversationId: string): ConversationCosts | null {
    return this.costs.get(conversationId) || null;
  }
  
  getTotalCosts(): { totalSpent: number; totalSaved: number; conversationCount: number } {
    let totalSpent = 0;
    let totalSaved = 0;
    let conversationCount = 0;
    
    this.costs.forEach(cost => {
      totalSpent += cost.totalCost;
      totalSaved += cost.costSavings;
      conversationCount++;
    });
    
    return { totalSpent, totalSaved, conversationCount };
  }
}

// Export singleton instance for global cost tracking
export const globalCostTracker = new OCILCostTracker();

// Development helper: Log costs to console
export function logConversationCosts(
  messages: Array<{role: string, content: string}>,
  generationModel: 'openai-dalle3' | 'huggingface-sd3'
): void {
  const costs = calculateOCILCosts(messages, generationModel);
  
  console.group('💰 OCIL Cost Breakdown');
  console.log('Conversation Messages:', costs.breakdown.gpt4Messages);
  console.log('GPT-4 Conversation Cost:', `$${costs.conversationCost.toFixed(4)}`);
  console.log('Generation Model:', costs.breakdown.generationMethod);
  console.log('Generation Cost:', `$${costs.generationCost.toFixed(4)}`);
  console.log('Total Cost:', `$${costs.totalCost.toFixed(4)}`);
  console.log('Savings:', `$${costs.costSavings.toFixed(4)} (${costs.savingsPercentage}%)`);
  console.groupEnd();
}
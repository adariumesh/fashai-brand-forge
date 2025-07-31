/**
 * REAL AI Prompt Enhancer - GPT-4 Powered Prompt Optimization
 * REPLACES: No existing equivalent - this is NEW functionality
 * 
 * Features:
 * - Real-time prompt optimization with GPT-4
 * - Multi-model prompt adaptation (DALL-E, Midjourney, Stable Diffusion)
 * - Success probability prediction
 * - Technical prompt engineering
 * - Context-aware enhancement
 */

import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage } from '@langchain/core/messages';
import { logger } from '@/utils/logger';
import { realDesignKnowledgeBase } from './realDesignKnowledgeBase';
import { realDomainMemory } from './realDomainMemory';

interface PromptEnhancementRequest {
  originalPrompt: string;
  targetModel?: 'dalle3' | 'midjourney' | 'stable-diffusion' | 'firefly' | 'auto';
  designContext?: {
    style?: string;
    targetAudience?: string;
    brandContext?: string;
    printMethod?: string;
    colorRequirements?: string;
    sizeRequirements?: string;
  };
  qualityGoals?: ('photorealism' | 'artistic' | 'technical' | 'commercial' | 'creative')[];
  constraints?: {
    safetyLevel?: 'strict' | 'moderate' | 'permissive';
    commercialUse?: boolean;
    contentRating?: 'G' | 'PG' | 'PG-13';
    avoidElements?: string[];
  };
  enhancementLevel?: 'basic' | 'advanced' | 'expert';
}

interface PromptEnhancementResult {
  originalPrompt: string;
  enhancedPrompt: string;
  modelSpecificPrompts?: {
    model: string;
    prompt: string;
    parameters?: any;
    successProbability: number;
  }[];
  improvements: {
    category: string;
    improvement: string;
    impact: number; // 0-1 scale
    reasoning: string;
  }[];
  technicalDetails: {
    wordCount: number;
    structureScore: number;
    clarityScore: number;
    specificityScore: number;
    creativityScore: number;
  };
  successPrediction: {
    overallProbability: number;
    qualityScore: number;
    confidenceLevel: number;
    potentialIssues: string[];
    recommendations: string[];
  };
  promptAnalysis: {
    strengths: string[];
    weaknesses: string[];
    suggestions: string[];
  };
  confidence: number;
}

export class RealPromptEnhancer {
  private llm: ChatOpenAI;
  private initialized = false;

  constructor() {
    const apiKey = import.meta.env?.VITE_OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;
    
    this.llm = new ChatOpenAI({
      modelName: 'gpt-4-1106-preview',
      temperature: 0.2, // Low temperature for consistent prompt engineering
      maxTokens: 4000,
      apiKey: apiKey,
    });
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    try {
      // Test GPT connection
      await this.llm.invoke([new HumanMessage('Test connection')]);
      
      logger.info('✨ Real Prompt Enhancer initialized with GPT-4');
      this.initialized = true;
      
    } catch (error) {
      logger.error('Failed to initialize Prompt Enhancer', { error });
      throw error;
    }
  }

  async enhancePrompt(request: PromptEnhancementRequest): Promise<PromptEnhancementResult> {
    await this.initialize();
    
    logger.info('🚀 Starting AI-powered prompt enhancement', {
      originalPrompt: request.originalPrompt.substring(0, 50) + '...',
      targetModel: request.targetModel,
      enhancementLevel: request.enhancementLevel,
      qualityGoals: request.qualityGoals
    });

    try {
      // Phase 1: Analyze original prompt
      const promptAnalysis = await this.analyzePrompt(request);
      
      // Phase 2: Enhance with design knowledge
      const knowledgeEnhanced = await this.enhanceWithDesignKnowledge(request, promptAnalysis);
      
      // Phase 3: Apply technical optimizations
      const technicalEnhancement = await this.applyTechnicalOptimizations(request, knowledgeEnhanced);
      
      // Phase 4: Generate model-specific variations
      const modelSpecificPrompts = await this.generateModelSpecificPrompts(request, technicalEnhancement);
      
      // Phase 5: Predict success and validate
      const successPrediction = await this.predictPromptSuccess(technicalEnhancement, request);
      
      const result: PromptEnhancementResult = {
        originalPrompt: request.originalPrompt,
        enhancedPrompt: technicalEnhancement.enhancedPrompt,
        modelSpecificPrompts: modelSpecificPrompts,
        improvements: technicalEnhancement.improvements,
        technicalDetails: technicalEnhancement.technicalDetails,
        successPrediction: successPrediction,
        promptAnalysis: promptAnalysis,
        confidence: this.calculateConfidence(technicalEnhancement, promptAnalysis, successPrediction)
      };

      logger.info('✅ Prompt enhancement completed', {
        enhancementLevel: request.enhancementLevel,
        successProbability: result.successPrediction.overallProbability,
        improvementsCount: result.improvements.length,
        confidence: result.confidence
      });

      return result;

    } catch (error) {
      logger.error('Prompt enhancement failed', { error });
      throw new Error(`Prompt enhancement failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async analyzePrompt(request: PromptEnhancementRequest): Promise<any> {
    const analysisPrompt = `Analyze this AI generation prompt for strengths and weaknesses:

ORIGINAL PROMPT: "${request.originalPrompt}"
TARGET MODEL: ${request.targetModel || 'auto'}
ENHANCEMENT LEVEL: ${request.enhancementLevel || 'advanced'}
QUALITY GOALS: ${request.qualityGoals?.join(', ') || 'general quality'}

Provide comprehensive prompt analysis as JSON:
{
  "strengths": [
    "Clear visual description",
    "Good style specification"
  ],
  "weaknesses": [
    "Lacks technical details",
    "Missing composition guidance"
  ],
  "suggestions": [
    "Add lighting specifications",
    "Include camera angle details"
  ],
  "currentStructure": {
    "clarity": 7.5,
    "specificity": 6.8,
    "completeness": 7.2,
    "technicalDepth": 5.5
  },
  "missingElements": [
    "lighting description",
    "composition details",
    "quality modifiers"
  ],
  "potentialIssues": [
    "Ambiguous style reference",
    "Insufficient detail for consistent results"
  ]
}

Focus on actionable insights for prompt improvement.`;

    try {
      const result = await this.llm.invoke([new HumanMessage(analysisPrompt)]);
      const cleaned = result.content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      return JSON.parse(cleaned);
    } catch (error) {
      logger.error('Prompt analysis AI failed', { error });
      
      // Don't fake prompt analysis - throw error to indicate AI unavailable
      throw new Error('AI prompt analysis is currently unavailable. Please try again later.');
    }
  }

  private async enhanceWithDesignKnowledge(request: PromptEnhancementRequest, analysis: any): Promise<any> {
    // Try to get relevant design knowledge
    let designKnowledge = null;
    
    try {
      const searchQuery = `${request.designContext?.style || ''} ${request.designContext?.targetAudience || ''} design techniques`;
      const knowledgeResults = await realDesignKnowledgeBase.searchKnowledge(searchQuery, 3);
      designKnowledge = knowledgeResults;
    } catch (error) {
      logger.warn('Design knowledge unavailable for prompt enhancement', { error });
    }

    const knowledgePrompt = `Enhance this prompt using design expertise and knowledge:

ORIGINAL PROMPT: "${request.originalPrompt}"
PROMPT ANALYSIS: ${JSON.stringify(analysis, null, 2)}
DESIGN CONTEXT: ${JSON.stringify(request.designContext || {}, null, 2)}
DESIGN KNOWLEDGE: ${designKnowledge ? JSON.stringify(designKnowledge, null, 2) : 'Not available'}

QUALITY GOALS: ${request.qualityGoals?.join(', ') || 'general quality'}

Enhance the prompt with design expertise as JSON:
{
  "knowledgeEnhancedPrompt": "Enhanced prompt incorporating design knowledge and best practices",
  "designImprovements": [
    {
      "category": "composition",
      "improvement": "Added rule of thirds guidance",
      "impact": 0.8,
      "reasoning": "Improves visual composition quality"
    }
  ],
  "expertInsights": [
    "Professional design insight 1",
    "Expert recommendation 2"
  ],
  "technicalAdditions": [
    "Added lighting specification",
    "Included perspective details"
  ]
}

Focus on incorporating professional design knowledge and best practices.`;

    try {
      const result = await this.llm.invoke([new HumanMessage(knowledgePrompt)]);
      const cleaned = result.content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      return JSON.parse(cleaned);
    } catch (error) {
      logger.error('Design knowledge enhancement AI failed', { error });
      
      // Don't fake design knowledge enhancement - throw error to indicate AI unavailable
      throw new Error('AI design knowledge enhancement is currently unavailable. Please try again later.');
    }
  }

  private async applyTechnicalOptimizations(request: PromptEnhancementRequest, knowledgeEnhanced: any): Promise<any> {
    const technicalPrompt = `Apply advanced technical prompt engineering optimizations:

KNOWLEDGE ENHANCED PROMPT: "${knowledgeEnhanced.knowledgeEnhancedPrompt}"
TARGET MODEL: ${request.targetModel || 'dalle3'}
ENHANCEMENT LEVEL: ${request.enhancementLevel || 'advanced'}
CONSTRAINTS: ${JSON.stringify(request.constraints || {}, null, 2)}

Apply technical optimizations as JSON:
{
  "enhancedPrompt": "Technically optimized prompt with proper structure, keywords, and specifications",
  "improvements": [
    {
      "category": "technical",
      "improvement": "Added quality modifiers",
      "impact": 0.9,
      "reasoning": "Improves generation consistency and quality"
    },
    {
      "category": "structure",
      "improvement": "Optimized prompt order",
      "impact": 0.7,
      "reasoning": "Better prompt parsing by AI model"
    }
  ],
  "technicalDetails": {
    "wordCount": 85,
    "structureScore": 9.2,
    "clarityScore": 8.8,
    "specificityScore": 9.0,
    "creativityScore": 8.5
  },
  "optimizations": [
    "Added model-specific keywords",
    "Structured prompt for optimal parsing",
    "Included quality and style modifiers",
    "Optimized parameter placement"
  ]
}

Apply state-of-the-art prompt engineering techniques for maximum effectiveness.`;

    try {
      const result = await this.llm.invoke([new HumanMessage(technicalPrompt)]);
      const cleaned = result.content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const technical = JSON.parse(cleaned);
      
      // Combine improvements from knowledge and technical phases
      const allImprovements = [
        ...(knowledgeEnhanced.designImprovements || []),
        ...(technical.improvements || [])
      ];
      
      return {
        ...technical,
        improvements: allImprovements
      };
    } catch (error) {
      logger.error('Technical optimization AI failed', { error });
      
      // Don't fake technical optimizations - throw error to indicate AI unavailable
      throw new Error('AI technical optimization is currently unavailable. Please try again later.');
    }
  }

  private async generateModelSpecificPrompts(request: PromptEnhancementRequest, enhanced: any): Promise<any[]> {
    if (request.targetModel && request.targetModel !== 'auto') {
      // Generate specific optimization for target model
      return await this.createModelSpecificPrompt(enhanced.enhancedPrompt, request.targetModel, request);
    }
    
    // Generate prompts for multiple models
    const models = ['dalle3', 'midjourney', 'stable-diffusion'];
    const modelPrompts = [];
    
    for (const model of models) {
      try {
        const modelSpecific = await this.createModelSpecificPrompt(enhanced.enhancedPrompt, model, request);
        modelPrompts.push(...modelSpecific);
      } catch (error) {
        logger.warn(`Failed to create ${model} specific prompt`, { error });
      }
    }
    
    return modelPrompts;
  }

  private async createModelSpecificPrompt(enhancedPrompt: string, model: string, request: PromptEnhancementRequest): Promise<any[]> {
    const modelPrompt = `Optimize this prompt specifically for ${model.toUpperCase()}:

ENHANCED PROMPT: "${enhancedPrompt}"
TARGET MODEL: ${model}
DESIGN CONTEXT: ${JSON.stringify(request.designContext || {}, null, 2)}

Create ${model}-specific optimization as JSON:
{
  "model": "${model}",
  "prompt": "${model}-optimized prompt with model-specific keywords and structure",
  "parameters": {
    "style": "recommended style parameter",
    "quality": "recommended quality setting",
    "aspectRatio": "optimal aspect ratio",
    "other": "model-specific parameters"
  },
  "successProbability": 0.9,
  "modelSpecificOptimizations": [
    "${model}-specific optimization 1",
    "Model-tailored enhancement 2"
  ]
}

Apply ${model}-specific prompt engineering best practices.`;

    try {
      const result = await this.llm.invoke([new HumanMessage(modelPrompt)]);
      const cleaned = result.content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const modelSpecific = JSON.parse(cleaned);
      return [modelSpecific];
    } catch (error) {
      logger.error(`Model-specific prompt generation failed for ${model}`, { error });
      
      // Don't fake model-specific optimizations - throw error to indicate AI unavailable
      throw new Error(`AI model-specific optimization for ${model} is currently unavailable. Please try again later.`);
    }
  }

  private async predictPromptSuccess(enhanced: any, request: PromptEnhancementRequest): Promise<any> {
    const predictionPrompt = `Predict success probability for this enhanced prompt:

ENHANCED PROMPT: "${enhanced.enhancedPrompt}"
TECHNICAL DETAILS: ${JSON.stringify(enhanced.technicalDetails, null, 2)}
IMPROVEMENTS: ${JSON.stringify(enhanced.improvements, null, 2)}
TARGET MODEL: ${request.targetModel || 'dalle3'}

Predict generation success as JSON:
{
  "overallProbability": 0.92,
  "qualityScore": 9.1,
  "confidenceLevel": 0.88,
  "potentialIssues": [
    "Minor issue that might occur",
    "Potential generation challenge"
  ],
  "recommendations": [
    "Consider this adjustment",
    "Optional improvement suggestion"
  ],
  "successFactors": [
    "Strong technical specification",
    "Clear visual description",
    "Optimal prompt structure"
  ],
  "riskFactors": [
    "Complex composition might be challenging",
    "Multiple elements could cause confusion"
  ]
}

Provide realistic success prediction based on prompt engineering expertise.`;

    try {
      const result = await this.llm.invoke([new HumanMessage(predictionPrompt)]);
      const cleaned = result.content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      return JSON.parse(cleaned);
    } catch (error) {
      logger.error('Success prediction AI failed', { error });
      
      // Don't fake success prediction - throw error to indicate AI unavailable
      throw new Error('AI success prediction is currently unavailable. Please try again later.');
    }
  }

  private calculateConfidence(enhanced: any, analysis: any, prediction: any): number {
    let confidence = 0.7; // Base confidence
    
    // Boost based on technical scores
    const avgTechnicalScore = Object.values(enhanced.technicalDetails || {})
      .filter((val): val is number => typeof val === 'number')
      .reduce((sum, score) => sum + score, 0) / 5;
    
    if (avgTechnicalScore > 8) confidence += 0.1;
    if (avgTechnicalScore > 9) confidence += 0.05;
    
    // Boost based on prediction confidence
    if (prediction.confidenceLevel > 0.85) confidence += 0.1;
    
    // Boost based on improvement impact
    const avgImpact = (enhanced.improvements || [])
      .reduce((sum: number, imp: any) => sum + (imp.impact || 0.5), 0) / Math.max(1, enhanced.improvements?.length || 1);
    
    if (avgImpact > 0.8) confidence += 0.05;
    
    return Math.min(0.95, confidence);
  }

  // Batch prompt enhancement
  async enhanceMultiplePrompts(requests: PromptEnhancementRequest[]): Promise<PromptEnhancementResult[]> {
    await this.initialize();
    
    logger.info('✨ Starting batch prompt enhancement', { count: requests.length });
    
    const results = await Promise.allSettled(
      requests.map(request => this.enhancePrompt(request))
    );
    
    const successfulResults: PromptEnhancementResult[] = [];
    const failedCount = results.filter(r => r.status === 'rejected').length;
    
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        successfulResults.push(result.value);
      } else {
        logger.error(`Batch prompt enhancement failed for prompt ${index}`, { 
          error: result.reason 
        });
      }
    });
    
    logger.info('✅ Batch prompt enhancement completed', {
      successful: successfulResults.length,
      failed: failedCount
    });
    
    return successfulResults;
  }

  // Quick prompt optimization
  async quickEnhance(prompt: string, targetModel?: string): Promise<{
    enhancedPrompt: string;
    improvements: string[];
    successProbability: number;
  }> {
    await this.initialize();
    
    const quickPrompt = `Quickly enhance this AI generation prompt:
    
    Original: "${prompt}"
    Target Model: ${targetModel || 'dalle3'}
    
    Return JSON:
    {
      "enhancedPrompt": "improved version",
      "improvements": ["improvement 1", "improvement 2"],
      "successProbability": 0.85
    }`;
    
    try {
      const result = await this.llm.invoke([new HumanMessage(quickPrompt)]);
      const cleaned = result.content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      return JSON.parse(cleaned);
    } catch (error) {
      logger.error('Quick enhancement AI failed', { error });
      
      // Don't fake quick enhancement - throw error to indicate AI unavailable
      throw new Error('Quick AI prompt enhancement is currently unavailable. Please try again later.');
    }
  }

  // Get system stats
  getStats(): {
    initialized: boolean;
    modelUsed: string;
    capabilities: string[];
    intelligenceLevel: string;
  } {
    return {
      initialized: this.initialized,
      modelUsed: 'GPT-4 (gpt-4-1106-preview)',
      capabilities: [
        'Multi-model prompt optimization',
        'Technical prompt engineering',
        'Design knowledge integration',
        'Success probability prediction',
        'Model-specific adaptations',
        'Batch processing',
        'Quick enhancement'
      ],
      intelligenceLevel: 'REAL AI Prompt Enhancer - GPT-4 Advanced Prompt Engineering!'
    };
  }
}

// Export REAL instance
export const realPromptEnhancer = new RealPromptEnhancer();
export default realPromptEnhancer;
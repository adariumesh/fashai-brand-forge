/**
 * Dynamic Prompt Generation System - Real AI-Powered Prompt Optimization
 * Uses LangChain and GPT-4 to generate contextually perfect prompts
 */

import { ChatOpenAI } from '@langchain/openai';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { RunnableSequence } from '@langchain/core/runnables';
import { designKnowledgeBase } from './designKnowledgeBase';
import { logger } from '@/utils/logger';

interface DesignContext {
  // Core design elements
  designType: 'logo' | 'illustration' | 'pattern' | 'typography' | 'mixed' | 'abstract';
  styleCategory: 'minimalist' | 'maximalist' | 'vintage' | 'modern' | 'artistic' | 'corporate';
  visualStyle: string;
  
  // Production specifications
  placement: 'front_chest' | 'back_full' | 'sleeve' | 'pocket' | 'hem' | 'all_over';
  printMethod: 'screen_print' | 'dtg' | 'sublimation' | 'embroidery' | 'vinyl' | 'mixed';
  colorComplexity: 'single' | 'two_color' | 'multi_color' | 'full_color' | 'gradient';
  sizeCategory: 'small' | 'medium' | 'large' | 'oversized' | 'custom';
  
  // Semantic understanding
  emotionalTone: string;
  targetAudience: string;
  brandAlignment: string;
  culturalContext: string;
  
  // Quality requirements
  detailLevel: 'simple' | 'moderate' | 'detailed' | 'highly_intricate';
  originalityLevel: 'template_based' | 'semi_original' | 'highly_original';
  professionalLevel: 'casual' | 'business' | 'premium' | 'luxury';
  
  // User input
  originalUserPrompt: string;
  conversationHistory: string[];
}

interface OptimizedPrompt {
  mainPrompt: string;
  negativePrompt: string;
  technicalSpecs: string;
  styleDirective: string;
  qualityParameters: string;
  confidenceScore: number;
  reasoning: string;
  alternativePrompts: string[];
  estimatedSuccess: number;
}

export class DynamicPromptGenerator {
  private llm: ChatOpenAI;
  private promptOptimizer: RunnableSequence;
  private technicalAnalyzer: RunnableSequence;
  private creativeEnhancer: RunnableSequence;
  
  constructor() {
    this.llm = new ChatOpenAI({
      modelName: 'gpt-4-1106-preview',
      temperature: 0.3, // Lower temperature for more consistent technical output
      maxTokens: 2500,
    });
    
    this.initializeOptimizationChains();
  }

  private initializeOptimizationChains() {
    // Main prompt optimization chain
    const optimizerTemplate = ChatPromptTemplate.fromTemplate(`
You are an expert prompt engineer specializing in AI image generation for print production.
Your task is to create the perfect DALL-E 3 prompt based on detailed design context.

DESIGN CONTEXT:
{designContext}

RETRIEVED KNOWLEDGE:
{relevantKnowledge}

USER'S ORIGINAL INTENT:
"{originalPrompt}"

REQUIREMENTS:
1. Create a detailed, technically precise prompt optimized for DALL-E 3
2. Include all production specifications for print-ready output
3. Ensure the prompt captures the user's creative intent while meeting technical requirements
4. Account for the specific print method, placement, and audience
5. Include proper composition, color, and quality directives

PROMPT STRUCTURE:
- Main creative description (what to create)
- Style and aesthetic specifications  
- Technical production requirements
- Quality and composition guidelines
- Specific details for print optimization

Generate a comprehensive prompt that maximizes first-attempt success rate.
Focus on clarity, specificity, and technical accuracy.

Respond with a JSON object containing:
{{
  "mainPrompt": "detailed optimized prompt",
  "reasoning": "explanation of optimization choices",
  "confidenceScore": 0.0-1.0,
  "estimatedSuccess": 0.0-1.0
}}
    `);

    this.promptOptimizer = RunnableSequence.from([
      optimizerTemplate,
      this.llm,
      new StringOutputParser(),
    ]);

    // Technical specification analyzer
    const technicalTemplate = ChatPromptTemplate.fromTemplate(`
Analyze the technical requirements for this design and generate production specifications.

DESIGN CONTEXT: {designContext}
PRINT METHOD: {printMethod}
PLACEMENT: {placement}

Generate technical specifications including:
- Resolution and dimension requirements
- Color management specifications  
- Print method specific considerations
- File format recommendations
- Quality control parameters

Return detailed technical specifications as a string.
    `);

    this.technicalAnalyzer = RunnableSequence.from([
      technicalTemplate,
      this.llm,
      new StringOutputParser(),
    ]);

    // Creative enhancement chain
    const creativeTemplate = ChatPromptTemplate.fromTemplate(`
Enhance the creative aspects of this design prompt while maintaining technical accuracy.

BASE PROMPT: {basePrompt}
STYLE CONTEXT: {styleContext}
EMOTIONAL TONE: {emotionalTone}
TARGET AUDIENCE: {targetAudience}

Add creative flair and visual sophistication while ensuring:
- Authentic style representation
- Appropriate emotional resonance
- Audience appeal and relevance
- Cultural sensitivity and appropriateness

Return an enhanced creative prompt as a string.
    `);

    this.creativeEnhancer = RunnableSequence.from([
      creativeTemplate,
      this.llm,
      new StringOutputParser(),
    ]);
  }

  async generateOptimizedPrompt(context: DesignContext): Promise<OptimizedPrompt> {
    try {
      logger.info('Generating optimized prompt with AI', {
        designType: context.designType,
        styleCategory: context.styleCategory,
        placement: context.placement,
        printMethod: context.printMethod,
      });

      // Step 1: Retrieve relevant knowledge from vector store
      const relevantKnowledge = await this.retrieveRelevantKnowledge(context);
      
      // Step 2: Generate base optimized prompt
      const optimizedResult = await this.promptOptimizer.invoke({
        designContext: JSON.stringify(context, null, 2),
        relevantKnowledge: relevantKnowledge.join('\n\n'),
        originalPrompt: context.originalUserPrompt,
      });

      const parsed = JSON.parse(optimizedResult);
      
      // Step 3: Generate technical specifications
      const technicalSpecs = await this.technicalAnalyzer.invoke({
        designContext: JSON.stringify(context, null, 2),
        printMethod: context.printMethod,
        placement: context.placement,
      });

      // Step 4: Enhance creative elements
      const enhancedCreative = await this.creativeEnhancer.invoke({
        basePrompt: parsed.mainPrompt,
        styleContext: `${context.styleCategory} ${context.visualStyle}`,
        emotionalTone: context.emotionalTone,
        targetAudience: context.targetAudience,
      });

      // Step 5: Generate negative prompt
      const negativePrompt = await this.generateNegativePrompt(context);

      // Step 6: Create alternative approaches
      const alternatives = await this.generateAlternativePrompts(context, parsed.mainPrompt);

      // Step 7: Combine all elements into final optimized prompt
      const finalPrompt = this.combinePromptElements(
        enhancedCreative,
        technicalSpecs,
        context
      );

      const result: OptimizedPrompt = {
        mainPrompt: finalPrompt,
        negativePrompt,
        technicalSpecs,
        styleDirective: `${context.styleCategory} style with ${context.visualStyle} aesthetic`,
        qualityParameters: this.generateQualityParameters(context),
        confidenceScore: parsed.confidenceScore,
        reasoning: parsed.reasoning,
        alternativePrompts: alternatives,
        estimatedSuccess: parsed.estimatedSuccess,
      };

      logger.info('Successfully generated optimized prompt', {
        promptLength: finalPrompt.length,
        confidenceScore: result.confidenceScore,
        estimatedSuccess: result.estimatedSuccess,
      });

      return result;

    } catch (error) {
      logger.error('Failed to generate optimized prompt', {
        error: error instanceof Error ? error.message : String(error),
        designType: context.designType,
      });

      // Fallback to rule-based prompt generation
      return this.generateFallbackPrompt(context);
    }
  }

  private async retrieveRelevantKnowledge(context: DesignContext): Promise<string[]> {
    const queries = [
      `${context.printMethod} printing best practices`,
      `${context.styleCategory} design principles`,
      `${context.placement} placement specifications`,
      `${context.targetAudience} design preferences`,
      `${context.designType} creation guidelines`,
    ];

    const knowledgeResults = await Promise.all(
      queries.map(query => 
        designKnowledgeBase.semanticSearch(query, { maxResults: 2, minSimilarity: 0.7 })
      )
    );

    return knowledgeResults
      .flat()
      .map(result => result.content)
      .slice(0, 8); // Limit to most relevant knowledge
  }

  private async generateNegativePrompt(context: DesignContext): Promise<string> {
    const negativeTemplate = ChatPromptTemplate.fromTemplate(`
Generate a comprehensive negative prompt to avoid common issues in AI-generated designs.

DESIGN CONTEXT: {designContext}
PRINT METHOD: {printMethod}

Include negatives for:
- Common AI generation artifacts
- Print production problems
- Style-inappropriate elements
- Technical issues specific to the print method
- Composition problems

Return a comma-separated negative prompt string.
    `);

    const negativeChain = RunnableSequence.from([
      negativeTemplate,
      this.llm,
      new StringOutputParser(),
    ]);

    return await negativeChain.invoke({
      designContext: JSON.stringify(context, null, 2),
      printMethod: context.printMethod,
    });
  }

  private async generateAlternativePrompts(context: DesignContext, basePrompt: string): Promise<string[]> {
    const alternativeTemplate = ChatPromptTemplate.fromTemplate(`
Create 3 alternative prompt variations for this design concept.

BASE PROMPT: {basePrompt}
DESIGN CONTEXT: {designContext}

Generate variations that:
1. Different creative interpretation of the same concept
2. Alternative stylistic approach
3. Different compositional strategy

Each should maintain technical requirements while exploring creative alternatives.

Return as JSON array of strings.
    `);

    const alternativeChain = RunnableSequence.from([
      alternativeTemplate,
      this.llm,
      new StringOutputParser(),
    ]);

    try {
      const result = await alternativeChain.invoke({
        basePrompt,
        designContext: JSON.stringify(context, null, 2),
      });

      return JSON.parse(result);
    } catch (error) {
      logger.warn('Failed to generate alternative prompts', { error });
      return [basePrompt]; // Fallback to base prompt
    }
  }

  private combinePromptElements(
    creativePrompt: string,
    technicalSpecs: string,
    context: DesignContext
  ): string {
    const qualityDirectives = this.getQualityDirectives(context);
    const compositionGuidelines = this.getCompositionGuidelines(context);
    
    return `${creativePrompt}

TECHNICAL SPECIFICATIONS:
${technicalSpecs}

QUALITY DIRECTIVES:
${qualityDirectives}

COMPOSITION GUIDELINES:
${compositionGuidelines}

PRODUCTION OPTIMIZATION:
- Optimized for ${context.printMethod} printing
- Designed for ${context.placement} placement
- ${context.colorComplexity} color approach
- Professional ${context.professionalLevel} quality level
- Print-ready, commercial production quality`;
  }

  private getQualityDirectives(context: DesignContext): string {
    const directives = [
      'High resolution, crisp details',
      'Professional commercial quality',
      'Print-ready specifications',
    ];

    switch (context.detailLevel) {
      case 'simple':
        directives.push('Clean, minimal details', 'Bold, clear elements');
        break;
      case 'moderate':
        directives.push('Balanced detail level', 'Clear readability');
        break;
      case 'detailed':
        directives.push('Rich detail work', 'Intricate elements');
        break;
      case 'highly_intricate':
        directives.push('Maximum detail density', 'Complex layered composition');
        break;
    }

    return directives.join(', ');
  }

  private getCompositionGuidelines(context: DesignContext): string {
    const guidelines = ['Balanced composition', 'Professional layout'];

    switch (context.placement) {
      case 'front_chest':
        guidelines.push('Compact design', 'Logo-appropriate proportions', 'High impact at small size');
        break;
      case 'back_full':
        guidelines.push('Large format composition', 'Statement piece impact', 'Full canvas utilization');
        break;
      case 'sleeve':
        guidelines.push('Vertical orientation preferred', 'Readable from distance');
        break;
      default:
        guidelines.push('Placement-optimized composition');
    }

    return guidelines.join(', ');
  }

  private generateQualityParameters(context: DesignContext): string {
    return `Resolution: 300 DPI minimum, Color mode: ${this.getColorMode(context.printMethod)}, Format: Print-ready, Quality: ${context.professionalLevel} grade`;
  }

  private getColorMode(printMethod: string): string {
    switch (printMethod) {
      case 'screen_print': return 'Spot colors (Pantone)';
      case 'dtg': return 'CMYK full-color';
      case 'sublimation': return 'CMYK with polyester optimization';
      case 'embroidery': return 'Thread color palette';
      default: return 'Optimized color space';
    }
  }

  private generateFallbackPrompt(context: DesignContext): OptimizedPrompt {
    // Simple rule-based fallback when AI generation fails
    const fallbackPrompt = `Create a ${context.styleCategory} ${context.designType} design: ${context.originalUserPrompt}. 
    Optimized for ${context.printMethod} printing on ${context.placement} placement. 
    Professional quality, print-ready specifications.`;

    return {
      mainPrompt: fallbackPrompt,
      negativePrompt: 'blurry, low quality, pixelated, mockup, t-shirt visible',
      technicalSpecs: 'Standard print specifications',
      styleDirective: `${context.styleCategory} style`,
      qualityParameters: 'Professional quality',
      confidenceScore: 0.6,
      reasoning: 'Fallback generation due to AI service unavailability',
      alternativePrompts: [fallbackPrompt],
      estimatedSuccess: 0.7,
    };
  }

  // Performance analytics
  async analyzePromptPerformance(
    prompt: string,
    context: DesignContext,
    userFeedback: 'success' | 'failure' | 'partial'
  ): Promise<void> {
    logger.info('Recording prompt performance analytics', {
      promptLength: prompt.length,
      designType: context.designType,
      styleCategory: context.styleCategory,
      printMethod: context.printMethod,
      userFeedback,
    });

    // This would integrate with a learning system to improve future prompts
    // Could store successful patterns and avoid failed approaches
  }

  // Batch optimization for multiple concepts
  async generateBatchPrompts(contexts: DesignContext[]): Promise<OptimizedPrompt[]> {
    logger.info('Generating batch optimized prompts', { count: contexts.length });

    const results = await Promise.allSettled(
      contexts.map(context => this.generateOptimizedPrompt(context))
    );

    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        logger.error('Batch prompt generation failed', { 
          index, 
          error: result.reason 
        });
        return this.generateFallbackPrompt(contexts[index]);
      }
    });
  }
}

// Export singleton instance
export const dynamicPromptGenerator = new DynamicPromptGenerator();
export default dynamicPromptGenerator;
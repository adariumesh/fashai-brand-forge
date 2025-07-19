// AI-Driven Prompt Engineering System
// Uses GPT-4 for semantic understanding and dynamic enhancement generation
// Eliminates hardcoded rules and keyword lists for true AI creativity

import { openaiService } from './openaiService';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface AIPromptAnalysis {
  designIntent: string;
  suggestedStyle: string;
  targetAudience: string;
  emotionalTone: string;
  complexity: 'simple' | 'moderate' | 'complex';
  category: string;
  culturalReferences: string[];
  technicalRequirements: string[];
  commercialPotential: number; // 0-1 score
  confidence: number; // 0-1 score
}

export interface AIEnhancementResult {
  enhancedPrompt: string;
  negativePrompt: string;
  qualityModifiers: string[];
  commercialBoosters: string[];
  technicalSpecs: string[];
  confidence: number;
  reasoning: string;
}

export class AIPromptEngineer {
  private cache = new Map<string, AIPromptAnalysis>();
  private successPatterns: Array<{ originalPrompt: string; enhancedPrompt: string; rating: number }> = [];

  /**
   * Analyze user prompt using GPT-4 for deep semantic understanding
   */
  async analyzePrompt(userPrompt: string, userId?: string): Promise<AIPromptAnalysis> {
    // Check cache first
    const cacheKey = `${userPrompt}-${userId || 'anonymous'}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    try {
      logger.info('🧠 Starting AI semantic analysis of prompt:', userPrompt);

      const analysisPrompt = `
You are an expert AI design analyst specializing in understanding creative intent for t-shirt and apparel design. Analyze this design prompt and provide deep insights:

USER PROMPT: "${userPrompt}"

Provide a JSON response with your analysis:

{
  "designIntent": "What is the user really trying to create? What's the core creative vision?",
  "suggestedStyle": "What visual style would best serve this design? (photorealistic, illustration, minimalist, street-art, vintage, anime, abstract, etc.)",
  "targetAudience": "Who would most likely wear/buy this design? (gen-z, millennials, gamers, professionals, artists, teens, etc.)",
  "emotionalTone": "What emotion should this design evoke? (confident, playful, mysterious, inspirational, edgy, peaceful, etc.)",
  "complexity": "How complex should the final design be? (simple, moderate, complex)",
  "category": "What type of design is this? (animals, nature, abstract, typography, characters, vehicles, food, sports, music, gaming, spiritual, motivational, humor, tech, etc.)",
  "culturalReferences": ["Any cultural, pop culture, or trend references that could enhance this design"],
  "technicalRequirements": ["Specific technical aspects needed for t-shirt printing (transparent background, vector style, high contrast, etc.)"],
  "commercialPotential": 0.85,
  "confidence": 0.92
}

Be creative and insightful. Think beyond obvious keywords - understand the deeper creative intent and cultural context.
`;

      // Use Supabase Edge Function for GPT-4 analysis
      const { data: response, error } = await supabase.functions.invoke('ai-prompt-analysis', {
        body: {
          prompt: userPrompt,
          analysisPrompt: analysisPrompt,
          userId: userId
        }
      });

      if (error) {
        throw new Error(`GPT-4 analysis failed: ${error.message}`);
      }

      const analysisContent = response?.analysis;

      if (!analysisContent) {
        throw new Error('No analysis content received from GPT-4');
      }

      // Parse the JSON response
      const analysis: AIPromptAnalysis = JSON.parse(analysisContent);

      // Validate and cache the result
      if (this.validateAnalysis(analysis)) {
        this.cache.set(cacheKey, analysis);
        logger.info('✅ AI analysis complete:', { 
          intent: analysis.designIntent, 
          style: analysis.suggestedStyle,
          confidence: analysis.confidence 
        });
        return analysis;
      } else {
        throw new Error('Invalid analysis format received');
      }

    } catch (error) {
      logger.error('❌ AI analysis failed, falling back to basic analysis:', error);
      
      // Fallback to a basic analysis if AI fails
      return this.createFallbackAnalysis(userPrompt);
    }
  }

  /**
   * Generate dynamic prompt enhancement using GPT-4
   */
  async enhancePrompt(userPrompt: string, analysis?: AIPromptAnalysis, userId?: string): Promise<AIEnhancementResult> {
    try {
      // Get analysis if not provided
      if (!analysis) {
        analysis = await this.analyzePrompt(userPrompt, userId);
      }

      logger.info('🚀 Generating AI-driven prompt enhancement');

      const enhancementPrompt = `
You are a master prompt engineer specializing in creating exceptional AI art prompts for t-shirt designs. Transform this user prompt into a professional, commercial-quality prompt that will generate stunning designs.

USER PROMPT: "${userPrompt}"

DESIGN ANALYSIS:
- Intent: ${analysis.designIntent}
- Style: ${analysis.suggestedStyle}
- Audience: ${analysis.targetAudience}
- Tone: ${analysis.emotionalTone}
- Category: ${analysis.category}

REQUIREMENTS:
1. Create an enhanced prompt that captures the user's vision but elevates it to professional quality
2. Include specific technical requirements for t-shirt printing (transparent background, high contrast, etc.)
3. Add quality enhancers that fit the style and intent
4. Include commercial appeal boosters appropriate for the target audience
5. Ensure the design will be print-ready and scalable

Provide a JSON response:

{
  "enhancedPrompt": "The complete enhanced prompt ready for DALL-E 3",
  "negativePrompt": "Things to avoid (backgrounds, low quality elements, etc.)",
  "qualityModifiers": ["Professional", "High-detail", "Award-winning"],
  "commercialBoosters": ["Trendy", "Instagram-worthy", "Viral potential"],
  "technicalSpecs": ["Transparent background", "Vector style", "Print-ready"],
  "confidence": 0.91,
  "reasoning": "Brief explanation of why these enhancements work for this design"
}

Be creative and contextual. Generate enhancements that truly fit the specific design, not generic templates.
`;

      const { data: response, error } = await supabase.functions.invoke('ai-prompt-enhancement', {
        body: {
          userPrompt,
          analysis,
          enhancementPrompt,
          userId
        }
      });

      if (error) {
        throw new Error(`GPT-4 enhancement failed: ${error.message}`);
      }

      const enhancementContent = response?.enhancement;

      if (!enhancementContent) {
        throw new Error('No enhancement content received from GPT-4');
      }

      const enhancement: AIEnhancementResult = JSON.parse(enhancementContent);

      logger.info('✅ AI enhancement complete:', {
        originalLength: userPrompt.length,
        enhancedLength: enhancement.enhancedPrompt.length,
        confidence: enhancement.confidence
      });

      return enhancement;

    } catch (error) {
      logger.error('❌ AI enhancement failed, creating fallback:', error);
      return this.createFallbackEnhancement(userPrompt, analysis);
    }
  }

  /**
   * Learn from successful designs to improve future enhancements
   */
  recordSuccess(originalPrompt: string, enhancedPrompt: string, rating: number): void {
    this.successPatterns.push({
      originalPrompt,
      enhancedPrompt,
      rating
    });

    // Keep only the top 100 patterns to prevent memory issues
    if (this.successPatterns.length > 100) {
      this.successPatterns.sort((a, b) => b.rating - a.rating);
      this.successPatterns = this.successPatterns.slice(0, 100);
    }

    logger.info('📚 Learning pattern recorded:', { rating, patternsCount: this.successPatterns.length });
  }

  /**
   * Get insights from learned patterns for similar prompts
   */
  getPatternInsights(userPrompt: string): string[] {
    const insights: string[] = [];
    const lowerPrompt = userPrompt.toLowerCase();

    // Find similar successful patterns
    const similarPatterns = this.successPatterns.filter(pattern => {
      const lowerOriginal = pattern.originalPrompt.toLowerCase();
      return lowerOriginal.split(' ').some(word => 
        word.length > 3 && lowerPrompt.includes(word)
      );
    });

    if (similarPatterns.length > 0) {
      const topPattern = similarPatterns.sort((a, b) => b.rating - a.rating)[0];
      insights.push(`Similar successful design used: "${topPattern.enhancedPrompt.slice(0, 100)}..."`);
    }

    return insights;
  }

  /**
   * Validate AI analysis result
   */
  private validateAnalysis(analysis: any): analysis is AIPromptAnalysis {
    return (
      typeof analysis === 'object' &&
      typeof analysis.designIntent === 'string' &&
      typeof analysis.suggestedStyle === 'string' &&
      typeof analysis.targetAudience === 'string' &&
      typeof analysis.emotionalTone === 'string' &&
      typeof analysis.confidence === 'number' &&
      analysis.confidence >= 0 && analysis.confidence <= 1
    );
  }

  /**
   * Create fallback analysis when AI fails
   */
  private createFallbackAnalysis(userPrompt: string): AIPromptAnalysis {
    const wordCount = userPrompt.split(' ').length;
    
    return {
      designIntent: `Create a design based on: ${userPrompt}`,
      suggestedStyle: 'digital-art',
      targetAudience: 'general',
      emotionalTone: 'neutral',
      complexity: wordCount > 8 ? 'complex' : wordCount > 4 ? 'moderate' : 'simple',
      category: 'graphic',
      culturalReferences: [],
      technicalRequirements: ['transparent background', 'high contrast', 'print-ready'],
      commercialPotential: 0.7,
      confidence: 0.5
    };
  }

  /**
   * Create fallback enhancement when AI fails
   */
  private createFallbackEnhancement(userPrompt: string, analysis: AIPromptAnalysis): AIEnhancementResult {
    const basicEnhancement = `${userPrompt}, high quality, detailed, professional design, transparent background, suitable for t-shirt printing, ${analysis.suggestedStyle} style`;

    return {
      enhancedPrompt: basicEnhancement,
      negativePrompt: 'background, low quality, blurry, watermark',
      qualityModifiers: ['high quality', 'detailed', 'professional'],
      commercialBoosters: ['trendy', 'appealing'],
      technicalSpecs: ['transparent background', 'print-ready', 'high contrast'],
      confidence: 0.6,
      reasoning: 'Basic enhancement applied due to AI service unavailability'
    };
  }

  /**
   * Clear cache (useful for testing or memory management)
   */
  clearCache(): void {
    this.cache.clear();
    logger.info('🧹 AI prompt engineer cache cleared');
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; patterns: number } {
    return {
      size: this.cache.size,
      patterns: this.successPatterns.length
    };
  }
}

// Export singleton instance
export const aiPromptEngineer = new AIPromptEngineer();
import { logger } from '@/utils/logger';

// Define types without conflicts
export type CommercialStyle = 
  | 'minimalist' 
  | 'vintage' 
  | 'modern' 
  | 'artistic' 
  | 'bold' 
  | 'grunge' 
  | 'geometric' 
  | 'watercolor' 
  | 'typography';

export type DesignCategory = 
  | 'apparel' 
  | 'stickers' 
  | 'posters' 
  | 'logos' 
  | 'illustrations' 
  | 'patterns' 
  | 'quotes' 
  | 'abstract';

export type TargetAudience = 
  | 'general' 
  | 'teens' 
  | 'adults' 
  | 'professionals' 
  | 'creatives' 
  | 'gamers' 
  | 'fitness' 
  | 'music' 
  | 'nature';

interface EnhancementResult {
  prompt: string;
  enhancedPrompt: string;
  imageUrl: string;
  style: CommercialStyle;
  confidence: number;
  marketingTags: string[];
}

export class AdvancedPromptEnhancer {
  private styleKeywords: Record<CommercialStyle, string[]> = {
    minimalist: ['clean', 'simple', 'minimal', 'sleek', 'modern'],
    vintage: ['retro', 'vintage', 'classic', 'aged', 'nostalgic'],
    modern: ['contemporary', 'fresh', 'current', 'trendy', 'stylish'],
    artistic: ['creative', 'expressive', 'artistic', 'painterly', 'abstract'],
    bold: ['strong', 'powerful', 'dramatic', 'striking', 'intense'],
    grunge: ['rough', 'distressed', 'edgy', 'raw', 'textured'],
    geometric: ['geometric', 'angular', 'structured', 'mathematical', 'precise'],
    watercolor: ['soft', 'flowing', 'organic', 'fluid', 'dreamy'],
    typography: ['text', 'lettering', 'font', 'words', 'quote']
  };

  private categoryKeywords: Record<DesignCategory, string[]> = {
    apparel: ['t-shirt', 'shirt', 'clothing', 'wear', 'fashion'],
    stickers: ['sticker', 'decal', 'label', 'badge', 'icon'],
    posters: ['poster', 'print', 'wall art', 'decoration', 'display'],
    logos: ['logo', 'brand', 'identity', 'company', 'business'],
    illustrations: ['illustration', 'drawing', 'artwork', 'graphic', 'design'],
    patterns: ['pattern', 'repeat', 'texture', 'background', 'seamless'],
    quotes: ['quote', 'saying', 'text', 'message', 'words'],
    abstract: ['abstract', 'conceptual', 'non-representational', 'experimental']
  };

  private audienceKeywords: Record<TargetAudience, string[]> = {
    general: ['everyone', 'all ages', 'universal', 'broad appeal'],
    teens: ['teen', 'youth', 'young', 'teenage', 'adolescent'],
    adults: ['adult', 'mature', 'grown-up', 'professional'],
    professionals: ['business', 'corporate', 'professional', 'office'],
    creatives: ['artist', 'designer', 'creative', 'artistic'],
    gamers: ['gaming', 'gamer', 'video game', 'esports'],
    fitness: ['fitness', 'gym', 'workout', 'sports', 'athletic'],
    music: ['music', 'band', 'concert', 'musical', 'sound'],
    nature: ['nature', 'outdoor', 'environment', 'eco', 'green']
  };

  async enhancePrompt(
    originalPrompt: string,
    targetStyle?: CommercialStyle,
    targetCategory?: DesignCategory,
    targetAudience?: TargetAudience
  ): Promise<EnhancementResult> {
    try {
      logger.info('Starting advanced prompt enhancement', { originalPrompt, targetStyle, targetCategory, targetAudience });

      // Analyze the prompt
      const detectedStyle = targetStyle || this.detectStyle(originalPrompt);
      const detectedCategory = targetCategory || this.detectCategory(originalPrompt);
      const detectedAudience = targetAudience || this.detectAudience(originalPrompt);

      // Build enhanced prompt
      const enhancedPrompt = this.buildEnhancedPrompt(
        originalPrompt,
        detectedStyle,
        detectedCategory,
        detectedAudience
      );

      // Calculate confidence
      const confidence = this.calculateConfidence(originalPrompt, enhancedPrompt);

      // Generate marketing tags
      const marketingTags = this.generateMarketingTags(
        originalPrompt,
        detectedStyle,
        detectedCategory,
        detectedAudience
      );

      // For now, return a placeholder image URL
      const imageUrl = `https://via.placeholder.com/512x512/6366f1/ffffff?text=${encodeURIComponent(originalPrompt.slice(0, 20))}`;

      const result: EnhancementResult = {
        prompt: originalPrompt,
        enhancedPrompt,
        imageUrl,
        style: detectedStyle,
        confidence,
        marketingTags
      };

      logger.info('Advanced prompt enhancement complete', { confidence, style: detectedStyle, category: detectedCategory });
      
      return result;
    } catch (error) {
      logger.error('Advanced prompt enhancement failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  private detectStyle(prompt: string): CommercialStyle {
    const lowerPrompt = prompt.toLowerCase();
    
    for (const [style, keywords] of Object.entries(this.styleKeywords)) {
      if (keywords.some(keyword => lowerPrompt.includes(keyword))) {
        return style as CommercialStyle;
      }
    }
    
    return 'modern'; // default
  }

  private detectCategory(prompt: string): DesignCategory {
    const lowerPrompt = prompt.toLowerCase();
    
    for (const [category, keywords] of Object.entries(this.categoryKeywords)) {
      if (keywords.some(keyword => lowerPrompt.includes(keyword))) {
        return category as DesignCategory;
      }
    }
    
    return 'illustrations'; // default
  }

  private detectAudience(prompt: string): TargetAudience {
    const lowerPrompt = prompt.toLowerCase();
    
    for (const [audience, keywords] of Object.entries(this.audienceKeywords)) {
      if (keywords.some(keyword => lowerPrompt.includes(keyword))) {
        return audience as TargetAudience;
      }
    }
    
    return 'general'; // default
  }

  private buildEnhancedPrompt(
    original: string,
    style: CommercialStyle,
    category: DesignCategory,
    audience: TargetAudience
  ): string {
    let enhanced = original;

    // Add style enhancements
    const styleEnhancements = this.getStyleEnhancements(style);
    enhanced += `, ${styleEnhancements}`;

    // Add category-specific enhancements
    const categoryEnhancements = this.getCategoryEnhancements(category);
    enhanced += `, ${categoryEnhancements}`;

    // Add audience-specific enhancements
    const audienceEnhancements = this.getAudienceEnhancements(audience);
    enhanced += `, ${audienceEnhancements}`;

    // Add technical quality improvements
    enhanced += ', high quality, professional design, commercial use, print ready';

    return enhanced;
  }

  private getStyleEnhancements(style: CommercialStyle): string {
    const enhancements: Record<CommercialStyle, string> = {
      minimalist: 'clean lines, white space, simple color palette, elegant simplicity',
      vintage: 'retro colors, aged textures, classic typography, nostalgic feel',
      modern: 'contemporary design, current trends, fresh aesthetics, innovative',
      artistic: 'creative expression, artistic flair, unique composition, expressive',
      bold: 'strong visual impact, high contrast, dramatic colors, eye-catching',
      grunge: 'distressed textures, rough edges, urban aesthetic, alternative style',
      geometric: 'precise shapes, mathematical patterns, structured composition',
      watercolor: 'soft gradients, organic flow, artistic brushstrokes, gentle colors',
      typography: 'beautiful lettering, font hierarchy, text-focused design'
    };

    return enhancements[style];
  }

  private getCategoryEnhancements(category: DesignCategory): string {
    const enhancements: Record<DesignCategory, string> = {
      apparel: 'suitable for clothing, fabric printing, wearable design',
      stickers: 'sticker format, die-cut ready, adhesive application',
      posters: 'poster layout, wall display, large format printing',
      logos: 'brand identity, scalable design, business application',
      illustrations: 'detailed artwork, graphic illustration, visual storytelling',
      patterns: 'repeatable design, seamless pattern, decorative motif',
      quotes: 'typography focus, readable text, inspirational message',
      abstract: 'conceptual design, non-literal interpretation, artistic expression'
    };

    return enhancements[category];
  }

  private getAudienceEnhancements(audience: TargetAudience): string {
    const enhancements: Record<TargetAudience, string> = {
      general: 'broad appeal, universal design, accessible to all',
      teens: 'youthful energy, trendy aesthetics, teen culture',
      adults: 'mature design, sophisticated appeal, adult interests',
      professionals: 'business appropriate, corporate style, professional look',
      creatives: 'artistic community, designer appeal, creative inspiration',
      gamers: 'gaming culture, digital aesthetics, gamer community',
      fitness: 'athletic motivation, sports culture, fitness lifestyle',
      music: 'musical themes, sound visualization, music culture',
      nature: 'natural elements, eco-friendly, outdoor lifestyle'
    };

    return enhancements[audience];
  }

  private calculateConfidence(original: string, enhanced: string): number {
    const originalLength = original.length;
    const enhancedLength = enhanced.length;
    const enhancement = enhancedLength - originalLength;
    
    // Base confidence on enhancement ratio and keyword coverage
    const baseConfidence = Math.min(0.7 + (enhancement / originalLength), 0.95);
    
    return Math.round(baseConfidence * 100) / 100;
  }

  private generateMarketingTags(
    prompt: string,
    style: CommercialStyle,
    category: DesignCategory,
    audience: TargetAudience
  ): string[] {
    const tags: string[] = [];
    
    // Add style tags
    tags.push(style, `${style} design`);
    
    // Add category tags
    tags.push(category, `${category} design`);
    
    // Add audience tags
    tags.push(`for ${audience}`, `${audience} appeal`);
    
    // Add keyword-based tags from prompt
    const words = prompt.toLowerCase().split(/\s+/);
    const relevantWords = words.filter(word => 
      word.length > 3 && 
      !['the', 'and', 'with', 'for', 'are', 'but', 'not'].includes(word)
    );
    
    tags.push(...relevantWords.slice(0, 5));
    
    // Add commercial tags
    tags.push('commercial use', 'print ready', 'high quality');
    
    return [...new Set(tags)]; // Remove duplicates
  }

  // Utility methods
  getAvailableStyles(): CommercialStyle[] {
    return Object.keys(this.styleKeywords) as CommercialStyle[];
  }

  getAvailableCategories(): DesignCategory[] {
    return Object.keys(this.categoryKeywords) as DesignCategory[];
  }

  getAvailableAudiences(): TargetAudience[] {
    return Object.keys(this.audienceKeywords) as TargetAudience[];
  }

  async batchEnhance(prompts: string[]): Promise<EnhancementResult[]> {
    const results: EnhancementResult[] = [];
    
    for (const prompt of prompts) {
      try {
        const result = await this.enhancePrompt(prompt);
        results.push(result);
      } catch (error) {
        logger.error('Batch enhancement failed for prompt', { prompt, error: error instanceof Error ? error.message : 'Unknown error' });
        // Continue with other prompts even if one fails
      }
    }
    
    return results;
  }
}

export const advancedPromptEnhancer = new AdvancedPromptEnhancer();

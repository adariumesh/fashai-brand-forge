import { logger } from '@/utils/logger';

export interface PromptEnhancementResult {
  originalPrompt: string;
  enhancedPrompt: string;
  confidence: number;
  suggestions: string[];
  tags: string[];
  estimatedDifficulty: 'beginner' | 'intermediate' | 'advanced';
  style: string;
  mood: string;
  reasoning?: string;
  technicalParams: {
    aspectRatio: string;
    resolution: string;
    style: string;
    lighting: string;
    composition: string;
  };
}

export interface PromptAnalysis {
  style: string;
  mood: string;
  hasSubject: boolean;
  hasStyle: boolean;
  hasComposition: boolean;
  aspectRatio?: string;
  resolution?: string;
  lighting?: string;
  composition?: string;
  designIntent: string;
  suggestedStyle: string;
  targetAudience: string;
  confidence: number;
  emotionalTone: string;
}

export class AIPromptEngineer {
  private enhancementRules = {
    style: [
      'photorealistic', 'hyperrealistic', 'digital art', 'oil painting',
      'watercolor', 'sketch', 'cartoon', 'anime', 'minimalist', 'abstract'
    ],
    mood: [
      'dramatic', 'serene', 'energetic', 'mysterious', 'vibrant',
      'moody', 'bright', 'dark', 'ethereal', 'bold'
    ],
    technical: [
      'high resolution', '4K', '8K', 'HDR', 'cinematic lighting',
      'professional photography', 'studio lighting', 'natural lighting'
    ],
    composition: [
      'rule of thirds', 'centered composition', 'leading lines',
      'symmetrical', 'asymmetrical', 'close-up', 'wide shot', 'portrait'
    ]
  };

  private successPatterns: Array<{
    originalPrompt: string;
    enhancedPrompt: string;
    successScore: number;
  }> = [];

  async enhancePrompt(originalPrompt: string): Promise<PromptEnhancementResult> {
    logger.info('Starting prompt enhancement', { originalPrompt });

    try {
      // Analyze the original prompt
      const analysis = this.analyzePrompt(originalPrompt);
      
      // Generate enhanced version
      const enhancedPrompt = this.generateEnhancedPrompt(originalPrompt, analysis);
      
      // Calculate confidence score
      const confidence = this.calculateConfidence(originalPrompt, enhancedPrompt);
      
      // Generate suggestions
      const suggestions = this.generateSuggestions(analysis);
      
      // Extract tags
      const tags = this.extractTags(originalPrompt);
      
      const result: PromptEnhancementResult = {
        originalPrompt,
        enhancedPrompt,
        confidence,
        suggestions,
        tags,
        estimatedDifficulty: this.estimateDifficulty(enhancedPrompt),
        style: analysis.style,
        mood: analysis.mood,
        reasoning: `Enhanced based on detected style: ${analysis.style}, mood: ${analysis.mood}`,
        technicalParams: {
          aspectRatio: analysis.aspectRatio || '16:9',
          resolution: analysis.resolution || '4K',
          style: analysis.style,
          lighting: analysis.lighting || 'natural lighting',
          composition: analysis.composition || 'rule of thirds'
        }
      };

      logger.info('Prompt enhancement completed', { 
        confidence: result.confidence,
        enhancedLength: result.enhancedPrompt.length,
        tagsCount: result.tags.length
      });

      return result;
    } catch (error) {
      logger.error('Prompt enhancement failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  public analyzePrompt(prompt: string): PromptAnalysis {
    const lowerPrompt = prompt.toLowerCase();
    
    // Detect style
    const detectedStyle = this.enhancementRules.style.find(style => 
      lowerPrompt.includes(style)
    ) || 'digital art';
    
    // Detect mood
    const detectedMood = this.enhancementRules.mood.find(mood =>
      lowerPrompt.includes(mood)
    ) || 'vibrant';
    
    // Check for technical parameters
    const hasSubject = lowerPrompt.includes('portrait') || lowerPrompt.includes('person') || lowerPrompt.includes('character');
    const hasStyle = this.enhancementRules.style.some(style => lowerPrompt.includes(style));
    const hasComposition = this.enhancementRules.composition.some(comp => lowerPrompt.includes(comp));
    
    // Determine design intent
    const designIntent = this.extractDesignIntent(prompt);
    const suggestedStyle = detectedStyle;
    const targetAudience = this.determineTargetAudience(prompt);
    const emotionalTone = detectedMood;
    
    return {
      style: detectedStyle,
      mood: detectedMood,
      hasSubject,
      hasStyle,
      hasComposition,
      aspectRatio: this.detectAspectRatio(lowerPrompt),
      resolution: this.detectResolution(lowerPrompt),
      lighting: this.detectLighting(lowerPrompt),
      composition: this.detectComposition(lowerPrompt),
      designIntent,
      suggestedStyle,
      targetAudience,
      confidence: 0.8,
      emotionalTone
    };
  }

  public getPatternInsights(prompt: string): string[] {
    const insights: string[] = [];
    
    // Check against successful patterns
    for (const pattern of this.successPatterns) {
      if (this.calculateSimilarity(prompt, pattern.originalPrompt) > 0.7) {
        insights.push(`Similar pattern found with ${Math.round(pattern.successScore * 100)}% success rate`);
      }
    }
    
    return insights;
  }

  public recordSuccess(originalPrompt: string, enhancedPrompt: string, successScore: number): void {
    this.successPatterns.push({
      originalPrompt,
      enhancedPrompt,
      successScore
    });
    
    // Keep only the most recent 100 patterns
    if (this.successPatterns.length > 100) {
      this.successPatterns.shift();
    }
  }

  private extractDesignIntent(prompt: string): string {
    const lowerPrompt = prompt.toLowerCase();
    
    if (lowerPrompt.includes('logo')) return 'branding and identity';
    if (lowerPrompt.includes('poster') || lowerPrompt.includes('banner')) return 'promotional material';
    if (lowerPrompt.includes('t-shirt') || lowerPrompt.includes('shirt')) return 't-shirt design';
    if (lowerPrompt.includes('illustration')) return 'artistic illustration';
    if (lowerPrompt.includes('pattern')) return 'decorative pattern';
    
    return 'creative design';
  }

  private determineTargetAudience(prompt: string): string {
    const lowerPrompt = prompt.toLowerCase();
    
    if (lowerPrompt.includes('kids') || lowerPrompt.includes('children')) return 'children';
    if (lowerPrompt.includes('business') || lowerPrompt.includes('corporate')) return 'professionals';
    if (lowerPrompt.includes('gaming') || lowerPrompt.includes('game')) return 'gamers';
    if (lowerPrompt.includes('art') || lowerPrompt.includes('creative')) return 'art enthusiasts';
    
    return 'general audience';
  }

  private calculateSimilarity(prompt1: string, prompt2: string): number {
    const words1 = prompt1.toLowerCase().split(' ');
    const words2 = prompt2.toLowerCase().split(' ');
    
    const commonWords = words1.filter(word => words2.includes(word));
    return commonWords.length / Math.max(words1.length, words2.length);
  }

  private generateEnhancedPrompt(originalPrompt: string, analysis: PromptAnalysis): string {
    let enhanced = originalPrompt;
    
    // Add style if missing
    if (!analysis.hasStyle) {
      enhanced += `, ${analysis.style}`;
    }
    
    // Add mood enhancement
    enhanced += `, ${analysis.mood}`;
    
    // Add technical parameters
    if (!enhanced.includes('lighting')) {
      enhanced += `, ${analysis.lighting || 'professional lighting'}`;
    }
    
    if (!enhanced.includes('resolution') && !enhanced.includes('4K') && !enhanced.includes('8K')) {
      enhanced += `, ${analysis.resolution || '4K'}`;
    }
    
    // Add composition if missing
    if (!analysis.hasComposition) {
      enhanced += `, ${analysis.composition || 'rule of thirds'}`;
    }
    
    // Add quality enhancers
    enhanced += ', highly detailed, sharp focus, professional quality';
    
    return enhanced;
  }

  private calculateConfidence(original: string, enhanced: string): number {
    const originalWords = original.split(' ').length;
    const enhancedWords = enhanced.split(' ').length;
    
    const enhancement = enhancedWords - originalWords;
    const baseConfidence = Math.min(0.6 + (enhancement * 0.05), 0.95);
    
    return Math.round(baseConfidence * 100);
  }

  private generateSuggestions(analysis: PromptAnalysis): string[] {
    const suggestions: string[] = [];
    
    if (!analysis.hasStyle) {
      suggestions.push('Consider adding a specific art style (e.g., photorealistic, digital art, oil painting)');
    }
    
    if (!analysis.hasComposition) {
      suggestions.push('Add composition guidelines (e.g., rule of thirds, centered, close-up)');
    }
    
    suggestions.push('Consider adding lighting specifications (e.g., cinematic lighting, natural light)');
    suggestions.push('Add quality enhancers (e.g., highly detailed, sharp focus, professional quality)');
    
    return suggestions;
  }

  private extractTags(prompt: string): string[] {
    const words = prompt.toLowerCase().split(/\s+/);
    const tags: string[] = [];
    
    // Extract relevant keywords as tags
    const relevantWords = words.filter(word => 
      word.length > 3 && 
      !['the', 'and', 'with', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'her', 'was', 'one', 'our', 'had', 'but', 'not', 'what', 'all', 'were', 'they', 'would', 'have', 'been', 'this', 'that', 'from', 'will', 'more', 'than', 'into', 'very', 'like', 'some', 'time', 'could', 'make', 'take', 'use', 'work', 'way', 'think', 'well', 'good', 'new', 'first', 'last', 'long', 'great', 'little', 'own', 'other', 'old', 'right', 'big', 'high', 'different', 'small', 'large', 'next', 'early', 'young', 'important', 'few', 'public', 'bad', 'same', 'able'].includes(word)
    );
    
    tags.push(...relevantWords.slice(0, 8));
    
    return tags;
  }

  private estimateDifficulty(prompt: string): 'beginner' | 'intermediate' | 'advanced' {
    const complexityIndicators = ['hyperrealistic', 'photorealistic', 'intricate', 'detailed', 'complex', 'professional'];
    const hasComplexity = complexityIndicators.some(indicator => 
      prompt.toLowerCase().includes(indicator)
    );
    
    if (hasComplexity) {
      return 'advanced';
    }
    
    const words = prompt.split(' ').length;
    return words > 15 ? 'intermediate' : 'beginner';
  }

  private detectAspectRatio(prompt: string): string {
    if (prompt.includes('portrait')) return '9:16';
    if (prompt.includes('landscape')) return '16:9';
    if (prompt.includes('square')) return '1:1';
    return '16:9';
  }

  private detectResolution(prompt: string): string {
    if (prompt.includes('8k')) return '8K';
    if (prompt.includes('4k')) return '4K';
    if (prompt.includes('hd')) return 'HD';
    return '4K';
  }

  private detectLighting(prompt: string): string {
    if (prompt.includes('cinematic')) return 'cinematic lighting';
    if (prompt.includes('natural')) return 'natural lighting';
    if (prompt.includes('studio')) return 'studio lighting';
    if (prompt.includes('dramatic')) return 'dramatic lighting';
    return 'professional lighting';
  }

  private detectComposition(prompt: string): string {
    if (prompt.includes('close-up')) return 'close-up';
    if (prompt.includes('wide shot')) return 'wide shot';
    if (prompt.includes('portrait')) return 'portrait composition';
    if (prompt.includes('centered')) return 'centered composition';
    return 'rule of thirds';
  }
}

export const aiPromptEngineer = new AIPromptEngineer();

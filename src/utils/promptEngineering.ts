// PHASE 1: AI service router removed - using simplified request interface

export interface PromptConfig {
  userPrompt: string;
  style?: 'minimalist' | 'vintage' | 'modern' | 'artistic' | 'bold' | 'professional' | 'playful';
  category?: 'text' | 'graphic' | 'illustration' | 'logo' | 'pattern' | 'abstract' | 'character';
  colors?: string[];
  mood?: 'professional' | 'casual' | 'edgy' | 'playful' | 'elegant' | 'energetic' | 'calm';
  complexity?: 'simple' | 'medium' | 'complex';
  printQuality?: 'draft' | 'standard' | 'premium';
  targetAudience?: 'kids' | 'teens' | 'adults' | 'seniors' | 'corporate' | 'general';
}

export interface EnhancedPromptResult {
  enhancedPrompt: string;
  negativePrompt: string;
  technicalSpecs: string;
  qualityModifiers: string[];
  estimatedComplexity: 'simple' | 'medium' | 'complex';
  recommendedService: 'quick' | 'dalle3' | 'premium';
}

export class AdvancedPromptEngine {
  
  /**
   * Enhanced prompt engineering for t-shirt designs
   */
  static enhanceForTShirtDesign(config: PromptConfig): EnhancedPromptResult {
    const {
      userPrompt,
      style = 'modern',
      category = 'graphic',
      colors,
      mood = 'casual',
      complexity = 'medium',
      printQuality = 'standard',
      targetAudience = 'general'
    } = config;

    // Analyze complexity
    const estimatedComplexity = AdvancedPromptEngine.analyzeComplexity(config);
    
    // Build enhanced prompt sections
    const basePrompt = AdvancedPromptEngine.buildBasePrompt(userPrompt, style, category);
    const qualitySpecs = AdvancedPromptEngine.buildQualitySpecs(printQuality, estimatedComplexity);
    const styleModifiers = AdvancedPromptEngine.buildStyleModifiers(style, mood, targetAudience);
    const colorGuidance = AdvancedPromptEngine.buildColorGuidance(colors);
    const technicalReqs = AdvancedPromptEngine.buildTechnicalRequirements();
    
    // Negative prompt for better quality
    const negativePrompt = AdvancedPromptEngine.buildNegativePrompt();
    
    // Quality modifiers based on service capability
    const qualityModifiers = AdvancedPromptEngine.buildQualityModifiers(estimatedComplexity, printQuality);
    
    // Recommend optimal service
    const recommendedService = AdvancedPromptEngine.recommendService(estimatedComplexity, printQuality);

    const enhancedPrompt = `
${basePrompt}

DESIGN SPECIFICATIONS:
${qualitySpecs}

STYLE & MOOD:
${styleModifiers}

COLOR GUIDANCE:
${colorGuidance}

TECHNICAL REQUIREMENTS:
${technicalReqs}

QUALITY STANDARDS:
${qualityModifiers.join(', ')}
    `.trim();

    return {
      enhancedPrompt,
      negativePrompt,
      technicalSpecs: technicalReqs,
      qualityModifiers,
      estimatedComplexity,
      recommendedService
    };
  }

  /**
   * Analyze prompt complexity for service routing
   */
  private static analyzeComplexity(config: PromptConfig): 'simple' | 'medium' | 'complex' {
    let complexityScore = 0;
    
    // Text complexity
    if (config.userPrompt.length > 100) complexityScore += 1;
    if (config.userPrompt.includes('detailed') || config.userPrompt.includes('intricate')) complexityScore += 2;
    if (config.userPrompt.includes('realistic') || config.userPrompt.includes('photorealistic')) complexityScore += 2;
    
    // Style complexity
    if (config.style === 'artistic' || config.style === 'professional') complexityScore += 2;
    if (config.style === 'vintage') complexityScore += 1;
    
    // Category complexity
    if (config.category === 'illustration' || config.category === 'character') complexityScore += 2;
    if (config.category === 'logo' || config.category === 'pattern') complexityScore += 1;
    
    // Color complexity
    if (config.colors && config.colors.length > 3) complexityScore += 1;
    
    // Quality complexity
    if (config.printQuality === 'premium') complexityScore += 2;
    
    if (complexityScore >= 6) return 'complex';
    if (complexityScore >= 3) return 'medium';
    return 'simple';
  }

  /**
   * Build the base prompt with user intent
   */
  private static buildBasePrompt(userPrompt: string, style: string, category: string): string {
    return `Create a ${style} ${category} design for a t-shirt: ${userPrompt}

CRITICAL: This is a print-on-demand t-shirt design that MUST be completely isolated on a transparent background.`;
  }

  /**
   * Build quality specifications
   */
  private static buildQualitySpecs(printQuality: string, complexity: string): string {
    const baseSpecs = [
      "completely transparent background",
      "no background elements",
      "isolated design only",
      "print-ready format"
    ];

    const qualitySpecs = {
      draft: ["suitable for mockups", "good contrast", "readable elements"],
      standard: ["commercial quality", "300 DPI ready", "scalable design", "color separation optimized"],
      premium: ["ultra high quality", "4K resolution ready", "professional print standards", "museum quality artwork", "perfect edge definition"]
    };

    const complexitySpecs = {
      simple: ["clean composition", "bold elements", "easy to reproduce"],
      medium: ["balanced detail level", "clear focal points", "optimized for printing"],
      complex: ["intricate details maintained", "multi-layer composition", "professional execution"]
    };

    return [
      ...baseSpecs,
      ...qualitySpecs[printQuality as keyof typeof qualitySpecs],
      ...complexitySpecs[complexity as keyof typeof complexitySpecs]
    ].join(', ');
  }

  /**
   * Build style and mood modifiers
   */
  private static buildStyleModifiers(style: string, mood: string, audience: string): string {
    const styleGuides = {
      minimalist: "clean lines, minimal elements, lots of white space, modern typography",
      vintage: "retro aesthetics, aged textures, classic color schemes, nostalgic appeal",
      modern: "contemporary design, sharp edges, current trends, sophisticated look",
      artistic: "creative expression, unique style, artistic flair, original composition",
      bold: "strong visual impact, thick lines, high contrast, attention-grabbing",
      professional: "corporate appropriate, refined, sophisticated, business-ready",
      playful: "fun elements, energetic composition, engaging design, creative freedom"
    };

    const moodGuides = {
      professional: "sophisticated, refined, business-appropriate",
      casual: "relaxed, everyday wear, approachable",
      edgy: "rebellious, alternative, street-style, bold attitude",
      playful: "fun, energetic, youthful, engaging",
      elegant: "refined, upscale, premium, tasteful",
      energetic: "dynamic, vibrant, active, motivating",
      calm: "peaceful, serene, balanced, zen-like"
    };

    const audienceGuides = {
      kids: "child-friendly, bright colors, simple shapes, fun characters",
      teens: "trendy, current culture, bold graphics, social media worthy",
      adults: "mature themes, sophisticated design, lifestyle relevant",
      seniors: "clear, readable, classic appeal, respectful themes",
      corporate: "professional, brand-appropriate, business-suitable",
      general: "universal appeal, broadly acceptable, mass market friendly"
    };

    return [
      styleGuides[style as keyof typeof styleGuides] || "modern aesthetic",
      moodGuides[mood as keyof typeof moodGuides] || "casual appeal",
      audienceGuides[audience as keyof typeof audienceGuides] || "general appeal"
    ].join(', ');
  }

  /**
   * Build color guidance
   */
  private static buildColorGuidance(colors?: string[]): string {
    if (colors && colors.length > 0) {
      return `primary colors: ${colors.join(', ')}, harmonious color palette, print-optimized color selection`;
    }
    
    return "optimized color palette for screen printing (maximum 4-5 colors), high contrast ratios, vibrant but printable colors";
  }

  /**
   * Build technical requirements
   */
  private static buildTechnicalRequirements(): string {
    return [
      "PNG format with full alpha transparency",
      "minimum 3000x3000 pixels",
      "vector-style clarity",
      "centered composition",
      "scalable from small to XXXL sizes",
      "no background imagery or textures",
      "clean cutout style",
      "commercially viable design"
    ].join(', ');
  }

  /**
   * Build negative prompt to avoid unwanted elements
   */
  private static buildNegativePrompt(): string {
    return [
      "background imagery",
      "background textures",
      "background colors",
      "photographic backgrounds",
      "scenery",
      "landscapes",
      "people in background",
      "multiple design elements scattered",
      "text overlapping main design",
      "poor quality",
      "blurry",
      "pixelated",
      "low resolution",
      "copyright material",
      "trademarked content"
    ].join(', ');
  }

  /**
   * Build quality modifiers
   */
  private static buildQualityModifiers(complexity: string, printQuality: string): string[] {
    const baseModifiers = ["professional quality", "commercial grade", "print-ready"];
    
    const complexityModifiers = {
      simple: ["clean execution", "bold clarity"],
      medium: ["detailed precision", "balanced composition"],
      complex: ["intricate craftsmanship", "masterful execution", "ultra-detailed"]
    };

    const qualityModifiers = {
      draft: ["mockup quality"],
      standard: ["commercial printing standard", "high definition"],
      premium: ["ultra high quality", "museum grade", "perfect execution", "flawless details"]
    };

    return [
      ...baseModifiers,
      ...complexityModifiers[complexity as keyof typeof complexityModifiers],
      ...qualityModifiers[printQuality as keyof typeof qualityModifiers]
    ];
  }

  /**
   * Recommend optimal AI service
   */
  private static recommendService(complexity: string, printQuality: string): 'quick' | 'dalle3' | 'premium' {
    if (printQuality === 'premium' || complexity === 'complex') {
      return 'dalle3';
    }
    if (complexity === 'medium' || printQuality === 'standard') {
      return 'dalle3';
    }
    return 'quick';
  }

  /**
   * Smart prompt analysis from user input
   */
  static analyzeUserPrompt(userPrompt: string): Partial<PromptConfig> {
    const lower = userPrompt.toLowerCase();
    const analysis: Partial<PromptConfig> = {};

    // Detect style
    if (lower.includes('minimal') || lower.includes('simple') || lower.includes('clean')) {
      analysis.style = 'minimalist';
    } else if (lower.includes('vintage') || lower.includes('retro') || lower.includes('classic')) {
      analysis.style = 'vintage';
    } else if (lower.includes('artistic') || lower.includes('creative') || lower.includes('art')) {
      analysis.style = 'artistic';
    } else if (lower.includes('bold') || lower.includes('strong') || lower.includes('impact')) {
      analysis.style = 'bold';
    } else if (lower.includes('professional') || lower.includes('corporate')) {
      analysis.style = 'professional';
    } else if (lower.includes('fun') || lower.includes('playful') || lower.includes('cute')) {
      analysis.style = 'playful';
    }

    // Detect category
    if (lower.includes('text') || lower.includes('quote') || lower.includes('saying') || lower.includes('typography')) {
      analysis.category = 'text';
    } else if (lower.includes('logo') || lower.includes('brand')) {
      analysis.category = 'logo';
    } else if (lower.includes('pattern') || lower.includes('repeat')) {
      analysis.category = 'pattern';
    } else if (lower.includes('illustration') || lower.includes('drawing')) {
      analysis.category = 'illustration';
    } else if (lower.includes('character') || lower.includes('mascot')) {
      analysis.category = 'character';
    } else if (lower.includes('abstract')) {
      analysis.category = 'abstract';
    }

    // Detect mood
    if (lower.includes('professional') || lower.includes('business')) {
      analysis.mood = 'professional';
    } else if (lower.includes('edgy') || lower.includes('rebel') || lower.includes('punk')) {
      analysis.mood = 'edgy';
    } else if (lower.includes('fun') || lower.includes('playful')) {
      analysis.mood = 'playful';
    } else if (lower.includes('elegant') || lower.includes('luxury')) {
      analysis.mood = 'elegant';
    } else if (lower.includes('energetic') || lower.includes('dynamic')) {
      analysis.mood = 'energetic';
    } else if (lower.includes('calm') || lower.includes('peaceful')) {
      analysis.mood = 'calm';
    }

    // Detect target audience
    if (lower.includes('kid') || lower.includes('child')) {
      analysis.targetAudience = 'kids';
    } else if (lower.includes('teen') || lower.includes('young')) {
      analysis.targetAudience = 'teens';
    } else if (lower.includes('corporate') || lower.includes('business')) {
      analysis.targetAudience = 'corporate';
    }

    // Detect complexity indicators
    if (lower.includes('detailed') || lower.includes('complex') || lower.includes('intricate')) {
      analysis.complexity = 'complex';
    } else if (lower.includes('simple') || lower.includes('minimal')) {
      analysis.complexity = 'simple';
    }

    // Detect quality requirements
    if (lower.includes('premium') || lower.includes('high quality') || lower.includes('professional')) {
      analysis.printQuality = 'premium';
    } else if (lower.includes('draft') || lower.includes('quick')) {
      analysis.printQuality = 'draft';
    }

    // Extract colors
    const colorWords = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'black', 'white', 'gray', 'brown', 'gold', 'silver'];
    const mentionedColors = colorWords.filter(color => lower.includes(color));
    if (mentionedColors.length > 0) {
      analysis.colors = mentionedColors;
    }

    return analysis;
  }

  /**
   * Build simplified AI request parameters for Phase 1
   */
  static buildAIRequest(promptConfig: PromptConfig): Partial<Record<string, any>> {
    const analysis = AdvancedPromptEngine.analyzeComplexity(promptConfig);
    const quality = promptConfig.printQuality === 'premium' ? 9 : 
                   promptConfig.printQuality === 'standard' ? 8 : 7;

    return {
      type: 'text-to-image',
      complexity: analysis,
      priority: promptConfig.printQuality === 'premium' ? 'high' : 'normal',
      qualityRequirement: quality
    };
  }
}

// Export convenience functions
export const PromptEngineering = {
  enhance: AdvancedPromptEngine.enhanceForTShirtDesign,
  analyze: AdvancedPromptEngine.analyzeUserPrompt,
  buildAIRequest: AdvancedPromptEngine.buildAIRequest
};

export default AdvancedPromptEngine;
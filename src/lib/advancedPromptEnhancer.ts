// Advanced Prompt Enhancement System for Beautiful, Viral-Worthy Designs
// Transforms simple user prompts into sophisticated commercial art prompts

export interface PromptEnhancementConfig {
  userPrompt: string
  style?: CommercialStyle
  category?: DesignCategory
  target?: TargetAudience
  viralBoost?: boolean
  qualityLevel?: 'standard' | 'premium' | 'ultra'
}

export type CommercialStyle = 
  | 'photorealistic' | 'digital-art' | 'anime-pop' | 'street-art'
  | 'minimalist-luxury' | 'vintage-retro' | 'cyberpunk-neon' 
  | 'watercolor-artistic' | 'vector-clean' | 'grunge-edgy'
  | 'fantasy-mystical' | 'geometric-modern' | 'hand-drawn-organic'
  | 'pop-art-bold' | 'gothic-dark' | 'synthwave-80s'

export type DesignCategory = 
  | 'animals' | 'nature' | 'abstract' | 'typography' | 'characters'
  | 'vehicles' | 'food' | 'sports' | 'music' | 'gaming'
  | 'spiritual' | 'motivational' | 'humor' | 'vintage' | 'tech'

export type TargetAudience = 
  | 'gen-z' | 'millennials' | 'gen-x' | 'teens' | 'adults'
  | 'gamers' | 'artists' | 'professionals' | 'fitness' | 'parents'

export interface EnhancementResult {
  enhancedPrompt: string
  negativePrompt: string
  suggestedParams: {
    size: '1024x1024' | '1024x1792' | '1792x1024'
    quality: 'standard' | 'hd'
    style: 'vivid' | 'natural'
  }
  confidenceScore: number
  marketingTags: string[]
}

class AdvancedPromptEnhancer {
  
  // Quality and appeal enhancers based on successful commercial designs
  private readonly QUALITY_ENHANCERS = {
    visual: [
      'masterpiece', 'award-winning design', 'trending on ArtStation',
      'ultra-detailed', '8K quality', 'professional illustration',
      'stunning visual', 'breathtaking artwork', 'eye-catching design',
      'premium quality', 'gallery-worthy', 'viral-ready'
    ],
    lighting: [
      'cinematic lighting', 'dramatic shadows', 'golden hour lighting',
      'studio lighting', 'perfect illumination', 'atmospheric lighting',
      'soft natural light', 'rim lighting', 'volumetric lighting'
    ],
    composition: [
      'perfect composition', 'balanced design', 'dynamic pose',
      'powerful visual impact', 'striking composition', 'artistic layout',
      'rule of thirds', 'centered composition', 'creative framing'
    ],
    technical: [
      'sharp focus', 'crisp details', 'perfect clarity',
      'high contrast', 'vibrant colors', 'rich saturation',
      'color graded', 'professional color palette', 'visual excellence'
    ]
  }

  // Commercial appeal modifiers for viral potential
  private readonly COMMERCIAL_ENHANCERS = {
    viral: [
      'trending design', 'social media ready', 'Instagram-worthy',
      'shareable content', 'viral potential', 'meme-ready',
      'culturally relevant', 'zeitgeist capture'
    ],
    premium: [
      'luxury aesthetic', 'high-end design', 'designer quality',
      'premium feel', 'boutique style', 'exclusive look',
      'sophisticated appeal', 'upscale vibe'
    ],
    emotion: [
      'emotionally compelling', 'heartwarming', 'inspiring',
      'powerful message', 'mood-boosting', 'feel-good vibes',
      'positive energy', 'uplifting spirit', 'joyful expression'
    ],
    engagement: [
      'conversation starter', 'attention-grabbing', 'memorable design',
      'iconic imagery', 'instantly recognizable', 'brand-worthy',
      'statement piece', 'bold expression'
    ]
  }

  // Style-specific enhancement templates
  private readonly STYLE_TEMPLATES = {
    'photorealistic': {
      prefix: 'Photorealistic, hyperdetailed',
      modifiers: ['professional photography', 'DSLR quality', 'realistic textures', 'natural lighting'],
      technical: ['shallow depth of field', 'bokeh effect', 'crisp focus']
    },
    'digital-art': {
      prefix: 'Digital artwork, concept art style',
      modifiers: ['digital painting', 'brush strokes', 'artistic rendering', 'creative interpretation'],
      technical: ['detailed illustration', 'artistic composition', 'digital mastery']
    },
    'anime-pop': {
      prefix: 'Anime style, vibrant pop art',
      modifiers: ['Japanese animation style', 'bright colors', 'expressive features', 'dynamic energy'],
      technical: ['cel shading', 'clean lineart', 'manga influence']
    },
    'street-art': {
      prefix: 'Urban street art, graffiti style',
      modifiers: ['spray paint effect', 'urban culture', 'rebellious spirit', 'raw energy'],
      technical: ['textured surfaces', 'bold contrasts', 'street aesthetic']
    },
    'minimalist-luxury': {
      prefix: 'Minimalist luxury design',
      modifiers: ['clean elegance', 'sophisticated simplicity', 'premium materials', 'refined aesthetic'],
      technical: ['negative space', 'subtle details', 'perfect balance']
    },
    'vintage-retro': {
      prefix: 'Vintage retro style',
      modifiers: ['70s 80s aesthetic', 'nostalgic feel', 'classic design', 'timeless appeal'],
      technical: ['aged textures', 'retro color palette', 'vintage typography']
    },
    'cyberpunk-neon': {
      prefix: 'Cyberpunk neon aesthetic',
      modifiers: ['futuristic design', 'glowing neon', 'tech noir', 'sci-fi elements'],
      technical: ['neon lighting', 'digital effects', 'futuristic composition']
    },
    'watercolor-artistic': {
      prefix: 'Watercolor artistic style',
      modifiers: ['flowing paint', 'organic textures', 'soft edges', 'artistic expression'],
      technical: ['paint bleeds', 'color mixing', 'artistic medium']
    },
    'vector-clean': {
      prefix: 'Vector art, clean geometric style',
      modifiers: ['geometric shapes', 'clean lines', 'modern design', 'scalable graphics'],
      technical: ['vector graphics', 'precise geometry', 'flat design']
    },
    'grunge-edgy': {
      prefix: 'Grunge edgy style',
      modifiers: ['distressed textures', 'rebellious attitude', 'alternative culture', 'raw expression'],
      technical: ['rough textures', 'worn effects', 'gritty aesthetic']
    },
    'fantasy-mystical': {
      prefix: 'Fantasy mystical artwork',
      modifiers: ['magical elements', 'enchanted atmosphere', 'mythical creatures', 'otherworldly beauty'],
      technical: ['magical lighting', 'fantasy composition', 'mystical effects']
    },
    'geometric-modern': {
      prefix: 'Modern geometric design',
      modifiers: ['contemporary style', 'abstract shapes', 'architectural influence', 'structural beauty'],
      technical: ['geometric precision', 'modern aesthetics', 'clean geometry']
    },
    'hand-drawn-organic': {
      prefix: 'Hand-drawn organic illustration',
      modifiers: ['natural sketching', 'artistic imperfections', 'human touch', 'organic flow'],
      technical: ['hand-drawn quality', 'sketch aesthetics', 'artistic lines']
    },
    'pop-art-bold': {
      prefix: 'Pop art, bold colors',
      modifiers: ['Andy Warhol style', 'bold contrasts', 'iconic imagery', 'mass culture'],
      technical: ['screen print effect', 'bold graphics', 'pop culture']
    },
    'gothic-dark': {
      prefix: 'Gothic dark aesthetic',
      modifiers: ['medieval influence', 'dark romance', 'ornate details', 'mysterious atmosphere'],
      technical: ['dark tones', 'gothic elements', 'dramatic contrasts']
    },
    'synthwave-80s': {
      prefix: 'Synthwave 80s retro-futuristic',
      modifiers: ['neon grids', 'retro-futuristic', 'Miami Vice aesthetic', 'electronic music culture'],
      technical: ['neon glow', 'gradient effects', '80s nostalgia']
    }
  }

  // Category-specific enhancements for better results
  private readonly CATEGORY_ENHANCERS = {
    animals: {
      descriptors: ['majestic', 'expressive eyes', 'natural habitat', 'wildlife photography'],
      technical: ['fur/feather texture', 'animal anatomy', 'natural pose']
    },
    nature: {
      descriptors: ['breathtaking landscape', 'natural beauty', 'environmental harmony', 'scenic vista'],
      technical: ['natural lighting', 'organic composition', 'environmental details']
    },
    abstract: {
      descriptors: ['flowing forms', 'creative interpretation', 'artistic expression', 'visual metaphor'],
      technical: ['abstract composition', 'color harmony', 'form and space']
    },
    typography: {
      descriptors: ['impactful lettering', 'readable design', 'typographic hierarchy', 'visual communication'],
      technical: ['font selection', 'letter spacing', 'text layout']
    },
    characters: {
      descriptors: ['character design', 'personality expression', 'memorable features', 'emotional connection'],
      technical: ['character anatomy', 'facial expressions', 'pose and gesture']
    },
    vehicles: {
      descriptors: ['sleek design', 'mechanical precision', 'speed and power', 'engineering beauty'],
      technical: ['mechanical details', 'reflective surfaces', 'dynamic angles']
    },
    food: {
      descriptors: ['appetizing presentation', 'fresh ingredients', 'culinary artistry', 'mouth-watering'],
      technical: ['food photography', 'texture details', 'appetizing lighting']
    },
    sports: {
      descriptors: ['athletic performance', 'dynamic action', 'competitive spirit', 'physical excellence'],
      technical: ['motion capture', 'action pose', 'sports equipment']
    },
    music: {
      descriptors: ['rhythmic energy', 'musical expression', 'sound visualization', 'artistic performance'],
      technical: ['musical instruments', 'performance lighting', 'concert atmosphere']
    },
    gaming: {
      descriptors: ['game-ready design', 'interactive elements', 'player engagement', 'digital culture'],
      technical: ['gaming aesthetics', 'UI elements', 'interactive design']
    },
    spiritual: {
      descriptors: ['peaceful energy', 'spiritual symbolism', 'inner harmony', 'transcendent beauty'],
      technical: ['symbolic elements', 'meditative composition', 'spiritual lighting']
    },
    motivational: {
      descriptors: ['inspiring message', 'empowering energy', 'success mindset', 'achievement focus'],
      technical: ['motivational typography', 'uplifting composition', 'success imagery']
    },
    humor: {
      descriptors: ['comedic timing', 'playful expression', 'witty concept', 'smile-inducing'],
      technical: ['cartoon style', 'exaggerated features', 'humorous composition']
    },
    vintage: {
      descriptors: ['nostalgic charm', 'classic appeal', 'timeless design', 'heritage style'],
      technical: ['aged effects', 'vintage color palette', 'retro styling']
    },
    tech: {
      descriptors: ['cutting-edge design', 'innovation showcase', 'digital excellence', 'future-ready'],
      technical: ['tech aesthetics', 'digital interfaces', 'modern technology']
    }
  }

  // Audience-specific targeting for better commercial appeal
  private readonly AUDIENCE_TARGETING = {
    'gen-z': {
      keywords: ['trendy', 'viral', 'aesthetic', 'social media ready', 'TikTok worthy'],
      styles: ['anime-pop', 'street-art', 'cyberpunk-neon', 'minimalist-luxury']
    },
    'millennials': {
      keywords: ['nostalgic', 'authentic', 'mindful', 'sustainable', 'craft-inspired'],
      styles: ['vintage-retro', 'hand-drawn-organic', 'watercolor-artistic', 'minimalist-luxury']
    },
    'gen-x': {
      keywords: ['classic', 'quality-focused', 'sophisticated', 'timeless', 'professional'],
      styles: ['vintage-retro', 'minimalist-luxury', 'photorealistic', 'geometric-modern']
    },
    'teens': {
      keywords: ['cool', 'edgy', 'fun', 'expressive', 'rebellious'],
      styles: ['anime-pop', 'street-art', 'grunge-edgy', 'pop-art-bold']
    },
    'adults': {
      keywords: ['refined', 'elegant', 'mature', 'sophisticated', 'premium'],
      styles: ['minimalist-luxury', 'photorealistic', 'geometric-modern', 'digital-art']
    },
    'gamers': {
      keywords: ['epic', 'legendary', 'power-up', 'achievement', 'boss-level'],
      styles: ['cyberpunk-neon', 'fantasy-mystical', 'anime-pop', 'digital-art']
    },
    'artists': {
      keywords: ['creative', 'innovative', 'expressive', 'artistic', 'inspiring'],
      styles: ['watercolor-artistic', 'hand-drawn-organic', 'digital-art', 'abstract']
    },
    'professionals': {
      keywords: ['polished', 'executive', 'corporate-ready', 'success-minded', 'leadership'],
      styles: ['minimalist-luxury', 'geometric-modern', 'photorealistic', 'vector-clean']
    },
    'fitness': {
      keywords: ['strong', 'powerful', 'motivational', 'energy', 'performance'],
      styles: ['geometric-modern', 'photorealistic', 'minimalist-luxury', 'street-art']
    },
    'parents': {
      keywords: ['wholesome', 'family-friendly', 'heartwarming', 'caring', 'nurturing'],
      styles: ['hand-drawn-organic', 'watercolor-artistic', 'photorealistic', 'minimalist-luxury']
    }
  }

  /**
   * Main enhancement function - transforms simple prompts into commercial masterpieces
   */
  enhancePrompt(config: PromptEnhancementConfig): EnhancementResult {
    const {
      userPrompt,
      style = 'digital-art',
      category,
      target = 'millennials',
      viralBoost = true,
      qualityLevel = 'premium'
    } = config

    // Analyze user prompt for automatic enhancement
    const analysis = this.analyzePrompt(userPrompt)
    const detectedCategory = category || analysis.category
    const detectedStyle = style || analysis.suggestedStyle

    // Build enhanced prompt components
    const components = this.buildPromptComponents({
      userPrompt,
      style: detectedStyle,
      category: detectedCategory,
      target,
      viralBoost,
      qualityLevel,
      analysis
    })

    // Construct final enhanced prompt
    const enhancedPrompt = this.assemblePrompt(components)
    
    // Generate negative prompt for quality
    const negativePrompt = this.generateNegativePrompt(detectedStyle, detectedCategory)
    
    // Suggest optimal parameters
    const suggestedParams = this.getSuggestedParameters(detectedStyle, detectedCategory)
    
    // Calculate confidence score
    const confidenceScore = this.calculateConfidenceScore(analysis, components)
    
    // Generate marketing tags
    const marketingTags = this.generateMarketingTags(detectedStyle, detectedCategory, target)

    return {
      enhancedPrompt,
      negativePrompt,
      suggestedParams,
      confidenceScore,
      marketingTags
    }
  }

  /**
   * Analyze user prompt to understand intent and suggest enhancements
   */
  private analyzePrompt(prompt: string): {
    category: DesignCategory
    suggestedStyle: CommercialStyle
    keywords: string[]
    complexity: 'simple' | 'moderate' | 'complex'
    sentiment: 'positive' | 'neutral' | 'edgy'
  } {
    const lowerPrompt = prompt.toLowerCase()
    
    // Detect category
    let category: DesignCategory = 'abstract'
    for (const [cat, enhancer] of Object.entries(this.CATEGORY_ENHANCERS)) {
      if (enhancer.descriptors.some(desc => lowerPrompt.includes(desc.toLowerCase())) ||
          lowerPrompt.includes(cat)) {
        category = cat as DesignCategory
        break
      }
    }

    // Animal detection
    const animals = ['cat', 'dog', 'lion', 'eagle', 'wolf', 'dragon', 'tiger', 'bear', 'elephant', 'bird']
    if (animals.some(animal => lowerPrompt.includes(animal))) {
      category = 'animals'
    }

    // Nature detection
    const nature = ['mountain', 'forest', 'ocean', 'sunset', 'tree', 'flower', 'landscape', 'sky']
    if (nature.some(word => lowerPrompt.includes(word))) {
      category = 'nature'
    }

    // Suggest style based on content
    let suggestedStyle: CommercialStyle = 'digital-art'
    if (lowerPrompt.includes('cartoon') || lowerPrompt.includes('anime')) {
      suggestedStyle = 'anime-pop'
    } else if (lowerPrompt.includes('photo') || lowerPrompt.includes('realistic')) {
      suggestedStyle = 'photorealistic'
    } else if (lowerPrompt.includes('minimal') || lowerPrompt.includes('simple')) {
      suggestedStyle = 'minimalist-luxury'
    } else if (lowerPrompt.includes('street') || lowerPrompt.includes('urban')) {
      suggestedStyle = 'street-art'
    } else if (lowerPrompt.includes('vintage') || lowerPrompt.includes('retro')) {
      suggestedStyle = 'vintage-retro'
    }

    // Extract keywords
    const keywords = prompt.split(' ').filter(word => word.length > 2)

    // Determine complexity
    const complexity = prompt.split(' ').length > 8 ? 'complex' : 
                      prompt.split(' ').length > 4 ? 'moderate' : 'simple'

    // Determine sentiment
    const positiveWords = ['beautiful', 'amazing', 'awesome', 'cool', 'love', 'happy', 'bright']
    const edgyWords = ['dark', 'scary', 'evil', 'death', 'gothic', 'grunge', 'rebel']
    
    let sentiment: 'positive' | 'neutral' | 'edgy' = 'neutral'
    if (positiveWords.some(word => lowerPrompt.includes(word))) {
      sentiment = 'positive'
    } else if (edgyWords.some(word => lowerPrompt.includes(word))) {
      sentiment = 'edgy'
    }

    return {
      category,
      suggestedStyle,
      keywords,
      complexity,
      sentiment
    }
  }

  /**
   * Build comprehensive prompt components
   */
  private buildPromptComponents(params: {
    userPrompt: string
    style: CommercialStyle
    category: DesignCategory
    target: TargetAudience
    viralBoost: boolean
    qualityLevel: 'standard' | 'premium' | 'ultra'
    analysis: any
  }) {
    const {
      userPrompt,
      style,
      category,
      target,
      viralBoost,
      qualityLevel,
      analysis
    } = params

    const styleTemplate = this.STYLE_TEMPLATES[style]
    const categoryEnhancer = this.CATEGORY_ENHANCERS[category]
    const targetingInfo = this.AUDIENCE_TARGETING[target]

    return {
      coreSubject: userPrompt,
      stylePrefix: styleTemplate.prefix,
      styleModifiers: styleTemplate.modifiers,
      categoryDescriptors: categoryEnhancer.descriptors,
      technicalSpecs: styleTemplate.technical.concat(categoryEnhancer.technical),
      qualityEnhancers: this.selectQualityEnhancers(qualityLevel),
      commercialBoosts: viralBoost ? this.selectCommercialEnhancers(target) : [],
      audienceKeywords: targetingInfo.keywords,
      tShirtOptimization: this.getTShirtOptimization()
    }
  }

  /**
   * Select appropriate quality enhancers based on level
   */
  private selectQualityEnhancers(level: 'standard' | 'premium' | 'ultra'): string[] {
    const counts = { standard: 2, premium: 4, ultra: 6 }
    const count = counts[level]
    
    const allEnhancers = [
      ...this.QUALITY_ENHANCERS.visual.slice(0, Math.ceil(count/2)),
      ...this.QUALITY_ENHANCERS.lighting.slice(0, 1),
      ...this.QUALITY_ENHANCERS.composition.slice(0, 1),
      ...this.QUALITY_ENHANCERS.technical.slice(0, Math.floor(count/2))
    ]
    
    return allEnhancers.slice(0, count)
  }

  /**
   * Select commercial enhancers for viral potential
   */
  private selectCommercialEnhancers(target: TargetAudience): string[] {
    const isYounger = ['gen-z', 'teens', 'gamers'].includes(target)
    const isProfessional = ['professionals', 'adults'].includes(target)
    
    if (isYounger) {
      return [
        ...this.COMMERCIAL_ENHANCERS.viral.slice(0, 2),
        ...this.COMMERCIAL_ENHANCERS.engagement.slice(0, 1)
      ]
    } else if (isProfessional) {
      return [
        ...this.COMMERCIAL_ENHANCERS.premium.slice(0, 2),
        ...this.COMMERCIAL_ENHANCERS.emotion.slice(0, 1)
      ]
    } else {
      return [
        ...this.COMMERCIAL_ENHANCERS.engagement.slice(0, 1),
        ...this.COMMERCIAL_ENHANCERS.emotion.slice(0, 1),
        ...this.COMMERCIAL_ENHANCERS.viral.slice(0, 1)
      ]
    }
  }

  /**
   * Get t-shirt specific optimization requirements
   */
  private getTShirtOptimization(): string[] {
    return [
      'perfect for t-shirt printing',
      'isolated design element',
      'transparent background',
      'print-ready quality',
      'scalable from small to large sizes',
      'high contrast for any fabric color',
      'commercial printing optimized'
    ]
  }

  /**
   * Assemble all components into final enhanced prompt
   */
  private assemblePrompt(components: any): string {
    const sections = [
      components.stylePrefix,
      components.coreSubject,
      components.styleModifiers.slice(0, 2).join(', '),
      components.categoryDescriptors.slice(0, 2).join(', '),
      components.qualityEnhancers.join(', '),
      components.commercialBoosts.join(', '),
      components.audienceKeywords.slice(0, 2).join(', '),
      components.technicalSpecs.slice(0, 3).join(', '),
      components.tShirtOptimization.slice(0, 3).join(', ')
    ].filter(section => section && section.trim())

    return sections.join(', ')
  }

  /**
   * Generate optimized negative prompt
   */
  private generateNegativePrompt(style: CommercialStyle, category: DesignCategory): string {
    const baseNegatives = [
      'background', 'backdrop', 'environment', 'setting', 'scenery',
      'low quality', 'blurry', 'pixelated', 'distorted', 'watermark',
      'text overlay', 'logo', 'signature', 'border', 'frame'
    ]

    const styleSpecificNegatives = {
      'photorealistic': ['cartoon', 'anime', 'illustration'],
      'anime-pop': ['photorealistic', 'photograph'],
      'minimalist-luxury': ['cluttered', 'busy', 'complex', 'detailed'],
      'street-art': ['clean', 'minimal', 'corporate'],
      'vintage-retro': ['modern', 'futuristic', 'contemporary']
    }

    const negatives = [
      ...baseNegatives,
      ...(styleSpecificNegatives[style] || [])
    ]

    return negatives.join(', ')
  }

  /**
   * Suggest optimal generation parameters
   */
  private getSuggestedParameters(style: CommercialStyle, category: DesignCategory) {
    // High detail styles benefit from HD quality
    const hdStyles: CommercialStyle[] = [
      'photorealistic', 'digital-art', 'fantasy-mystical', 'watercolor-artistic'
    ]

    // Vibrant styles work better with vivid setting
    const vividStyles: CommercialStyle[] = [
      'anime-pop', 'pop-art-bold', 'cyberpunk-neon', 'street-art'
    ]

    return {
      size: '1024x1024' as const,
      quality: hdStyles.includes(style) ? 'hd' as const : 'standard' as const,
      style: vividStyles.includes(style) ? 'vivid' as const : 'natural' as const
    }
  }

  /**
   * Calculate confidence score for the enhancement
   */
  private calculateConfidenceScore(analysis: any, components: any): number {
    let score = 0.7 // Base score

    // Boost for clear category detection
    if (analysis.category !== 'abstract') score += 0.1

    // Boost for appropriate complexity
    if (analysis.complexity === 'moderate') score += 0.1

    // Boost for positive sentiment
    if (analysis.sentiment === 'positive') score += 0.1

    return Math.min(score, 1.0)
  }

  /**
   * Generate marketing tags for the design
   */
  private generateMarketingTags(style: CommercialStyle, category: DesignCategory, target: TargetAudience): string[] {
    const styleTags = {
      'photorealistic': ['realistic', 'photography', 'professional'],
      'anime-pop': ['anime', 'japanese', 'pop-culture'],
      'street-art': ['urban', 'street', 'graffiti'],
      'minimalist-luxury': ['minimal', 'luxury', 'elegant'],
      'vintage-retro': ['vintage', 'retro', 'nostalgic']
    }

    const categoryTags = {
      'animals': ['wildlife', 'nature', 'pets'],
      'nature': ['landscape', 'outdoor', 'natural'],
      'abstract': ['modern', 'artistic', 'creative']
    }

    const audienceTags = {
      'gen-z': ['trendy', 'viral', 'social'],
      'millennials': ['authentic', 'craft', 'mindful'],
      'professionals': ['corporate', 'executive', 'success']
    }

    return [
      ...(styleTags[style] || []),
      ...(categoryTags[category] || []),
      ...(audienceTags[target] || []),
      'ai-generated', 't-shirt', 'apparel'
    ]
  }
}

// Export singleton instance
export const advancedPromptEnhancer = new AdvancedPromptEnhancer()

// Export types and utilities
export type { CommercialStyle, DesignCategory, TargetAudience }
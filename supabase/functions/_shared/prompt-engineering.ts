export interface DesignPromptConfig {
  userPrompt: string
  style?: 'minimalist' | 'vintage' | 'modern' | 'artistic' | 'bold'
  category?: 'text' | 'graphic' | 'illustration' | 'logo' | 'pattern'
  colors?: string[]
  mood?: 'professional' | 'casual' | 'edgy' | 'playful' | 'elegant'
}

export class PromptEngineer {
  
  /**
   * Generate a title from a prompt
   */
  static generateTitle(prompt: string): string {
    // Generate a title from the prompt
    const words = prompt.split(' ').slice(0, 4)
    return words.map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
  }

  /**
   * Generate negative prompt to avoid backgrounds and unwanted elements
   */
  static generateNegativePrompt(): string {
    return [
      "background",
      "solid color background", 
      "colored background",
      "white background",
      "black background",
      "gradient background",
      "textured background",
      "pattern background",
      "landscape",
      "scenery",
      "environment",
      "room",
      "wall",
      "floor",
      "surface",
      "context",
      "setting",
      "backdrop",
      "frame",
      "border",
      "low quality",
      "blurry",
      "pixelated"
    ].join(', ')
  }
  
  /**
   * Enhances user prompt with t-shirt design best practices
   */
  static enhanceForTShirtDesign(config: DesignPromptConfig): string {
    const { userPrompt, style = 'modern', category = 'graphic', colors, mood = 'casual' } = config

    // Base requirements for t-shirt designs
    const baseRequirements = [
      "transparent background",
      "no background",
      "isolated on transparent",
      "cutout style",
      "high contrast",
      "print-ready",
      "300 DPI resolution",
      "centered composition",
      "scalable vector-style design"
    ]

    // Style-specific enhancements
    const styleEnhancements = {
      minimalist: "clean lines, simple shapes, lots of white space, minimal color palette",
      vintage: "retro typography, aged textures, classic color schemes, worn effect",
      modern: "contemporary design, sharp edges, current trends, sleek appearance",
      artistic: "creative expression, painterly effects, artistic flair, unique composition",
      bold: "strong visual impact, thick lines, high contrast, attention-grabbing"
    }

    // Category-specific guidance
    const categoryGuidance = {
      text: "focus on typography hierarchy, readable fonts, balanced letter spacing",
      graphic: "clear iconic imagery, strong visual metaphors, symbolic representation",
      illustration: "detailed artwork, cohesive style, narrative elements",
      logo: "brand-appropriate, memorable, works at small sizes, professional",
      pattern: "repeating elements, seamless tiling, rhythmic composition"
    }

    // Color guidance
    const colorGuidance = colors && colors.length > 0 
      ? `using primarily ${colors.join(', ')} colors`
      : "optimized color palette for screen printing (maximum 4 colors)"

    // Mood-based tone
    const moodTones = {
      professional: "corporate appropriate, refined, sophisticated",
      casual: "approachable, everyday wear, comfortable",
      edgy: "rebellious, alternative, street-style",
      playful: "fun, energetic, youthful, engaging",
      elegant: "refined, upscale, premium, tasteful"
    }

    const enhancedPrompt = `
Create a ${style} t-shirt design: ${userPrompt}

CRITICAL: This design is for print-on-demand t-shirts. The design MUST be isolated on a completely transparent background with NO visible background elements.

Design Requirements:
- ${baseRequirements.join(', ')}
- ${styleEnhancements[style]}
- ${categoryGuidance[category]}
- ${colorGuidance}
- ${moodTones[mood]} aesthetic

Technical Specifications:
- Format: PNG with transparent/no background (crucial for POD)
- Dimensions: 4000x4000 pixels minimum
- Color mode: RGB
- Style: Vector-like clarity, suitable for screen printing
- Composition: Centered, isolated design element only
- Background: Completely transparent (alpha channel)

POD Requirements:
- Design element only, no background scenery
- Clean cutout style for professional printing
- High contrast against any fabric color
- Ready for commercial t-shirt printing
- Scalable from small to large shirt sizes
    `.trim()

    return enhancedPrompt
  }

  /**
   * Analyzes user prompt to suggest optimal design parameters
   */
  static analyzePrompt(userPrompt: string): Partial<DesignPromptConfig> {
    const lowerPrompt = userPrompt.toLowerCase()
    
    // Detect style preferences
    let style: DesignPromptConfig['style'] = 'modern'
    if (lowerPrompt.includes('minimal') || lowerPrompt.includes('simple') || lowerPrompt.includes('clean')) {
      style = 'minimalist'
    } else if (lowerPrompt.includes('vintage') || lowerPrompt.includes('retro') || lowerPrompt.includes('classic')) {
      style = 'vintage'
    } else if (lowerPrompt.includes('artistic') || lowerPrompt.includes('creative') || lowerPrompt.includes('art')) {
      style = 'artistic'
    } else if (lowerPrompt.includes('bold') || lowerPrompt.includes('strong') || lowerPrompt.includes('impact')) {
      style = 'bold'
    }

    // Detect category
    let category: DesignPromptConfig['category'] = 'graphic'
    if (lowerPrompt.includes('text') || lowerPrompt.includes('quote') || lowerPrompt.includes('saying') || lowerPrompt.includes('typography')) {
      category = 'text'
    } else if (lowerPrompt.includes('logo') || lowerPrompt.includes('brand')) {
      category = 'logo'
    } else if (lowerPrompt.includes('pattern') || lowerPrompt.includes('repeat')) {
      category = 'pattern'
    } else if (lowerPrompt.includes('illustration') || lowerPrompt.includes('drawing') || lowerPrompt.includes('artwork')) {
      category = 'illustration'
    }

    // Detect mood
    let mood: DesignPromptConfig['mood'] = 'casual'
    if (lowerPrompt.includes('professional') || lowerPrompt.includes('business') || lowerPrompt.includes('corporate')) {
      mood = 'professional'
    } else if (lowerPrompt.includes('edgy') || lowerPrompt.includes('rebel') || lowerPrompt.includes('punk')) {
      mood = 'edgy'
    } else if (lowerPrompt.includes('fun') || lowerPrompt.includes('playful') || lowerPrompt.includes('cute')) {
      mood = 'playful'
    } else if (lowerPrompt.includes('elegant') || lowerPrompt.includes('luxury') || lowerPrompt.includes('premium')) {
      mood = 'elegant'
    }

    // Extract color mentions
    const colorWords = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'black', 'white', 'gray', 'brown']
    const mentionedColors = colorWords.filter(color => lowerPrompt.includes(color))

    return {
      style,
      category,
      mood,
      colors: mentionedColors.length > 0 ? mentionedColors : undefined
    }
  }

  /**
   * Provides design suggestions based on user input
   */
  static getSuggestions(userPrompt: string): string[] {
    const analysis = this.analyzePrompt(userPrompt)
    const suggestions = []

    if (analysis.style === 'minimalist') {
      suggestions.push("Consider adding negative space for better balance")
      suggestions.push("Simple color palette (2-3 colors max) will enhance the minimalist feel")
    }

    if (analysis.category === 'text') {
      suggestions.push("Ensure text is readable at distance")
      suggestions.push("Consider font pairing for hierarchy")
    }

    if (analysis.mood === 'professional') {
      suggestions.push("Stick to neutral or brand colors")
      suggestions.push("Avoid overly decorative elements")
    }

    if (!userPrompt.toLowerCase().includes('color')) {
      suggestions.push("Specify color preferences for better results")
    }

    return suggestions
  }
}
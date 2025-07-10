// Advanced placement engine for t-shirt design positioning

export interface PlacementOption {
  id: string
  name: string
  displayName: string
  description: string
  position: {
    x: number // percentage from left
    y: number // percentage from top
    width: number // percentage of shirt width
    height: number // percentage of shirt height
  }
  rotation?: number // degrees
  category: 'primary' | 'secondary' | 'accent'
  compatibility: string[] // which other placements work well together
  pricing: {
    base: number // base cost multiplier
    additional: number // cost for additional colors
  }
  printMethods: string[] // screen print, DTG, vinyl, etc.
}

export interface ProductTemplate {
  id: string
  name: string
  type: 'tshirt' | 'hoodie' | 'tank' | 'longsleeve'
  mockupUrls: {
    front: string
    back: string
    sleeve?: string
    side?: string
  }
  placementAreas: PlacementOption[]
}

export class PlacementEngine {
  
  static readonly PLACEMENT_OPTIONS: PlacementOption[] = [
    // Primary placements (main design areas)
    {
      id: 'front-center',
      name: 'front-center',
      displayName: 'Front Center',
      description: 'Main chest area - most popular placement',
      position: { x: 50, y: 35, width: 25, height: 25 },
      category: 'primary',
      compatibility: ['back-center', 'front-pocket', 'sleeve-left', 'sleeve-right'],
      pricing: { base: 1.0, additional: 0.5 },
      printMethods: ['screen-print', 'dtg', 'vinyl', 'embroidery']
    },
    {
      id: 'back-center',
      name: 'back-center', 
      displayName: 'Back Center',
      description: 'Large back design area',
      position: { x: 50, y: 25, width: 30, height: 35 },
      category: 'primary',
      compatibility: ['front-center', 'front-pocket', 'sleeve-left', 'sleeve-right'],
      pricing: { base: 1.0, additional: 0.5 },
      printMethods: ['screen-print', 'dtg', 'vinyl']
    },
    
    // Secondary placements
    {
      id: 'front-pocket',
      name: 'front-pocket',
      displayName: 'Front Pocket',
      description: 'Small design on left chest/pocket area',
      position: { x: 25, y: 20, width: 8, height: 8 },
      category: 'secondary',
      compatibility: ['front-center', 'back-center', 'sleeve-left', 'sleeve-right'],
      pricing: { base: 0.7, additional: 0.3 },
      printMethods: ['screen-print', 'dtg', 'vinyl', 'embroidery']
    },
    {
      id: 'sleeve-left',
      name: 'sleeve-left',
      displayName: 'Left Sleeve',
      description: 'Design on left sleeve',
      position: { x: 15, y: 25, width: 6, height: 12 },
      rotation: -15,
      category: 'accent',
      compatibility: ['front-center', 'back-center', 'front-pocket', 'sleeve-right'],
      pricing: { base: 0.8, additional: 0.4 },
      printMethods: ['screen-print', 'dtg', 'vinyl']
    },
    {
      id: 'sleeve-right', 
      name: 'sleeve-right',
      displayName: 'Right Sleeve',
      description: 'Design on right sleeve',
      position: { x: 85, y: 25, width: 6, height: 12 },
      rotation: 15,
      category: 'accent',
      compatibility: ['front-center', 'back-center', 'front-pocket', 'sleeve-left'],
      pricing: { base: 0.8, additional: 0.4 },
      printMethods: ['screen-print', 'dtg', 'vinyl']
    },
    
    // Accent placements
    {
      id: 'back-neck',
      name: 'back-neck',
      displayName: 'Back Neck',
      description: 'Small design below back collar',
      position: { x: 50, y: 8, width: 12, height: 6 },
      category: 'accent',
      compatibility: ['front-center', 'back-center', 'front-pocket'],
      pricing: { base: 0.6, additional: 0.3 },
      printMethods: ['screen-print', 'dtg', 'vinyl']
    },
    {
      id: 'front-bottom',
      name: 'front-bottom',
      displayName: 'Front Bottom',
      description: 'Lower front hem area',
      position: { x: 50, y: 75, width: 20, height: 10 },
      category: 'accent',
      compatibility: ['front-center', 'back-center', 'sleeve-left', 'sleeve-right'],
      pricing: { base: 0.7, additional: 0.3 },
      printMethods: ['screen-print', 'dtg', 'vinyl']
    }
  ]

  static readonly PRODUCT_TEMPLATES: ProductTemplate[] = [
    {
      id: 'basic-tshirt',
      name: 'Basic T-Shirt',
      type: 'tshirt',
      mockupUrls: {
        front: 'https://via.placeholder.com/600x600/f8f9fa/333?text=T-Shirt+Front',
        back: 'https://via.placeholder.com/600x600/f8f9fa/333?text=T-Shirt+Back',
        side: 'https://via.placeholder.com/600x600/f8f9fa/333?text=T-Shirt+Side'
      },
      placementAreas: PlacementEngine.PLACEMENT_OPTIONS
    },
    {
      id: 'premium-hoodie',
      name: 'Premium Hoodie', 
      type: 'hoodie',
      mockupUrls: {
        front: 'https://via.placeholder.com/600x600/f8f9fa/333?text=Hoodie+Front',
        back: 'https://via.placeholder.com/600x600/f8f9fa/333?text=Hoodie+Back'
      },
      placementAreas: PlacementEngine.PLACEMENT_OPTIONS.filter(p => 
        !['front-pocket', 'back-neck'].includes(p.id) // Hoodies have different constraints
      )
    }
  ]

  /**
   * Analyzes selected placements for compatibility and pricing
   */
  static analyzePlacements(selectedPlacements: string[], productId: string = 'basic-tshirt') {
    const product = this.PRODUCT_TEMPLATES.find(p => p.id === productId)
    if (!product) {
      throw new Error(`Product template not found: ${productId}`)
    }

    const placements = selectedPlacements.map(id => 
      this.PLACEMENT_OPTIONS.find(p => p.id === id)
    ).filter(Boolean) as PlacementOption[]

    // Check compatibility
    const conflicts: string[] = []
    for (let i = 0; i < placements.length; i++) {
      for (let j = i + 1; j < placements.length; j++) {
        const p1 = placements[i]
        const p2 = placements[j]
        
        if (!p1.compatibility.includes(p2.id)) {
          conflicts.push(`${p1.displayName} and ${p2.displayName} may not work well together`)
        }
      }
    }

    // Calculate pricing
    const baseCost = placements.reduce((total, p) => total + p.pricing.base, 0)
    const additionalColorCost = placements.reduce((total, p) => total + p.pricing.additional, 0)

    // Suggest optimizations
    const suggestions: string[] = []
    
    if (placements.length === 0) {
      suggestions.push('Select at least one placement area for your design')
    }
    
    if (placements.some(p => p.category === 'primary') && placements.length === 1) {
      suggestions.push('Consider adding a small accent placement for more visual interest')
    }
    
    if (placements.filter(p => p.category === 'primary').length > 1) {
      suggestions.push('Multiple primary placements may increase cost significantly')
    }

    return {
      placements,
      conflicts,
      pricing: {
        baseCost,
        additionalColorCost,
        total: baseCost + additionalColorCost
      },
      suggestions,
      printMethods: [...new Set(placements.flatMap(p => p.printMethods))]
    }
  }

  /**
   * Suggests optimal placements based on design characteristics
   */
  static suggestPlacements(designAnalysis: Record<string, unknown>) {
    const suggestions: string[] = []
    
    // Default primary placement
    suggestions.push('front-center')
    
    // Based on design style
    if (designAnalysis.detected_style === 'minimalist') {
      // Minimalist designs work well with single placement
      return suggestions
    }
    
    if (designAnalysis.detected_style === 'bold') {
      // Bold designs can handle back placement too
      suggestions.push('back-center')
    }
    
    // Based on design category
    if (designAnalysis.detected_category === 'text') {
      // Text designs work well with pocket placement
      suggestions.push('front-pocket')
    }
    
    if (designAnalysis.detected_category === 'logo') {
      // Logos work well with sleeve accents
      suggestions.push('sleeve-left')
    }
    
    // Based on mood
    if (designAnalysis.detected_mood === 'professional') {
      // Professional designs prefer subtle placements
      return ['front-pocket']
    }
    
    if (designAnalysis.detected_mood === 'edgy') {
      // Edgy designs can handle multiple placements
      suggestions.push('sleeve-left', 'sleeve-right')
    }
    
    return suggestions
  }

  /**
   * Generates placement-specific design variations
   */
  static adaptDesignForPlacement(originalAssetUrl: string, placement: PlacementOption) {
    // This would integrate with image processing service to:
    // - Resize design for placement area
    // - Adjust contrast/colors for placement background
    // - Apply rotation if needed
    // - Optimize for print method
    
    return {
      adaptedUrl: originalAssetUrl, // TODO: Process with image service
      placement: placement,
      adaptations: {
        resized: true,
        rotated: placement.rotation || 0,
        optimizedForPrint: true
      }
    }
  }
}
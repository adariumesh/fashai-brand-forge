// Product Catalog Service for POD Revenue Pipeline
// Manages product offerings, pricing, and variants

export interface ProductVariant {
  id: string
  title: string
  size: string
  color: string
  printifyVariantId?: string
  price: number
  baseCost: number
  margin: number
  isAvailable: boolean
}

export interface ProductTemplate {
  id: string
  title: string
  description: string
  category: string
  blueprintId: number
  printProviderId: number
  basePrice: number
  markup: number
  variants: ProductVariant[]
  placementOptions: string[]
  features: string[]
  specifications: {
    material: string
    weight: string
    fit: string
    care: string[]
  }
  images: {
    mockupUrl?: string
    productViews: string[]
  }
  seoInfo: {
    keywords: string[]
    description: string
  }
}

export interface PricingTier {
  id: string
  name: string
  description: string
  minQuantity: number
  maxQuantity?: number
  discountPercent: number
  features: string[]
}

export class ProductCatalog {
  
  /**
   * Get complete product catalog with pricing and variants
   */
  static getProductCatalog(): ProductTemplate[] {
    return [
      {
        id: 'basic-tshirt',
        title: 'Classic T-Shirt',
        description: 'Premium quality cotton t-shirt perfect for showcasing your custom AI-generated designs',
        category: 'apparel',
        blueprintId: 5, // Gildan 18000 Unisex Heavy Cotton Tee
        printProviderId: 1, // STACKED Commerce
        basePrice: 8.50,
        markup: 11.49, // $19.99 retail price
        variants: this.generateTShirtVariants(),
        placementOptions: ['front-center', 'back-center', 'front-pocket'],
        features: [
          'Premium cotton blend',
          'Comfortable unisex fit',
          'Durable print quality',
          'Machine washable',
          'Available in multiple colors'
        ],
        specifications: {
          material: '50% Cotton, 50% Polyester',
          weight: '8.0 oz',
          fit: 'Unisex regular fit',
          care: [
            'Machine wash cold',
            'Tumble dry low',
            'Do not iron directly on design',
            'Do not bleach'
          ]
        },
        images: {
          productViews: [
            'front', 'back', 'side', 'detail'
          ]
        },
        seoInfo: {
          keywords: ['custom t-shirt', 'ai design', 'print on demand', 'personalized apparel'],
          description: 'Custom AI-generated design on premium cotton t-shirt'
        }
      },
      {
        id: 'premium-tshirt',
        title: 'Premium T-Shirt',
        description: 'Ultra-soft premium t-shirt made with the finest materials for maximum comfort',
        category: 'apparel',
        blueprintId: 6, // Bella + Canvas 3001 Unisex Jersey Short Sleeve Tee
        printProviderId: 1,
        basePrice: 12.95,
        markup: 12.04, // $24.99 retail price
        variants: this.generatePremiumTShirtVariants(),
        placementOptions: ['front-center', 'back-center', 'front-large', 'back-large'],
        features: [
          'Ultra-soft premium fabric',
          'Sustainable materials',
          'Superior print adhesion',
          'Tear-away label',
          'Side-seamed construction'
        ],
        specifications: {
          material: '100% Airlume combed cotton',
          weight: '4.2 oz',
          fit: 'Unisex retail fit',
          care: [
            'Machine wash cold',
            'Hang dry recommended',
            'Cool iron if needed',
            'Do not dry clean'
          ]
        },
        images: {
          productViews: [
            'front', 'back', 'side', 'detail', 'fabric-close-up'
          ]
        },
        seoInfo: {
          keywords: ['premium t-shirt', 'sustainable apparel', 'custom design', 'eco-friendly'],
          description: 'Eco-friendly premium t-shirt with custom AI design'
        }
      },
      {
        id: 'hoodie',
        title: 'Cozy Hoodie',
        description: 'Warm and comfortable hoodie perfect for casual wear with your unique design',
        category: 'apparel',
        blueprintId: 24, // Gildan 18500 Heavy Blend Hooded Sweatshirt
        printProviderId: 1,
        basePrice: 22.95,
        markup: 17.04, // $39.99 retail price
        variants: this.generateHoodieVariants(),
        placementOptions: ['front-center', 'back-center', 'front-large'],
        features: [
          'Heavy blend fabric',
          'Double-lined hood',
          'Kangaroo pocket',
          'Ribbed cuffs and waistband',
          'Unisex sizing'
        ],
        specifications: {
          material: '50% Cotton, 50% Polyester',
          weight: '8.0 oz',
          fit: 'Unisex regular fit',
          care: [
            'Machine wash cold',
            'Tumble dry medium',
            'Do not iron on design',
            'Do not bleach'
          ]
        },
        images: {
          productViews: [
            'front', 'back', 'side', 'hood-up', 'pocket-detail'
          ]
        },
        seoInfo: {
          keywords: ['custom hoodie', 'personalized sweatshirt', 'ai design hoodie', 'cozy apparel'],
          description: 'Comfortable hoodie featuring your custom AI-generated design'
        }
      },
      {
        id: 'tank-top',
        title: 'Athletic Tank Top',
        description: 'Lightweight and breathable tank top ideal for workouts and summer wear',
        category: 'apparel',
        blueprintId: 8, // Bella + Canvas 3480 Unisex Jersey Tank
        printProviderId: 1,
        basePrice: 10.50,
        markup: 11.49, // $21.99 retail price
        variants: this.generateTankTopVariants(),
        placementOptions: ['front-center', 'back-center'],
        features: [
          'Lightweight jersey fabric',
          'Athletic fit',
          'Moisture-wicking',
          'Curved hem',
          'Tear-away label'
        ],
        specifications: {
          material: '100% Airlume combed cotton',
          weight: '3.6 oz',
          fit: 'Unisex athletic fit',
          care: [
            'Machine wash cold',
            'Tumble dry low',
            'Cool iron if needed',
            'Do not bleach'
          ]
        },
        images: {
          productViews: [
            'front', 'back', 'side'
          ]
        },
        seoInfo: {
          keywords: ['tank top', 'athletic wear', 'summer apparel', 'workout shirt'],
          description: 'Lightweight tank top with custom design perfect for active lifestyle'
        }
      }
    ]
  }

  /**
   * Generate standard t-shirt variants (sizes and colors)
   */
  private static generateTShirtVariants(): ProductVariant[] {
    const sizes = ['S', 'M', 'L', 'XL', 'XXL']
    const colors = [
      { name: 'White', hex: '#FFFFFF', baseCost: 8.50 },
      { name: 'Black', hex: '#000000', baseCost: 8.50 },
      { name: 'Navy', hex: '#000080', baseCost: 8.50 },
      { name: 'Heather Grey', hex: '#A8A8A8', baseCost: 8.50 },
      { name: 'Royal Blue', hex: '#4169E1', baseCost: 8.50 }
    ]

    const variants: ProductVariant[] = []
    let variantId = 1

    for (const color of colors) {
      for (const size of sizes) {
        const price = 19.99
        const margin = price - color.baseCost

        variants.push({
          id: `tshirt-${variantId}`,
          title: `${color.name} - ${size}`,
          size,
          color: color.name,
          price,
          baseCost: color.baseCost,
          margin,
          isAvailable: true
        })
        variantId++
      }
    }

    return variants
  }

  /**
   * Generate premium t-shirt variants
   */
  private static generatePremiumTShirtVariants(): ProductVariant[] {
    const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
    const colors = [
      { name: 'White', hex: '#FFFFFF', baseCost: 12.95 },
      { name: 'Black', hex: '#000000', baseCost: 12.95 },
      { name: 'Heather Grey', hex: '#A8A8A8', baseCost: 12.95 },
      { name: 'Navy', hex: '#000080', baseCost: 12.95 },
      { name: 'Forest Green', hex: '#228B22', baseCost: 12.95 },
      { name: 'Maroon', hex: '#800000', baseCost: 12.95 }
    ]

    const variants: ProductVariant[] = []
    let variantId = 1

    for (const color of colors) {
      for (const size of sizes) {
        const price = 24.99
        const margin = price - color.baseCost

        variants.push({
          id: `premium-tshirt-${variantId}`,
          title: `${color.name} - ${size}`,
          size,
          color: color.name,
          price,
          baseCost: color.baseCost,
          margin,
          isAvailable: true
        })
        variantId++
      }
    }

    return variants
  }

  /**
   * Generate hoodie variants
   */
  private static generateHoodieVariants(): ProductVariant[] {
    const sizes = ['S', 'M', 'L', 'XL', 'XXL']
    const colors = [
      { name: 'Black', hex: '#000000', baseCost: 22.95 },
      { name: 'Navy', hex: '#000080', baseCost: 22.95 },
      { name: 'Heather Grey', hex: '#A8A8A8', baseCost: 22.95 },
      { name: 'Dark Heather', hex: '#464646', baseCost: 22.95 }
    ]

    const variants: ProductVariant[] = []
    let variantId = 1

    for (const color of colors) {
      for (const size of sizes) {
        const price = 39.99
        const margin = price - color.baseCost

        variants.push({
          id: `hoodie-${variantId}`,
          title: `${color.name} - ${size}`,
          size,
          color: color.name,
          price,
          baseCost: color.baseCost,
          margin,
          isAvailable: true
        })
        variantId++
      }
    }

    return variants
  }

  /**
   * Generate tank top variants
   */
  private static generateTankTopVariants(): ProductVariant[] {
    const sizes = ['XS', 'S', 'M', 'L', 'XL']
    const colors = [
      { name: 'White', hex: '#FFFFFF', baseCost: 10.50 },
      { name: 'Black', hex: '#000000', baseCost: 10.50 },
      { name: 'Heather Grey', hex: '#A8A8A8', baseCost: 10.50 },
      { name: 'Navy', hex: '#000080', baseCost: 10.50 }
    ]

    const variants: ProductVariant[] = []
    let variantId = 1

    for (const color of colors) {
      for (const size of sizes) {
        const price = 21.99
        const margin = price - color.baseCost

        variants.push({
          id: `tank-${variantId}`,
          title: `${color.name} - ${size}`,
          size,
          color: color.name,
          price,
          baseCost: color.baseCost,
          margin,
          isAvailable: true
        })
        variantId++
      }
    }

    return variants
  }

  /**
   * Get pricing tiers for bulk orders
   */
  static getPricingTiers(): PricingTier[] {
    return [
      {
        id: 'single',
        name: 'Single Item',
        description: 'Perfect for trying out your design',
        minQuantity: 1,
        maxQuantity: 1,
        discountPercent: 0,
        features: [
          'High-quality print',
          'Fast processing',
          'Standard shipping'
        ]
      },
      {
        id: 'small-batch',
        name: 'Small Batch',
        description: 'Great for gifts or small groups',
        minQuantity: 2,
        maxQuantity: 9,
        discountPercent: 5,
        features: [
          '5% discount',
          'Bulk packaging',
          'Priority processing'
        ]
      },
      {
        id: 'medium-batch',
        name: 'Medium Batch',
        description: 'Ideal for events or teams',
        minQuantity: 10,
        maxQuantity: 49,
        discountPercent: 10,
        features: [
          '10% discount',
          'Custom packaging',
          'Expedited shipping',
          'Design consultation'
        ]
      },
      {
        id: 'large-batch',
        name: 'Large Batch',
        description: 'Perfect for businesses and organizations',
        minQuantity: 50,
        discountPercent: 15,
        features: [
          '15% discount',
          'Premium packaging',
          'Dedicated support',
          'Rush processing available',
          'Custom labeling options'
        ]
      }
    ]
  }

  /**
   * Calculate pricing for a specific product and quantity
   */
  static calculatePricing(productId: string, variantId: string, quantity: number): {
    basePrice: number
    discountPercent: number
    discountAmount: number
    subtotal: number
    estimatedShipping: number
    total: number
    savings: number
  } {
    const product = this.getProductCatalog().find(p => p.id === productId)
    if (!product) {
      throw new Error(`Product not found: ${productId}`)
    }

    const variant = product.variants.find(v => v.id === variantId)
    if (!variant) {
      throw new Error(`Variant not found: ${variantId}`)
    }

    const tier = this.getPricingTiers().find(t => 
      quantity >= t.minQuantity && (!t.maxQuantity || quantity <= t.maxQuantity)
    ) || this.getPricingTiers()[0]

    const basePrice = variant.price
    const subtotalBeforeDiscount = basePrice * quantity
    const discountPercent = tier.discountPercent
    const discountAmount = subtotalBeforeDiscount * (discountPercent / 100)
    const subtotal = subtotalBeforeDiscount - discountAmount
    
    // Shipping calculation (simplified)
    let estimatedShipping = 0
    if (quantity === 1) {
      estimatedShipping = 4.99
    } else if (quantity <= 5) {
      estimatedShipping = 6.99
    } else if (quantity <= 20) {
      estimatedShipping = 12.99
    } else {
      estimatedShipping = 19.99
    }

    const total = subtotal + estimatedShipping
    const savings = discountAmount

    return {
      basePrice,
      discountPercent,
      discountAmount,
      subtotal,
      estimatedShipping,
      total,
      savings
    }
  }

  /**
   * Get product recommendations based on design analysis
   */
  static getProductRecommendations(designAnalysis: {
    style?: string
    category?: string
    mood?: string
    colors?: string[]
  }): ProductTemplate[] {
    const catalog = this.getProductCatalog()
    const recommendations: ProductTemplate[] = []

    // Smart recommendations based on design characteristics
    if (designAnalysis.style === 'minimalist' || designAnalysis.mood === 'professional') {
      recommendations.push(...catalog.filter(p => p.id === 'premium-tshirt'))
    }

    if (designAnalysis.style === 'streetwear' || designAnalysis.mood === 'urban') {
      recommendations.push(...catalog.filter(p => p.id === 'hoodie'))
    }

    if (designAnalysis.style === 'athletic' || designAnalysis.category === 'fitness') {
      recommendations.push(...catalog.filter(p => p.id === 'tank-top'))
    }

    // Default recommendations if no specific matches
    if (recommendations.length === 0) {
      recommendations.push(
        ...catalog.filter(p => ['basic-tshirt', 'premium-tshirt'].includes(p.id))
      )
    }

    return recommendations
  }

  /**
   * Get featured products for homepage/marketing
   */
  static getFeaturedProducts(): ProductTemplate[] {
    return this.getProductCatalog().filter(p => 
      ['basic-tshirt', 'premium-tshirt', 'hoodie'].includes(p.id)
    )
  }

  /**
   * Search products by criteria
   */
  static searchProducts(criteria: {
    category?: string
    priceRange?: { min: number; max: number }
    features?: string[]
    material?: string
  }): ProductTemplate[] {
    const catalog = this.getProductCatalog()
    
    return catalog.filter(product => {
      if (criteria.category && product.category !== criteria.category) {
        return false
      }
      
      if (criteria.priceRange) {
        const productPrice = product.variants[0]?.price || 0
        if (productPrice < criteria.priceRange.min || productPrice > criteria.priceRange.max) {
          return false
        }
      }
      
      if (criteria.features && criteria.features.length > 0) {
        const hasFeatures = criteria.features.some(feature => 
          product.features.some(pFeature => 
            pFeature.toLowerCase().includes(feature.toLowerCase())
          )
        )
        if (!hasFeatures) {
          return false
        }
      }
      
      if (criteria.material) {
        if (!product.specifications.material.toLowerCase().includes(criteria.material.toLowerCase())) {
          return false
        }
      }
      
      return true
    })
  }
}
// Printify API integration for mockup generation and POD fulfillment
// Unified service for both mockup preview and actual product fulfillment

import { PlacementEngine, PlacementOption, ProductTemplate } from './placement-engine.ts'

export interface PrintifyMockupRequest {
  assetUrl: string
  productId: string // Printify blueprint ID
  placements: string[] // Printify placement IDs
  productColor?: string
  variants?: string[] // Size/color variants
}

export interface PrintifyMockupResult {
  placement: string
  mockupUrl: string
  productView: string
  printifyProductId: string
  printifyPlacementId: string
  variants: Array<{
    id: string
    title: string
    price: number
    mockupUrl: string
  }>
  processing_info: {
    service_used: 'printify'
    processing_time: number
    cost: number
  }
}

export interface PrintifyMockupResponse {
  mockups: PrintifyMockupResult[]
  product_info: {
    id: string
    title: string
    description: string
    tags: string[]
    images: string[]
    pricing: {
      base_cost: number
      retail_price: number
      profit_margin: number
    }
  }
  total_processing_time: number
}

// Printify Blueprint IDs for common t-shirt products
export const PRINTIFY_PRODUCTS = {
  'basic-tshirt': {
    blueprint_id: 5, // Gildan 18000 Unisex Heavy Cotton Tee
    print_provider_id: 1, // STACKED Commerce
    title: 'Basic T-Shirt',
    base_cost: 8.50,
    retail_price: 19.99
  },
  'premium-tshirt': {
    blueprint_id: 6, // Bella + Canvas 3001 Unisex Jersey Short Sleeve Tee  
    print_provider_id: 1,
    title: 'Premium T-Shirt',
    base_cost: 12.95,
    retail_price: 24.99
  },
  'tank-top': {
    blueprint_id: 8, // Bella + Canvas 3480 Unisex Jersey Tank
    print_provider_id: 1,
    title: 'Tank Top',
    base_cost: 10.50,
    retail_price: 21.99
  },
  'hoodie': {
    blueprint_id: 24, // Gildan 18500 Heavy Blend Hooded Sweatshirt
    print_provider_id: 1,
    title: 'Hoodie',
    base_cost: 22.95,
    retail_price: 39.99
  }
}

export class PrintifyMockupGenerator {
  
  /**
   * Printify API Integration for mockup generation and POD fulfillment
   * Creates realistic product mockups using Printify's mockup generator
   */
  static async generateMockups(request: PrintifyMockupRequest): Promise<PrintifyMockupResponse> {
    const startTime = Date.now()
    const apiKey = Deno.env.get('PRINTIFY_API_KEY')
    
    if (!apiKey) {
      throw new Error('Printify API key not configured. Please set PRINTIFY_API_KEY environment variable.')
    }

    // Get product configuration
    const product = PRINTIFY_PRODUCTS[request.productId as keyof typeof PRINTIFY_PRODUCTS]
    if (!product) {
      throw new Error(`Unsupported product: ${request.productId}. Available: ${Object.keys(PRINTIFY_PRODUCTS).join(', ')}`)
    }

    console.log(`Generating mockups for ${product.title} using Printify API...`)

    try {
      // Step 1: Upload image to Printify
      const uploadedImage = await this.uploadImageToPrintify(request.assetUrl, apiKey)
      
      // Step 2: Create mockup for each placement
      const mockups: PrintifyMockupResult[] = []
      
      for (const placement of request.placements) {
        const mockup = await this.createMockupForPlacement(
          uploadedImage.id,
          product,
          placement,
          apiKey
        )
        mockups.push(mockup)
      }

      const totalProcessingTime = Date.now() - startTime

      return {
        mockups,
        product_info: {
          id: product.blueprint_id.toString(),
          title: product.title,
          description: `High-quality ${product.title.toLowerCase()} with your custom design`,
          tags: ['custom', 'print-on-demand', 't-shirt', 'apparel'],
          images: mockups.map(m => m.mockupUrl),
          pricing: {
            base_cost: product.base_cost,
            retail_price: product.retail_price,
            profit_margin: product.retail_price - product.base_cost
          }
        },
        total_processing_time: totalProcessingTime
      }
      
    } catch (error) {
      console.error('Printify mockup generation failed:', error)
      throw new Error(`Printify API error: ${error.message}`)
    }
  }

  /**
   * Upload image to Printify for use in mockups and products
   */
  private static async uploadImageToPrintify(imageUrl: string, apiKey: string): Promise<any> {
    // For data URLs (base64), we need to convert to blob first
    let imageBlob: Blob
    
    if (imageUrl.startsWith('data:')) {
      // Handle base64 data URLs
      const response = await fetch(imageUrl)
      imageBlob = await response.blob()
    } else {
      // Handle regular URLs
      const response = await fetch(imageUrl)
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.statusText}`)
      }
      imageBlob = await response.blob()
    }

    const formData = new FormData()
    formData.append('file', imageBlob, 'design.png')
    formData.append('file_name', 'design.png')

    const response = await fetch('https://api.printify.com/v1/uploads/images.json', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: formData
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Image upload failed: ${response.status} - ${error}`)
    }

    return await response.json()
  }

  /**
   * Create mockup for specific placement using Printify API
   */
  private static async createMockupForPlacement(
    imageId: string,
    product: typeof PRINTIFY_PRODUCTS[keyof typeof PRINTIFY_PRODUCTS],
    placement: string,
    apiKey: string
  ): Promise<PrintifyMockupResult> {
    const mockupStartTime = Date.now()

    // Map our placement names to Printify placement IDs
    const printifyPlacementId = this.mapPlacementToPrintify(placement)

    const mockupRequest = {
      blueprint_id: product.blueprint_id,
      print_provider_id: product.print_provider_id,
      print_areas: [
        {
          position: printifyPlacementId,
          images: [
            {
              id: imageId,
              x: 0.5, // Center horizontally
              y: 0.5, // Center vertically  
              scale: 1,
              angle: 0
            }
          ]
        }
      ]
    }

    const response = await fetch('https://api.printify.com/v1/mockups', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(mockupRequest)
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Mockup creation failed: ${response.status} - ${error}`)
    }

    const mockupData = await response.json()
    const processingTime = Date.now() - mockupStartTime

    return {
      placement,
      mockupUrl: mockupData.url,
      productView: this.getProductViewFromPlacement(placement),
      printifyProductId: product.blueprint_id.toString(),
      printifyPlacementId: printifyPlacementId,
      variants: this.generateVariants(product, mockupData.url),
      processing_info: {
        service_used: 'printify',
        processing_time: processingTime,
        cost: 0 // Mockups are free with Printify
      }
    }
  }

  /**
   * Map our placement names to Printify placement IDs
   */
  private static mapPlacementToPrintify(placement: string): string {
    const placementMap: Record<string, string> = {
      'front-center': 'front',
      'front-pocket': 'front',
      'back-center': 'back',
      'sleeve-left': 'sleeve_left',
      'sleeve-right': 'sleeve_right',
      'front-large': 'front',
      'back-large': 'back'
    }
    
    return placementMap[placement] || 'front'
  }

  /**
   * Get product view from placement for UI display
   */
  private static getProductViewFromPlacement(placement: string): string {
    if (placement.includes('back')) return 'back'
    if (placement.includes('sleeve')) return 'side'
    return 'front'
  }

  /**
   * Generate size/color variants for the product
   */
  private static generateVariants(
    product: typeof PRINTIFY_PRODUCTS[keyof typeof PRINTIFY_PRODUCTS],
    baseMockupUrl: string
  ): Array<{ id: string; title: string; price: number; mockupUrl: string }> {
    const sizes = ['S', 'M', 'L', 'XL', 'XXL']
    const colors = ['White', 'Black', 'Navy', 'Gray']
    
    const variants = []
    let variantId = 1
    
    for (const color of colors) {
      for (const size of sizes) {
        variants.push({
          id: `variant_${variantId}`,
          title: `${color} - ${size}`,
          price: product.retail_price,
          mockupUrl: baseMockupUrl // In real implementation, this would be color-specific
        })
        variantId++
      }
    }
    
    return variants.slice(0, 8) // Limit to 8 most popular variants
  }

  /**
   * Get available products for selection
   */
  static getAvailableProducts(): Array<{id: string, title: string, base_cost: number, retail_price: number}> {
    return Object.entries(PRINTIFY_PRODUCTS).map(([id, product]) => ({
      id,
      title: product.title,
      base_cost: product.base_cost,
      retail_price: product.retail_price
    }))
  }

  /**
   * Check if Printify API is available
   */
  static isAvailable(): boolean {
    return !!Deno.env.get('PRINTIFY_API_KEY')
  }

  /**
   * Get API usage estimate
   */
  static getUsageEstimate(): { mockups_per_month: number, cost_per_mockup: number } {
    return {
      mockups_per_month: 1000, // Printify free tier
      cost_per_mockup: 0 // Mockups are free
    }
  }
}
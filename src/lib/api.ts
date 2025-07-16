import { supabase } from '@/integrations/supabase/client'
import { ErrorRecovery, aiGenerationBreaker, printifyBreaker, SupabaseErrorHandler } from '@/utils/errorRecovery'
import { logger } from '@/utils/logger'

export interface CreateAssetResponse {
  asset_url: string
  original_prompt: string
  enhanced_prompt?: string
  design_analysis?: {
    detected_style?: string
    detected_category?: string
    detected_mood?: string
    detected_colors?: string[]
    suggestions?: string[]
  }
  applied_config?: Record<string, unknown>
  ai_service?: string
  status: string
  message?: string
  design_id?: string
}

export interface CachedProduct {
  id: string
  printify_id: number
  title: string
  description: string
  brand: string
  model: string
  images: Array<{
    src: string
    alt: string
  }>
  variants: Array<{
    id: number
    title: string
    price: number
    options: {
      size?: string
      color?: string
      [key: string]: unknown
    }
  }>
  print_areas: string[]
  print_providers: unknown[]
  tags: string[]
  base_price: number
  is_available: boolean
  popularity_score: number
  category: string
  blueprint_id: number
  cached_at: string
}

export interface CreateOrderRequest {
  designId: string
  productSelection: {
    productId: string
    variants: Array<{
      size: string
      color: string
      quantity: number
    }>
  }
  customerInfo: {
    firstName: string
    lastName: string
    email: string
    phone?: string
  }
  shippingAddress: {
    firstName: string
    lastName: string
    email: string
    phone?: string
    country: string
    region: string
    address1: string
    address2?: string
    city: string
    zip: string
  }
  paymentInfo: {
    stripePaymentIntentId?: string
    paymentMethod: 'stripe' | 'test'
    totalAmount: number
  }
}

export interface OrderResponse {
  orderId: string
  printifyOrderId: string
  status: string
  trackingNumber?: string
  estimatedDelivery?: string
  orderSummary: Record<string, unknown>
  fulfillment: Record<string, unknown>
  nextSteps: Record<string, unknown>
}

export interface QuickGenerateResponse {
  success: boolean
  design_id: string
  asset_url: string
  original_prompt: string
  enhanced_prompt?: string
  design_analysis?: {
    detected_style?: string
    detected_category?: string
    detected_mood?: string
    detected_colors?: string[]
    suggestions?: string[]
  }
  product_info?: {
    product_id: string
    blueprint_id: number
    title: string
    base_price: number
  }
  mockup_url?: string
  ai_service?: string
  processing_time_ms: number
  message: string
}

export const apiClient = {
  // New unified generation function for 60-second flow with error recovery
  async quickGenerate(prompt: string, userId?: string): Promise<QuickGenerateResponse> {
    return await aiGenerationBreaker.execute(async () => {
      return await ErrorRecovery.retryApiCall(
        async () => {
          const { data, error } = await supabase.functions.invoke('quick-generate', {
            body: { 
              prompt,
              user_id: userId,
              auto_product_creation: true
            }
          })
          
          if (error) {
            throw new Error(`Quick generation failed: ${error.message}`)
          }
          
          return data
        },
        'quick-generate',
        {
          success: false,
          design_id: `fallback-${Date.now()}`,
          asset_url: `https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=512&h=512&fit=crop&q=80&txt=${encodeURIComponent(prompt)}`,
          original_prompt: prompt,
          enhanced_prompt: prompt,
          processing_time_ms: 0,
          message: 'Using fallback design due to service issues'
        } as QuickGenerateResponse
      )
    })
  },

  // Legacy function for backward compatibility
  async createAsset(prompt: string, options?: {
    style?: string
    category?: string
    colors?: string[]
    mood?: string
  }): Promise<CreateAssetResponse> {
    // Use quick generate but transform response to match old interface
    const quickResult = await this.quickGenerate(prompt)
    
    return {
      asset_url: quickResult.asset_url,
      original_prompt: quickResult.original_prompt,
      enhanced_prompt: quickResult.enhanced_prompt,
      design_analysis: quickResult.design_analysis,
      ai_service: quickResult.ai_service,
      status: quickResult.success ? 'success' : 'failed',
      message: quickResult.message,
      design_id: quickResult.design_id
    }
  },

  async createPublication(
    assetUrl: string, 
    productId: string, 
    placements: string[],
    options?: {
      design_analysis?: Record<string, unknown>
      product_color?: string
      design_color?: string
      style?: 'flat' | '3d' | 'lifestyle'
    }
  ) {
    const { data, error } = await supabase.functions.invoke('create-publication', {
      body: { 
        asset_url: assetUrl, 
        product_id: productId, 
        placements,
        ...options
      }
    })
    
    if (error) {
      throw new Error(`Publication creation failed: ${error.message}`)
    }
    
    return data
  },

  async createOrder(orderRequest: CreateOrderRequest): Promise<OrderResponse> {
    const { data, error } = await supabase.functions.invoke('create-order', {
      body: orderRequest
    })
    
    if (error) {
      throw new Error(`Order creation failed: ${error.message}`)
    }
    
    return data as OrderResponse
  },

  async trackOrder(params: {
    orderId?: string
    printifyOrderId?: string
    trackingNumber?: string
  }) {
    const { data, error } = await supabase.functions.invoke('track-order', {
      body: params
    })
    
    if (error) {
      throw new Error(`Order tracking failed: ${error.message}`)
    }
    
    return data
  },

  // Printify Integration Methods with error recovery
  async fetchPrintifyProducts() {
    return await printifyBreaker.execute(async () => {
      return await ErrorRecovery.retryApiCall(
        async () => {
          const { data, error } = await supabase.functions.invoke('printify-products-standalone')
          
          if (error) {
            throw new Error(`Failed to fetch products: ${error.message}`)
          }
          
          return data
        },
        'printify-products'
      )
    })
  },

  async generatePrintifyMockups(params: {
    asset_url: string
    product_id: number
    variant_id?: number
    placements: string[]
    options?: {
      background_color?: string
      design_size?: 'small' | 'medium' | 'large'
      design_position?: 'center' | 'top' | 'bottom'
    }
  }) {
    const { data, error } = await supabase.functions.invoke('printify-mockups-standalone', {
      body: params
    })
    
    if (error) {
      throw new Error(`Mockup generation failed: ${error.message}`)
    }
    
    return data
  },

  async createPrintifyOrder(orderRequest: {
    design_id: string
    product_id: number
    variant_id: number
    placement: string
    quantity: number
    customer_info: {
      email: string
      first_name: string
      last_name: string
      phone?: string
    }
    shipping_address: {
      first_name: string
      last_name: string
      email: string
      phone?: string
      country: string
      region: string
      address1: string
      address2?: string
      city: string
      zip: string
    }
    payment_method: 'test' | 'stripe' | 'printify'
    total_amount: number
  }) {
    const { data, error } = await supabase.functions.invoke('printify-orders-standalone', {
      body: orderRequest
    })
    
    if (error) {
      throw new Error(`Order creation failed: ${error.message}`)
    }
    
    return data
  },

  // Cached Printify Products for instant loading with enhanced Supabase error recovery
  async getCachedProducts(): Promise<CachedProduct[]> {
    return await SupabaseErrorHandler.withSupabaseRetry(
      async () => {
        const { data, error } = await supabase.functions.invoke('printify-cache', {
          method: 'GET'
        })
        
        if (error) {
          SupabaseErrorHandler.logSupabaseError(error, 'printify-cache function');
          
          // Fallback to direct database query with enhanced error handling
          const { data: cachedProducts, error: dbError } = await supabase
            .from('printify_product_cache')
            .select('*')
            .eq('is_available', true)
            .order('popularity_score', { ascending: false })
            .limit(10)
          
          if (dbError) {
            SupabaseErrorHandler.logSupabaseError(dbError, 'direct database query');
            throw new Error(`Failed to get cached products: ${dbError.message}`)
          }
          
          // Transform database data to match CachedProduct interface
          const transformedProducts: CachedProduct[] = (cachedProducts || []).map(item => ({
            id: item.id,
            printify_id: item.printify_id,
            title: item.title,
            description: item.description || '',
            brand: item.brand || '',
            model: item.model || '',
            images: Array.isArray(item.images) ? item.images as Array<{ src: string; alt: string }> : [],
            variants: Array.isArray(item.variants) ? item.variants as Array<{
              id: number;
              title: string;
              price: number;
              options: { size?: string; color?: string; [key: string]: unknown };
            }> : [],
            print_areas: Array.isArray(item.print_areas) ? item.print_areas as string[] : [],
            print_providers: Array.isArray(item.print_providers) ? item.print_providers : [],
            tags: Array.isArray(item.tags) ? item.tags : [],
            base_price: Number(item.base_price || 19.99),
            is_available: Boolean(item.is_available),
            popularity_score: Number(item.popularity_score || 0),
            category: item.category || 'T-Shirts',
            blueprint_id: Number(item.blueprint_id || 0),
            cached_at: item.cached_at
          }));
          
          return transformedProducts
        }
        
        return data?.products || []
      },
      'cached-products',
      [] // Empty array as fallback
    )
  },

  async refreshProductCache(): Promise<{ success: boolean; count: number }> {
    const { data, error } = await supabase.functions.invoke('printify-cache', {
      method: 'POST'
    })
    
    if (error) {
      throw new Error(`Cache refresh failed: ${error.message}`)
    }
    
    return {
      success: data?.success || false,
      count: data?.count || 0
    }
  },

  // Get best-selling product for auto-selection
  async getDefaultProduct(): Promise<CachedProduct | null> {
    const { data: product, error } = await supabase
      .from('printify_product_cache')
      .select('*')
      .eq('is_available', true)
      .order('popularity_score', { ascending: false })
      .limit(1)
      .single()
    
    if (error) {
      logger.warn('Failed to get default product from cache', { error })
      return null
    }
    
    // Transform database data to match CachedProduct interface
    if (product) {
      return {
        id: product.id,
        printify_id: product.printify_id,
        title: product.title,
        description: product.description || '',
        brand: product.brand || '',
        model: product.model || '',
        images: Array.isArray(product.images) ? product.images as Array<{ src: string; alt: string }> : [],
        variants: Array.isArray(product.variants) ? product.variants as Array<{
          id: number;
          title: string;
          price: number;
          options: { size?: string; color?: string; [key: string]: unknown };
        }> : [],
        print_areas: Array.isArray(product.print_areas) ? product.print_areas as string[] : [],
        print_providers: Array.isArray(product.print_providers) ? product.print_providers : [],
        tags: Array.isArray(product.tags) ? product.tags : [],
        base_price: Number(product.base_price || 19.99),
        is_available: Boolean(product.is_available),
        popularity_score: Number(product.popularity_score || 0),
        category: product.category || 'T-Shirts',
        blueprint_id: Number(product.blueprint_id || 0),
        cached_at: product.cached_at
      }
    }
    
    return null
  },

  // Get smart product defaults: best-selling t-shirt, size medium, front placement
  async getSmartDefaults(): Promise<{
    product: CachedProduct | null;
    defaultSize: string;
    defaultPlacement: string;
    defaultVariant: unknown;
  }> {
    const product = await this.getDefaultProduct()
    
    if (!product) {
      return {
        product: null,
        defaultSize: 'M',
        defaultPlacement: 'front',
        defaultVariant: null
      }
    }

    // Find medium size variant
    const mediumVariant = product.variants.find(v => 
      v.options.size === 'M' || 
      v.options.size === 'Medium' ||
      v.title.includes('Medium') ||
      v.title.includes(' M ')
    ) || product.variants[0] // Fallback to first variant

    return {
      product,
      defaultSize: 'M',
      defaultPlacement: 'front',
      defaultVariant: mediumVariant
    }
  }
}

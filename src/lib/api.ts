import { supabase } from '@/integrations/supabase/client'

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

export const apiClient = {
  async createAsset(prompt: string, options?: {
    style?: string
    category?: string
    colors?: string[]
    mood?: string
  }): Promise<CreateAssetResponse> {
    const { data, error } = await supabase.functions.invoke('create-asset', {
      body: { 
        prompt,
        ...options
      }
    })
    
    if (error) {
      throw new Error(`Asset creation failed: ${error.message}`)
    }
    
    return data as CreateAssetResponse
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
  }
}
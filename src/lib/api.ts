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
  applied_config?: any
  ai_service?: any
  status: string
  message?: string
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
      design_analysis?: any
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
  }
}
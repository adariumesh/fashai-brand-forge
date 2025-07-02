import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { createSupabaseClient } from '../_shared/supabase.ts'

interface MockupRequest {
  asset_url: string
  product_id: number
  variant_id?: number
  placements: string[]
  options?: {
    background_color?: string
    design_size?: 'small' | 'medium' | 'large'
    design_position?: 'center' | 'top' | 'bottom'
  }
}

interface MockupResponse {
  mockups: Array<{
    placement: string
    mockup_url: string
    product_view: string
    printify_product_id: number
    printify_variant_id: number
    product_info: {
      title: string
      price: number
      color: string
      size: string
    }
    processing_info: {
      service_used: 'printify'
      processing_time: number
      cost: number
    }
  }>
  total_cost: number
  generation_time: number
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  const startTime = Date.now()

  try {
    // Get authenticated user
    const supabase = createSupabaseClient(req)
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ 
          error: 'Authentication required',
          message: 'Please log in to generate mockups'
        }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const requestBody: MockupRequest = await req.json()
    const { asset_url, product_id, variant_id, placements, options = {} } = requestBody

    console.log('🎨 PRINTIFY MOCKUP REQUEST:')
    console.log('User ID:', user.id)
    console.log('Asset URL:', asset_url)
    console.log('Product ID:', product_id)
    console.log('Variant ID:', variant_id)
    console.log('Placements:', placements)

    const PRINTIFY_API_TOKEN = Deno.env.get('PRINTIFY_API_TOKEN')
    const PRINTIFY_SHOP_ID = Deno.env.get('PRINTIFY_SHOP_ID')
    
    if (!PRINTIFY_API_TOKEN) {
      return new Response(
        JSON.stringify({ 
          error: 'Printify API configuration missing',
          message: 'PRINTIFY_API_TOKEN environment variable not set'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate required fields
    if (!asset_url || !product_id || !placements?.length) {
      return new Response(
        JSON.stringify({ 
          error: 'Missing required fields',
          message: 'asset_url, product_id, and placements are required',
          received: { asset_url: !!asset_url, product_id: !!product_id, placements: placements?.length }
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // First, get product details from Printify
    const productResponse = await fetch(`https://api.printify.com/v1/catalog/products/${product_id}.json`, {
      headers: {
        'Authorization': `Bearer ${PRINTIFY_API_TOKEN}`,
        'Content-Type': 'application/json'
      }
    })

    if (!productResponse.ok) {
      console.error('❌ Failed to fetch product details:', productResponse.status)
      return new Response(
        JSON.stringify({ 
          error: 'Product not found',
          message: `Failed to fetch product ${product_id} from Printify`
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const productData = await productResponse.json()
    console.log('✅ Product details retrieved:', productData.title)

    // Get default variant if not specified
    const targetVariant = variant_id 
      ? productData.variants.find((v: any) => v.id === variant_id)
      : productData.variants[0]

    if (!targetVariant) {
      return new Response(
        JSON.stringify({ 
          error: 'Variant not found',
          message: `Variant ${variant_id || 'default'} not found for product ${product_id}`
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Generate mockups for each placement
    const mockups = []
    let totalCost = 0

    for (const placement of placements) {
      console.log(`🖼️ Generating mockup for placement: ${placement}`)
      
      try {
        // Create mockup request payload for Printify
        const mockupPayload = {
          variant_ids: [targetVariant.id],
          format: 'jpg',
          files: [
            {
              placement: placement,
              file: {
                url: asset_url,
                type: 'image/png'
              }
            }
          ]
        }

        // Generate mockup via Printify API
        const mockupResponse = await fetch(`https://api.printify.com/v1/catalog/products/${product_id}/mockups.json`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${PRINTIFY_API_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(mockupPayload)
        })

        if (mockupResponse.ok) {
          const mockupData = await mockupResponse.json()
          console.log('✅ Printify mockup generated:', mockupData.length || 0, 'images')
          
          // Use the first mockup image
          const mockupUrl = mockupData[0]?.mockup_url || mockupData[0]?.url
          
          mockups.push({
            placement,
            mockup_url: mockupUrl || `https://via.placeholder.com/400x400?text=${placement}`,
            product_view: placement,
            printify_product_id: product_id,
            printify_variant_id: targetVariant.id,
            product_info: {
              title: productData.title,
              price: 19.99, // Default price - in real implementation, get from variant pricing
              color: targetVariant.options?.color || 'Default',
              size: targetVariant.options?.size || 'M'
            },
            processing_info: {
              service_used: 'printify',
              processing_time: Date.now() - startTime,
              cost: 0.25 // Estimated cost per mockup
            }
          })
          
          totalCost += 0.25
        } else {
          console.warn(`⚠️ Mockup generation failed for ${placement}:`, mockupResponse.status)
          
          // Create fallback mockup
          mockups.push({
            placement,
            mockup_url: `https://via.placeholder.com/400x400/4F46E5/FFFFFF?text=${encodeURIComponent(placement)}`,
            product_view: placement,
            printify_product_id: product_id,
            printify_variant_id: targetVariant.id,
            product_info: {
              title: productData.title,
              price: 19.99,
              color: targetVariant.options?.color || 'Default',
              size: targetVariant.options?.size || 'M'
            },
            processing_info: {
              service_used: 'fallback',
              processing_time: Date.now() - startTime,
              cost: 0
            }
          })
        }
      } catch (placementError) {
        console.error(`❌ Error generating mockup for ${placement}:`, placementError)
        
        // Create error fallback
        mockups.push({
          placement,
          mockup_url: asset_url, // Use original design as fallback
          product_view: placement,
          printify_product_id: product_id,
          printify_variant_id: targetVariant.id,
          product_info: {
            title: productData.title,
            price: 19.99,
            color: 'Default',
            size: 'M'
          },
          processing_info: {
            service_used: 'error_fallback',
            processing_time: Date.now() - startTime,
            cost: 0
          }
        })
      }
    }

    const response: MockupResponse = {
      mockups,
      total_cost: totalCost,
      generation_time: Date.now() - startTime
    }

    console.log('📤 MOCKUP GENERATION COMPLETE:', {
      mockups_generated: mockups.length,
      total_cost: totalCost,
      generation_time: `${Date.now() - startTime}ms`,
      printify_mockups: mockups.filter(m => m.processing_info.service_used === 'printify').length
    })

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('💥 Error in printify-mockups function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        message: 'Failed to generate mockups',
        details: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Inlined CORS utilities
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Max-Age': '86400',
}

function handleCors(req: Request) {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  return null
}

// Inlined Supabase client utility
function createSupabaseClient(req: Request) {
  return createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    {
      global: {
        headers: { Authorization: req.headers.get('Authorization')! },
      },
    }
  )
}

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
      service_used: 'printify' | 'fallback'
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
    const { asset_url, product_id, variant_id = 1, placements, options = {} } = requestBody

    console.log('🎨 PRINTIFY MOCKUP REQUEST:')
    console.log('User ID:', user.id)
    console.log('Asset URL:', asset_url)
    console.log('Product ID:', product_id)
    console.log('Variant ID:', variant_id)
    console.log('Placements:', placements)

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

    const PRINTIFY_API_KEY = Deno.env.get('PRINTIFY_API_KEY')
    
    // Generate mockups for each placement
    const mockups = []
    let totalCost = 0

    for (const placement of placements) {
      console.log(`🖼️ Generating mockup for placement: ${placement}`)
      
      try {
        let mockupUrl = ''
        let serviceUsed: 'printify' | 'fallback' = 'fallback'
        let processingCost = 0

        if (PRINTIFY_API_KEY) {
          // Try to use real Printify mockup generation
          try {
            console.log('🔗 Attempting Printify mockup generation...')
            
            // Step 1: Get product details to understand print areas
            const productResponse = await fetch(`https://api.printify.com/v1/catalog/blueprints/${product_id}.json`, {
              headers: {
                'Authorization': `Bearer ${PRINTIFY_API_KEY}`
              }
            })
            
            if (!productResponse.ok) {
              throw new Error(`Failed to fetch product details: ${productResponse.status}`)
            }
            
            const productData = await productResponse.json()
            
            // Step 2: Create mockup request with proper placement mapping
            const mockupRequest = {
              variant_ids: [variant_id],
              format: 'jpg',
              files: [{
                placement: placement,
                file_url: asset_url,
                file_type: 'png'
              }]
            }
            
            // Step 3: Generate mockup via Printify API
            const mockupResponse = await fetch(`https://api.printify.com/v1/mockup-generator.json`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${PRINTIFY_API_KEY}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify(mockupRequest)
            })
            
            if (!mockupResponse.ok) {
              throw new Error(`Mockup generation failed: ${mockupResponse.status}`)
            }
            
            const mockupData = await mockupResponse.json()
            
            // Extract mockup URL from response
            if (mockupData.mockups && mockupData.mockups.length > 0) {
              mockupUrl = mockupData.mockups[0].mockup_url
              serviceUsed = 'printify'
              processingCost = 0.25
              
              console.log('✅ Printify mockup generated:', mockupUrl)
            } else {
              throw new Error('No mockups returned from Printify')
            }
            
          } catch (printifyError) {
            console.warn('⚠️ Printify mockup failed, using fallback:', printifyError)
            // Fallback to composite URL approach
            mockupUrl = `https://images.printify.com/mockup-generator/composite?product=${product_id}&variant=${variant_id}&design=${encodeURIComponent(asset_url)}&placement=${placement}`
            serviceUsed = 'fallback'
            processingCost = 0
          }
        } else {
          console.log('🧪 No Printify API token, using fallback mockup')
          // Create a placeholder mockup URL
          mockupUrl = `https://via.placeholder.com/400x400/4F46E5/FFFFFF?text=${encodeURIComponent(`${placement} mockup`)}`
          serviceUsed = 'fallback'
          processingCost = 0
        }

        // Get real product info if we fetched product data
        let productInfo = {
          title: `Product ${product_id}`,
          price: 19.99,
          color: 'Default',
          size: 'M'
        }
        
        // If we have product data from Printify, use it
        if (serviceUsed === 'printify' && typeof productData !== 'undefined') {
          const variant = productData.variants?.find((v: any) => v.id === variant_id)
          productInfo = {
            title: `${productData.brand} ${productData.model}`,
            price: variant ? (variant.price / 100) : 19.99, // Convert from cents
            color: variant?.options?.color || 'Default',
            size: variant?.options?.size || 'M'
          }
        }

        mockups.push({
          placement,
          mockup_url: mockupUrl,
          product_view: placement,
          printify_product_id: product_id,
          printify_variant_id: variant_id,
          product_info: productInfo,
          processing_info: {
            service_used: serviceUsed,
            processing_time: Date.now() - startTime,
            cost: processingCost
          }
        })
        
        totalCost += processingCost

      } catch (placementError) {
        console.error(`❌ Error generating mockup for ${placement}:`, placementError)
        
        // Create error fallback
        mockups.push({
          placement,
          mockup_url: asset_url, // Use original design as ultimate fallback
          product_view: placement,
          printify_product_id: product_id,
          printify_variant_id: variant_id,
          product_info: {
            title: `Product ${product_id}`,
            price: 19.99,
            color: 'Default',
            size: 'M'
          },
          processing_info: {
            service_used: 'fallback',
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
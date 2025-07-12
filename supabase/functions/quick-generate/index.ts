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

interface QuickGenerateRequest {
  prompt: string
  user_id?: string
  auto_product_creation?: boolean
}

interface QuickGenerateResponse {
  success: boolean
  design_id: string
  asset_url: string
  original_prompt: string
  enhanced_prompt?: string
  design_analysis: Record<string, unknown>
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

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  const startTime = Date.now()

  try {
    const supabase = createSupabaseClient(req)
    const requestBody: QuickGenerateRequest = await req.json()
    const { prompt, user_id, auto_product_creation = true } = requestBody

    console.log('🚀 QUICK GENERATE REQUEST:')
    console.log('Prompt:', prompt)
    console.log('User ID:', user_id)
    console.log('Auto product creation:', auto_product_creation)

    // Validate required fields
    if (!prompt?.trim()) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Missing required prompt',
          message: 'Please provide a design prompt'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Step 1: Generate AI Design
    console.log('🎨 Step 1: Generating AI design...')
    
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')
    
    if (!OPENAI_API_KEY) {
      throw new Error('OpenAI API key not configured. Please add OPENAI_API_KEY environment variable.')
    }

    // Enhanced prompt for t-shirt design
    const enhancedPrompt = `Create a t-shirt design: ${prompt}, vector-style illustration, high quality, print-ready, transparent background, centered composition, suitable for apparel printing`
    
    console.log('📝 Enhanced prompt:', enhancedPrompt)

    // Generate design with OpenAI DALL-E 3
    const openaiResponse = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: enhancedPrompt,
        n: 1,
        size: '1024x1024',
        quality: 'standard',
        response_format: 'url'
      })
    })

    if (!openaiResponse.ok) {
      const errorData = await openaiResponse.json()
      throw new Error(`OpenAI DALL-E failed: ${openaiResponse.status} - ${errorData.error?.message || 'Unknown error'}`)
    }

    const openaiData = await openaiResponse.json()
    const imageUrl = openaiData.data[0]?.url

    if (!imageUrl) {
      throw new Error('No image URL returned from OpenAI DALL-E')
    }

    // Download and convert to base64
    const imageResponse = await fetch(imageUrl)
    if (!imageResponse.ok) {
      throw new Error('Failed to download generated image')
    }
    
    const imageBuffer = await imageResponse.arrayBuffer()
    const imageBase64 = btoa(String.fromCharCode(...new Uint8Array(imageBuffer)))
    const assetUrl = `data:image/png;base64,${imageBase64}`
    
    const aiDesign = {
      asset_url: assetUrl,
      original_prompt: prompt,
      enhanced_prompt: enhancedPrompt,
      design_analysis: {
        detected_style: 'ai-generated',
        detected_category: 'graphic',
        detected_mood: 'creative',
        detected_colors: ['multi-color'],
        suggestions: ['Design ready for printing', 'High quality AI generated']
      },
      ai_service: 'openai-dalle-3',
      status: 'success'
    }

    console.log('✅ AI design generated successfully')
      
    // Step 2: Save design to database if user provided
    let designId = `guest-quick-${Date.now()}`
    
    if (user_id) {
      try {
        const { data: savedDesign } = await supabase
          .from('designs')
          .insert({
            user_id: user_id,
            prompt: prompt,
            asset_url: aiDesign.asset_url,
            enhanced_prompt: aiDesign.enhanced_prompt,
            ai_service: 'openai-dalle-3',
            status: 'completed'
          })
          .select('id')
          .single()

        if (savedDesign) {
          designId = savedDesign.id
        }
      } catch (dbError) {
        console.warn('Failed to save design:', dbError)
      }
    }

    // Step 3: Get default product for instant checkout
    const { data: defaultProduct } = await supabase
      .from('printify_product_cache')
      .select('*')
      .eq('is_available', true)
      .order('popularity_score', { ascending: false })
      .limit(1)
      .single()

    const response: QuickGenerateResponse = {
      success: true,
      design_id: designId,
      asset_url: aiDesign.asset_url,
      original_prompt: aiDesign.original_prompt,
      enhanced_prompt: aiDesign.enhanced_prompt,
      design_analysis: aiDesign.design_analysis,
      product_info: defaultProduct ? {
        product_id: defaultProduct.id,
        blueprint_id: defaultProduct.blueprint_id,
        title: defaultProduct.title,
        base_price: defaultProduct.base_price
      } : undefined,
      ai_service: 'openai-dalle-3',
      processing_time_ms: Date.now() - startTime,
      message: 'AI design generated successfully with OpenAI DALL-E'
    }

      return new Response(
        JSON.stringify(response),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Real Stability AI generation
    const enhancedPrompt = `${prompt}, t-shirt design, high quality, clean background, vector style, suitable for printing`
    
    console.log('🤖 Generating with Stability AI...')
    console.log('Enhanced prompt:', enhancedPrompt)
    
    const stabilityResponse = await fetch('https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${STABILITY_API_KEY}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        text_prompts: [
          { text: enhancedPrompt, weight: 1 },
          { text: 'blurry, low quality, distorted, watermark, signature', weight: -0.5 }
        ],
        cfg_scale: 7,
        height: 1024,
        width: 1024,
        samples: 1,
        steps: 30
      })
    })

    if (!stabilityResponse.ok) {
      const error = await stabilityResponse.text()
      console.error('❌ Stability AI API error:', error)
      throw new Error(`Stability AI failed: ${stabilityResponse.status}`)
    }

    const stabilityData = await stabilityResponse.json()
    const imageBase64 = stabilityData.artifacts[0]?.base64

    if (!imageBase64) {
      throw new Error('No image data returned from Stability AI')
    }

    // Convert base64 to data URL
    const assetUrl = `data:image/png;base64,${imageBase64}`

    console.log('✅ AI design generated successfully')

    // Step 2: Save design to database (if user provided)
    let designId = `guest-${Date.now()}`
    
    if (user_id) {
      try {
        const { data: savedDesign, error: saveError } = await supabase
          .from('designs')
          .insert({
            user_id,
            prompt,
            asset_url: assetUrl,
            enhanced_prompt: enhancedPrompt,
            ai_service: 'stability-ai',
            status: 'completed'
          })
          .select('id')
          .single()

        if (!saveError && savedDesign) {
          designId = savedDesign.id
          console.log('💾 Design saved to database:', designId)
        }
      } catch (dbError) {
        console.warn('⚠️ Failed to save design to database:', dbError)
        // Continue with guest flow
      }
    }

    // Step 3: Get default product for instant checkout
    console.log('📦 Step 3: Getting default product...')
    
    const { data: defaultProduct } = await supabase
      .from('printify_product_cache')
      .select('*')
      .eq('is_available', true)
      .order('popularity_score', { ascending: false })
      .limit(1)
      .single()

    // Step 4: Generate basic mockup (optional)
    let mockupUrl = assetUrl // Use original as fallback
    
    if (auto_product_creation && defaultProduct) {
      console.log('🖼️ Step 4: Creating product mockup...')
      
      try {
        // This would integrate with Printify mockup API
        // For now, using the original asset as mockup
        mockupUrl = assetUrl
        console.log('✅ Mockup created (using original asset)')
      } catch (mockupError) {
        console.warn('⚠️ Mockup generation failed:', mockupError)
        // Continue without mockup
      }
    }

    // Build response
    const response: QuickGenerateResponse = {
      success: true,
      design_id: designId,
      asset_url: assetUrl,
      original_prompt: prompt,
      enhanced_prompt: enhancedPrompt,
      design_analysis: {
        detected_style: 'ai-generated',
        detected_category: 'custom',
        detected_mood: 'creative',
        detected_colors: ['various'],
        suggestions: ['Design ready for printing']
      },
      product_info: defaultProduct ? {
        product_id: defaultProduct.id,
        blueprint_id: defaultProduct.blueprint_id,
        title: defaultProduct.title,
        base_price: defaultProduct.base_price
      } : undefined,
      mockup_url: mockupUrl,
      ai_service: 'stability-ai',
      processing_time_ms: Date.now() - startTime,
      message: 'Design generated successfully and ready for purchase'
    }

    console.log('🎉 Quick generation completed:', {
      design_id: designId,
      processing_time: response.processing_time_ms + 'ms',
      has_product: !!defaultProduct
    })

    return new Response(
      JSON.stringify(response),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('💥 Error in quick-generate function:', error)
    
    const processingTime = Date.now() - startTime
    
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Generation failed',
        message: error.message,
        processing_time_ms: processingTime,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
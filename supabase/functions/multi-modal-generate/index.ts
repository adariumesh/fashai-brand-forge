import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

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

interface MultiModalRequest {
  text_prompt: string
  images?: Array<{
    data: string
    filename: string
  }>
  style_modifiers?: string[]
  color_mood?: string
  creative_combination?: string
  user_id?: string
}

interface MultiModalResponse {
  success: boolean
  design_id: string
  asset_url: string
  original_prompt: string
  enhanced_prompt: string
  analysis: {
    detected_elements: string[]
    applied_styles: string[]
    color_palette: string[]
    composition_notes: string
  }
  processing_info: {
    ai_service: string
    processing_time_ms: number
  }
}

serve(async (req) => {
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  const startTime = Date.now()

  try {
    const supabase = createSupabaseClient(req)
    const requestBody: MultiModalRequest = await req.json()
    
    console.log('🎨 MULTI-MODAL GENERATE REQUEST:', requestBody.text_prompt)

    // Simple prompt enhancement
    const enhancedPrompt = `Create a professional t-shirt design: ${requestBody.text_prompt}. CRITICAL: isolated on transparent background, no background elements, print-ready design for t-shirts. High contrast, centered composition.`
    
    console.log('📝 Enhanced prompt:', enhancedPrompt)

    // Generate design using OpenAI DALL-E
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY') || 
                          Deno.env.get('VITE_OPENAI_API_KEY') || 
                          Deno.env.get('OPENAI_SECRET_KEY')
    
    console.log('🔑 API Key check:', {
      has_OPENAI_API_KEY: !!Deno.env.get('OPENAI_API_KEY'),
      has_VITE_OPENAI_API_KEY: !!Deno.env.get('VITE_OPENAI_API_KEY'),
      has_OPENAI_SECRET_KEY: !!Deno.env.get('OPENAI_SECRET_KEY'),
      final_key_available: !!OPENAI_API_KEY,
      env_vars_count: Object.keys(Deno.env.toObject()).length
    })
    
    if (!OPENAI_API_KEY) {
      throw new Error('OpenAI API key not configured. Tried: OPENAI_API_KEY, VITE_OPENAI_API_KEY, OPENAI_SECRET_KEY')
    }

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
        quality: 'hd',
        style: 'natural',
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

    // Use the direct image URL instead of converting to base64 to avoid stack overflow
    const assetUrl = imageUrl
    
    console.log('✅ Using direct image URL:', imageUrl.substring(0, 50) + '...')

    // Save to database if user provided
    let designId = `guest-multi-modal-${Date.now()}`
    
    if (requestBody.user_id) {
      try {
        const { data: savedDesign } = await supabase
          .from('designs')
          .insert({
            user_id: requestBody.user_id,
            prompt: requestBody.text_prompt,
            asset_url: assetUrl,
            enhanced_prompt: enhancedPrompt,
            ai_service: 'openai-dalle-3',
            status: 'completed',
            design_metadata: {
              multi_modal: true,
              image_count: requestBody.images?.length || 0,
              styles: requestBody.style_modifiers,
              color_mood: requestBody.color_mood
            }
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

    // Build response
    const response: MultiModalResponse = {
      success: true,
      design_id: designId,
      asset_url: assetUrl,
      original_prompt: requestBody.text_prompt,
      enhanced_prompt: enhancedPrompt,
      analysis: {
        detected_elements: ['t-shirt-design'],
        applied_styles: requestBody.style_modifiers || [],
        color_palette: [],
        composition_notes: 'Professional t-shirt design composition'
      },
      processing_info: {
        ai_service: 'openai-dalle-3',
        processing_time_ms: Date.now() - startTime
      }
    }

    console.log('✅ Multi-modal generation completed:', designId)

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('💥 Error in multi-modal generation:', error)
    
    return new Response(JSON.stringify({
      success: false,
      error: 'Multi-modal generation failed',
      message: error.message,
      processing_time_ms: Date.now() - startTime
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
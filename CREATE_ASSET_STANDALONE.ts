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

interface CreateAssetRequest {
  prompt: string
  style?: string
  category?: string
  colors?: string[]
  mood?: string
  userId?: string
  removeBackground?: boolean
  mock?: boolean
}

interface CreateAssetResponse {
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
  ai_service?: string
  status: string
  message?: string
  design_id?: string
  processing_time_ms: number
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
          message: 'Please log in to create designs'
        }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const requestBody: CreateAssetRequest = await req.json()
    const { 
      prompt, 
      style, 
      category, 
      colors, 
      mood, 
      removeBackground = true,
      mock = false
    } = requestBody

    console.log('🎨 CREATE ASSET REQUEST:')
    console.log('User ID:', user.id)
    console.log('Prompt:', prompt)
    console.log('Style:', style)
    console.log('Remove background:', removeBackground)
    console.log('Mock mode:', mock)

    // Validate required fields
    if (!prompt?.trim()) {
      return new Response(
        JSON.stringify({
          error: 'Missing required prompt',
          message: 'Please provide a design prompt'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Enhanced prompt for t-shirt design
    const enhancedPrompt = `${prompt}, t-shirt design, high quality, clean background, vector style, suitable for printing, professional design`
    
    let asset_url: string
    let ai_service: string
    let design_analysis: {
      detected_style?: string
      detected_category?: string
      detected_mood?: string
      detected_colors?: string[]
      suggestions?: string[]
    }

    if (mock) {
      // Mock mode - return placeholder
      asset_url = `https://via.placeholder.com/1024x1024/4F46E5/FFFFFF?text=${encodeURIComponent(prompt.slice(0, 20))}`
      ai_service = 'mock'
      design_analysis = {
        detected_style: style || 'modern',
        detected_category: category || 'graphic',
        detected_mood: mood || 'creative',
        detected_colors: colors || ['blue', 'white'],
        suggestions: ['Try adding more details', 'Consider color variations']
      }
      console.log('⚠️ Using mock mode')
    } else {
      // Try Stability AI first
      const STABILITY_API_KEY = Deno.env.get('STABILITY_API_KEY')
      
      if (STABILITY_API_KEY) {
        try {
          console.log('🤖 Using Stability AI for image generation')
          
          const response = await fetch('https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image', {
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

          if (!response.ok) {
            throw new Error(`Stability AI error: ${response.status} ${response.statusText}`)
          }

          const data = await response.json()
          const imageBase64 = data.artifacts[0]?.base64

          if (!imageBase64) {
            throw new Error('No image data returned from Stability AI')
          }

          // Save to Supabase Storage
          const imageBuffer = Uint8Array.from(atob(imageBase64), c => c.charCodeAt(0))
          const fileName = `design-${user.id}-${Date.now()}.png`
          
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('design-assets')
            .upload(fileName, imageBuffer, {
              contentType: 'image/png',
              upsert: false
            })

          if (uploadError) {
            console.error('Storage upload error:', uploadError)
            // Fallback to base64 data URL
            asset_url = `data:image/png;base64,${imageBase64}`
          } else {
            // Get public URL
            const { data: publicUrlData } = supabase.storage
              .from('design-assets')
              .getPublicUrl(fileName)
            asset_url = publicUrlData.publicUrl
          }

          ai_service = 'stability-ai'
          design_analysis = {
            detected_style: style || 'ai-generated',
            detected_category: category || 'digital-art',
            detected_mood: mood || 'creative',
            detected_colors: colors || ['various'],
            suggestions: ['Design optimized for printing', 'High resolution suitable for t-shirts']
          }

          console.log('✅ Stability AI generation successful')
          
        } catch (error) {
          console.error('❌ Stability AI failed:', error)
          // Fallback to mock
          asset_url = `https://via.placeholder.com/1024x1024/FF6B6B/FFFFFF?text=AI+Error+${encodeURIComponent(prompt.slice(0, 10))}`
          ai_service = 'fallback'
          design_analysis = {
            detected_style: 'fallback',
            detected_category: 'placeholder',
            detected_mood: 'neutral',
            detected_colors: ['red', 'white'],
            suggestions: ['AI service temporarily unavailable', 'Try again in a moment']
          }
        }
      } else {
        // No API key - use enhanced placeholder
        asset_url = `https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=1024&h=1024&fit=crop&q=80&txt=${encodeURIComponent(prompt)}`
        ai_service = 'placeholder'
        design_analysis = {
          detected_style: style || 'placeholder',
          detected_category: category || 'stock-photo',
          detected_mood: mood || 'neutral',
          detected_colors: colors || ['black', 'white'],
          suggestions: ['Configure STABILITY_API_KEY for AI generation', 'Using placeholder image']
        }
        console.log('⚠️ No AI API key - using placeholder')
      }
    }

    // Save design to database
    const designData = {
      user_id: user.id,
      prompt: prompt,
      enhanced_prompt: enhancedPrompt,
      asset_url: asset_url,
      style: style,
      category: category,
      mood: mood,
      colors: colors,
      ai_service: ai_service,
      design_analysis: design_analysis,
      processing_time_ms: Date.now() - startTime,
      status: 'completed'
    }

    const { data: savedDesign, error: saveError } = await supabase
      .from('designs')
      .insert(designData)
      .select('id')
      .single()

    if (saveError) {
      console.error('❌ Failed to save design:', saveError)
    } else {
      console.log('✅ Design saved to database:', savedDesign?.id)
    }

    // Prepare response
    const response: CreateAssetResponse = {
      asset_url: asset_url,
      original_prompt: prompt,
      enhanced_prompt: enhancedPrompt,
      design_analysis: design_analysis,
      ai_service: ai_service,
      status: 'success',
      message: `Design created successfully using ${ai_service}`,
      design_id: savedDesign?.id,
      processing_time_ms: Date.now() - startTime
    }

    console.log('📤 Sending response:', {
      ...response,
      asset_url: response.asset_url.substring(0, 50) + '...'
    })

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('💥 Error in create-asset function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        message: 'An unexpected error occurred while creating the design',
        details: error.message,
        processing_time_ms: Date.now() - startTime
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
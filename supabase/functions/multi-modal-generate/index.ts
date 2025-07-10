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

interface MultiModalRequest {
  text_prompt: string
  images?: Array<{
    data: string // base64 encoded
    filename: string
    analysis_type?: 'style' | 'content' | 'reference'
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
    image_analysis_results?: Record<string, unknown>[]
  }
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  const startTime = Date.now()

  try {
    const supabase = createSupabaseClient(req)
    const requestBody: MultiModalRequest = await req.json()
    
    console.log('🎨 MULTI-MODAL GENERATE REQUEST:')
    console.log('Text prompt:', requestBody.text_prompt)
    console.log('Images:', requestBody.images?.length || 0)
    console.log('Style modifiers:', requestBody.style_modifiers)
    console.log('Color mood:', requestBody.color_mood)

    // Step 1: Analyze uploaded images if any
    let imageAnalysisResults: Record<string, unknown>[] = []
    if (requestBody.images && requestBody.images.length > 0) {
      console.log('🔍 Analyzing uploaded images...')
      imageAnalysisResults = await analyzeImages(requestBody.images)
    }

    // Step 2: Build enhanced prompt
    const enhancedPrompt = buildEnhancedPrompt(
      requestBody.text_prompt,
      imageAnalysisResults,
      requestBody.style_modifiers,
      requestBody.color_mood,
      requestBody.creative_combination
    )
    
    console.log('📝 Enhanced prompt:', enhancedPrompt)

    // Step 3: Generate design using Stability AI
    const STABILITY_API_KEY = Deno.env.get('STABILITY_API_KEY')
    
    if (!STABILITY_API_KEY) {
      // Fallback to mock for testing
      const mockResponse: MultiModalResponse = {
        success: true,
        design_id: `multi-modal-${Date.now()}`,
        asset_url: `https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=512&h=512&fit=crop&q=80&txt=${encodeURIComponent(enhancedPrompt)}`,
        original_prompt: requestBody.text_prompt,
        enhanced_prompt: enhancedPrompt,
        analysis: {
          detected_elements: extractDetectedElements(imageAnalysisResults),
          applied_styles: requestBody.style_modifiers || [],
          color_palette: extractColorPalette(requestBody.color_mood),
          composition_notes: generateCompositionNotes(requestBody)
        },
        processing_info: {
          ai_service: 'mock-multi-modal',
          processing_time_ms: Date.now() - startTime,
          image_analysis_results: imageAnalysisResults
        }
      }

      return new Response(JSON.stringify(mockResponse), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Real AI generation with Stability AI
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
          { text: 'blurry, low quality, background, distorted, watermark', weight: -0.5 }
        ],
        cfg_scale: 7,
        height: 1024,
        width: 1024,
        samples: 1,
        steps: 30
      })
    })

    if (!stabilityResponse.ok) {
      throw new Error(`Stability AI failed: ${stabilityResponse.status}`)
    }

    const stabilityData = await stabilityResponse.json()
    const imageBase64 = stabilityData.artifacts[0]?.base64

    if (!imageBase64) {
      throw new Error('No image data returned from Stability AI')
    }

    const assetUrl = `data:image/png;base64,${imageBase64}`

    // Step 4: Save to database if user provided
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
            ai_service: 'stability-ai-multi-modal',
            status: 'completed',
            design_metadata: {
              multi_modal: true,
              image_count: requestBody.images?.length || 0,
              styles: requestBody.style_modifiers,
              color_mood: requestBody.color_mood,
              analysis: imageAnalysisResults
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

    // Step 5: Build response
    const response: MultiModalResponse = {
      success: true,
      design_id: designId,
      asset_url: assetUrl,
      original_prompt: requestBody.text_prompt,
      enhanced_prompt: enhancedPrompt,
      analysis: {
        detected_elements: extractDetectedElements(imageAnalysisResults),
        applied_styles: requestBody.style_modifiers || [],
        color_palette: extractColorPalette(requestBody.color_mood),
        composition_notes: generateCompositionNotes(requestBody)
      },
      processing_info: {
        ai_service: 'stability-ai-multi-modal',
        processing_time_ms: Date.now() - startTime,
        image_analysis_results: imageAnalysisResults
      }
    }

    console.log('✅ Multi-modal generation completed:', {
      design_id: designId,
      processing_time: response.processing_info.processing_time_ms + 'ms',
      images_processed: requestBody.images?.length || 0
    })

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

// Helper functions
function analyzeImages(images: Array<{data: string, filename: string}>): Promise<Record<string, unknown>[]> {
  // Simple image analysis - in production would use vision AI
  return Promise.resolve(images.map(img => ({
    filename: img.filename,
    detected_elements: ['user_reference'],
    style_hints: ['uploaded_content'],
    dominant_colors: ['#placeholder'],
    composition: 'reference_material'
  })))
}

function buildEnhancedPrompt(
  textPrompt: string,
  imageAnalysis: Record<string, unknown>[],
  styleModifiers?: string[],
  colorMood?: string,
  creativeCombination?: string
): string {
  let enhanced = `Create a t-shirt design: ${textPrompt}`
  
  if (styleModifiers && styleModifiers.length > 0) {
    enhanced += `, in ${styleModifiers.join(' and ')} style`
  }
  
  if (colorMood) {
    const colorMap: Record<string, string> = {
      neon: 'bright neon colors, glowing effects',
      pastel: 'soft pastel colors, dreamy tones',
      monochrome: 'black and white, grayscale',
      vibrant: 'bold vibrant colors, high saturation',
      earth: 'natural earth tones, organic colors'
    }
    enhanced += `, using ${colorMap[colorMood] || colorMood} color palette`
  }
  
  if (imageAnalysis.length > 0) {
    enhanced += `, incorporating elements from ${imageAnalysis.length} reference image(s)`
  }
  
  if (creativeCombination) {
    enhanced += `, ${creativeCombination}`
  }
  
  enhanced += `, transparent background, high quality, print-ready, vector-style illustration`
  
  return enhanced
}

function extractDetectedElements(imageAnalysis: Record<string, unknown>[]): string[] {
  const elements = imageAnalysis.flatMap(analysis => analysis.detected_elements || [])
  return [...new Set(elements)]
}

function extractColorPalette(colorMood?: string): string[] {
  const palettes: Record<string, string[]> = {
    neon: ['#FF00FF', '#00FFFF', '#FFFF00', '#FF4500'],
    pastel: ['#FFB6C1', '#E6E6FA', '#98FB98', '#F0E68C'],
    monochrome: ['#000000', '#FFFFFF', '#808080'],
    vibrant: ['#FF4500', '#32CD32', '#1E90FF', '#FFD700'],
    earth: ['#8B4513', '#DEB887', '#6B8E23', '#CD853F']
  }
  
  return colorMood ? palettes[colorMood] || [] : []
}

function generateCompositionNotes(request: MultiModalRequest): string {
  const notes = []
  
  if (request.images && request.images.length > 0) {
    notes.push(`${request.images.length} reference images incorporated`)
  }
  
  if (request.style_modifiers && request.style_modifiers.length > 0) {
    notes.push(`${request.style_modifiers.join(', ')} styling applied`)
  }
  
  if (request.color_mood) {
    notes.push(`${request.color_mood} color mood`)
  }
  
  return notes.join('. ') || 'Multi-modal design composition'
}

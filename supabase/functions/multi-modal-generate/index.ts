import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Import advanced prompt engineering
interface DesignPromptConfig {
  userPrompt: string
  style?: 'minimalist' | 'vintage' | 'modern' | 'artistic' | 'bold'
  category?: 'text' | 'graphic' | 'illustration' | 'logo' | 'pattern'
  colors?: string[]
  mood?: 'professional' | 'casual' | 'edgy' | 'playful' | 'elegant'
}

class PromptEngineer {
  static enhanceForTShirtDesign(config: DesignPromptConfig): string {
    const { userPrompt, style = 'modern', category = 'graphic', colors, mood = 'casual' } = config

    // Base requirements for t-shirt designs
    const baseRequirements = [
      "transparent background",
      "no background",
      "isolated on transparent",
      "cutout style",
      "high contrast",
      "print-ready",
      "300 DPI resolution",
      "centered composition",
      "scalable vector-style design"
    ]

    // Style-specific enhancements
    const styleEnhancements = {
      minimalist: "clean lines, simple shapes, lots of white space, minimal color palette",
      vintage: "retro typography, aged textures, classic color schemes, worn effect",
      modern: "contemporary design, sharp edges, current trends, sleek appearance",
      artistic: "creative expression, painterly effects, artistic flair, unique composition",
      bold: "strong visual impact, thick lines, high contrast, attention-grabbing"
    }

    // Category-specific guidance
    const categoryGuidance = {
      text: "focus on typography hierarchy, readable fonts, balanced letter spacing",
      graphic: "clear iconic imagery, strong visual metaphors, symbolic representation",
      illustration: "detailed artwork, cohesive style, narrative elements",
      logo: "brand-appropriate, memorable, works at small sizes, professional",
      pattern: "repeating elements, seamless tiling, rhythmic composition"
    }

    // Color guidance
    const colorGuidance = colors && colors.length > 0 
      ? `using primarily ${colors.join(', ')} colors`
      : "optimized color palette for screen printing (maximum 4 colors)"

    // Mood-based tone
    const moodTones = {
      professional: "corporate appropriate, refined, sophisticated",
      casual: "approachable, everyday wear, comfortable",
      edgy: "rebellious, alternative, street-style",
      playful: "fun, energetic, youthful, engaging",
      elegant: "refined, upscale, premium, tasteful"
    }

    const enhancedPrompt = `
Create a ${style} t-shirt design: ${userPrompt}

CRITICAL: This design is for print-on-demand t-shirts. The design MUST be isolated on a completely transparent background with NO visible background elements.

Design Requirements:
- ${baseRequirements.join(', ')}
- ${styleEnhancements[style]}
- ${categoryGuidance[category]}
- ${colorGuidance}
- ${moodTones[mood]} aesthetic

Technical Specifications:
- Format: PNG with transparent/no background (crucial for POD)
- Dimensions: 4000x4000 pixels minimum
- Color mode: RGB
- Style: Vector-like clarity, suitable for screen printing
- Composition: Centered, isolated design element only
- Background: Completely transparent (alpha channel)

POD Requirements:
- Design element only, no background scenery
- Clean cutout style for professional printing
- High contrast against any fabric color
- Ready for commercial t-shirt printing
- Scalable from small to large shirt sizes
    `.trim()

    return enhancedPrompt
  }

  static analyzePrompt(userPrompt: string): Partial<DesignPromptConfig> {
    const lowerPrompt = userPrompt.toLowerCase()
    
    // Detect style preferences
    let style: DesignPromptConfig['style'] = 'modern'
    if (lowerPrompt.includes('minimal') || lowerPrompt.includes('simple') || lowerPrompt.includes('clean')) {
      style = 'minimalist'
    } else if (lowerPrompt.includes('vintage') || lowerPrompt.includes('retro') || lowerPrompt.includes('classic')) {
      style = 'vintage'
    } else if (lowerPrompt.includes('artistic') || lowerPrompt.includes('creative') || lowerPrompt.includes('art')) {
      style = 'artistic'
    } else if (lowerPrompt.includes('bold') || lowerPrompt.includes('strong') || lowerPrompt.includes('impact')) {
      style = 'bold'
    }

    // Detect category
    let category: DesignPromptConfig['category'] = 'graphic'
    if (lowerPrompt.includes('text') || lowerPrompt.includes('quote') || lowerPrompt.includes('saying') || lowerPrompt.includes('typography')) {
      category = 'text'
    } else if (lowerPrompt.includes('logo') || lowerPrompt.includes('brand')) {
      category = 'logo'
    } else if (lowerPrompt.includes('pattern') || lowerPrompt.includes('repeat')) {
      category = 'pattern'
    } else if (lowerPrompt.includes('illustration') || lowerPrompt.includes('drawing') || lowerPrompt.includes('artwork')) {
      category = 'illustration'
    }

    // Detect mood
    let mood: DesignPromptConfig['mood'] = 'casual'
    if (lowerPrompt.includes('professional') || lowerPrompt.includes('business') || lowerPrompt.includes('corporate')) {
      mood = 'professional'
    } else if (lowerPrompt.includes('edgy') || lowerPrompt.includes('rebel') || lowerPrompt.includes('punk')) {
      mood = 'edgy'
    } else if (lowerPrompt.includes('fun') || lowerPrompt.includes('playful') || lowerPrompt.includes('cute')) {
      mood = 'playful'
    } else if (lowerPrompt.includes('elegant') || lowerPrompt.includes('luxury') || lowerPrompt.includes('premium')) {
      mood = 'elegant'
    }

    // Extract color mentions
    const colorWords = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'black', 'white', 'gray', 'brown']
    const mentionedColors = colorWords.filter(color => lowerPrompt.includes(color))

    return {
      style,
      category,
      mood,
      colors: mentionedColors.length > 0 ? mentionedColors : undefined
    }
  }
}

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

    // Step 2: Build enhanced prompt using advanced prompt engineering
    const promptAnalysis = PromptEngineer.analyzePrompt(requestBody.text_prompt)
    
    // Extract colors from color_mood parameter
    const colorMoodColors = requestBody.color_mood ? [requestBody.color_mood] : undefined
    
    // Build professional prompt configuration
    const promptConfig: DesignPromptConfig = {
      userPrompt: requestBody.text_prompt,
      style: promptAnalysis.style,
      category: promptAnalysis.category,
      mood: promptAnalysis.mood,
      colors: promptAnalysis.colors || colorMoodColors
    }
    
    // Add style modifiers if provided
    if (requestBody.style_modifiers && requestBody.style_modifiers.length > 0) {
      promptConfig.userPrompt += `, ${requestBody.style_modifiers.join(', ')} style`
    }
    
    // Add creative combination if provided
    if (requestBody.creative_combination) {
      promptConfig.userPrompt += `, ${requestBody.creative_combination}`
    }
    
    // Add image analysis context if available
    if (imageAnalysisResults.length > 0) {
      promptConfig.userPrompt += `, incorporating elements from ${imageAnalysisResults.length} reference image(s)`
    }
    
    const enhancedPrompt = PromptEngineer.enhanceForTShirtDesign(promptConfig)
    
    console.log('📝 Enhanced prompt:', enhancedPrompt)

    // Step 3: Generate design using OpenAI DALL-E
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')
    
    if (!OPENAI_API_KEY) {
      throw new Error('OpenAI API key not configured. Please add OPENAI_API_KEY environment variable.')
    }

    // Real AI generation with OpenAI DALL-E 3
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
        size: '1024x1024', // DALL-E 3 max for square format
        quality: 'hd', // Use HD quality for print-ready assets
        style: 'natural', // Natural style for commercial designs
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

    // Download the image and convert to base64 for storage
    const imageResponse = await fetch(imageUrl)
    if (!imageResponse.ok) {
      throw new Error('Failed to download generated image')
    }
    
    const imageBuffer = await imageResponse.arrayBuffer()
    const imageBase64 = btoa(String.fromCharCode(...new Uint8Array(imageBuffer)))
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
            ai_service: 'openai-dalle-3',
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
        ai_service: 'openai-dalle-3',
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

// Helper functions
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
  
  return notes.join('. ') || 'Professional multi-modal t-shirt design composition'
}

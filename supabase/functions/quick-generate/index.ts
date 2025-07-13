import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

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

    // Use advanced prompt engineering for industry-standard results
    const promptAnalysis = PromptEngineer.analyzePrompt(prompt)
    
    const promptConfig: DesignPromptConfig = {
      userPrompt: prompt,
      style: promptAnalysis.style,
      category: promptAnalysis.category,
      mood: promptAnalysis.mood,
      colors: promptAnalysis.colors
    }
    
    const enhancedPrompt = PromptEngineer.enhanceForTShirtDesign(promptConfig)
    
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
        detected_style: promptAnalysis.style || 'modern',
        detected_category: promptAnalysis.category || 'graphic',
        detected_mood: promptAnalysis.mood || 'casual',
        detected_colors: promptAnalysis.colors || ['multi-color'],
        suggestions: ['Print-ready design with industry standards', 'Professional POD quality', 'Optimized for t-shirt printing']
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
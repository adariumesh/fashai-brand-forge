import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'
import { AIImageService } from '../_shared/ai-services.ts'

// CORS headers for frontend requests
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

// Surprise Me prompt templates for different styles
const surprisePrompts = {
  minimal: [
    "minimalist geometric design, simple lines, clean aesthetic",
    "modern abstract shapes, monochromatic color scheme",
    "zen-inspired minimalist art, peaceful simplicity",
    "bauhaus-style geometric composition, functional beauty",
    "scandinavian design elements, clean and modern"
  ],
  artistic: [
    "watercolor artistic splashes, creative expression",
    "hand-drawn illustration style, artistic flair",
    "abstract expressionist art, bold creative strokes",
    "mixed media artistic composition, layered textures",
    "contemporary art piece, creative and unique"
  ],
  nature: [
    "organic botanical illustration, natural beauty",
    "landscape-inspired design, earth tones and natural elements",
    "wildlife artistic representation, nature-focused",
    "floral pattern design, blooming natural elements",
    "mountain and forest scenery, outdoor adventure theme"
  ],
  urban: [
    "street art inspired design, urban culture",
    "city skyline silhouette, metropolitan vibe",
    "graffiti-style artistic expression, urban energy",
    "industrial design elements, modern city aesthetic",
    "urban photography style, street culture"
  ],
  retro: [
    "vintage 80s aesthetic, neon colors and retro vibes",
    "retro gaming inspired design, nostalgic elements",
    "vintage poster art style, classic design elements",
    "mid-century modern design, retro futuristic",
    "classic americana style, vintage appeal"
  ],
  tech: [
    "cyberpunk futuristic design, tech-inspired",
    "digital art composition, modern technology theme",
    "circuit board pattern design, electronic aesthetic",
    "holographic effect design, futuristic technology",
    "AI and robotics inspired art, tech innovation"
  ]
}

// Style enhancement prompts
const styleEnhancements = {
  'print-ready': ', high resolution, suitable for t-shirt printing, clear details',
  'vibrant': ', vibrant colors, high contrast, eye-catching',
  'subtle': ', soft colors, gentle tones, elegant presentation',
  'bold': ', bold design, strong visual impact, attention-grabbing',
  'professional': ', professional appearance, business-appropriate, clean design',
  'artistic': ', creative artistic style, expressive and unique',
  'fun': ', playful and fun, cheerful and energetic',
  'elegant': ', sophisticated and elegant, refined aesthetic'
}

// Design variation techniques
const variationTechniques = {
  'color-shift': 'change the color palette while maintaining the same composition',
  'style-transfer': 'convert to a different artistic style while keeping the core design',
  'composition-adjust': 'adjust the composition and layout while preserving the main elements',
  'detail-enhance': 'enhance details and add refinements to the original design',
  'mood-change': 'change the mood and atmosphere while keeping the basic concept',
  'texture-variation': 'apply different textures and visual effects to the design'
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { action, prompt, style, originalDesign, variationType, userPreferences } = await req.json()

    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )

    // Get user from authorization header (optional for testing)
    const authHeader = req.headers.get('Authorization')
    let user = null
    
    if (authHeader) {
      try {
        const { data: { user: authUser }, error: authError } = await supabaseClient.auth.getUser(
          authHeader.replace('Bearer ', '')
        )
        user = authUser
      } catch (error) {
        console.warn('Authentication failed, continuing without user:', error)
      }
    }
    
    // For testing purposes, create a mock user if no auth
    if (!user) {
      user = { id: 'test-user-id' }
    }

    let aiRequest: Record<string, unknown> = {
      width: 1024,
      height: 1024,
      quality: 'hd' as const
    }

    switch (action) {
      case 'surprise-me':
        // Generate random surprise design
        const availableCategories = Object.keys(surprisePrompts)
        const selectedCategory = availableCategories[Math.floor(Math.random() * availableCategories.length)]
        const categoryPrompts = surprisePrompts[selectedCategory as keyof typeof surprisePrompts]
        const randomPrompt = categoryPrompts[Math.floor(Math.random() * categoryPrompts.length)]
        
        // Add style enhancement if specified
        const enhancement = style ? styleEnhancements[style as keyof typeof styleEnhancements] || '' : ''
        
        aiRequest.prompt = `${randomPrompt}${enhancement}, perfect for t-shirt design, isolated on transparent background`
        aiRequest.negativePrompt = 'text, words, letters, watermark, signature, blurry, low quality'
        break

      case 'style-variation':
        // Generate variation of existing design
        if (!originalDesign || !variationType) {
          throw new Error('Original design and variation type required for style variation')
        }
        
        const technique = variationTechniques[variationType as keyof typeof variationTechniques]
        aiRequest.prompt = `${technique}: ${originalDesign}, t-shirt design, isolated on transparent background`
        aiRequest.negativePrompt = 'text, words, letters, watermark, signature, blurry, low quality'
        break

      case 'enhance-prompt':
        // Enhance user's prompt with creative suggestions
        if (!prompt) {
          throw new Error('Prompt required for enhancement')
        }
        
        const creativeEnhancement = ', creative and unique interpretation, artistic flair, visually striking'
        const printEnhancement = ', optimized for t-shirt printing, high contrast, clean lines'
        
        aiRequest.prompt = `${prompt}${creativeEnhancement}${printEnhancement}, isolated on transparent background`
        aiRequest.negativePrompt = 'text, words, letters, watermark, signature, blurry, low quality'
        break

      case 'smart-suggestions':
        // Generate smart design suggestions based on user preferences
        const suggestions: Record<string, unknown>[] = []
        const userStyles = userPreferences?.favoriteStyles || ['minimal', 'artistic']
        
        for (const userStyle of userStyles) {
          const stylePrompts = surprisePrompts[userStyle as keyof typeof surprisePrompts]
          if (stylePrompts) {
            const suggestion = stylePrompts[Math.floor(Math.random() * stylePrompts.length)]
            suggestions.push({
              category: userStyle,
              prompt: suggestion,
              enhanced: `${suggestion}${styleEnhancements['print-ready']}`
            })
          }
        }
        
        return new Response(
          JSON.stringify({
            success: true,
            suggestions: suggestions.slice(0, 3), // Return top 3 suggestions
            message: 'Smart suggestions generated successfully'
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )

      default:
        throw new Error(`Unknown action: ${action}`)
    }

    // Generate image with AI service
    console.log('Generating image with AI service...')
    const aiResponse = await AIImageService.generateImageWithConfig(aiRequest)
    
    // Store generation in database for analytics (optional)
    try {
      const { error: dbError } = await supabaseClient
        .from('ai_generations')
        .insert({
          user_id: user.id,
          prompt: aiRequest.prompt,
          negative_prompt: aiRequest.negativePrompt,
          service_used: aiResponse.service,
          action_type: action,
          style_category: style || null,
          variation_type: variationType || null,
          generation_data: {
            width: aiResponse.width,
            height: aiResponse.height,
            format: aiResponse.format,
            request_id: aiResponse.requestId
          }
        })

      if (dbError) {
        console.warn('Failed to store AI generation:', dbError)
      }
    } catch (error) {
      console.warn('Database storage failed:', error)
    }

    return new Response(
      JSON.stringify({
        success: true,
        image: aiResponse,
        metadata: {
          prompt: aiRequest.prompt,
          service: aiResponse.service,
          category: style || 'general',
          action: action
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('AI Surprise Me error:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'An unexpected error occurred'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
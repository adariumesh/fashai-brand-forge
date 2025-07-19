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

serve(async (req) => {
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    const { userPrompt, analysis, enhancementPrompt, userId } = await req.json()
    
    console.log('🚀 AI Prompt Enhancement Request:', { userPrompt, userId })
    
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')
    
    if (!OPENAI_API_KEY) {
      console.log('⚠️ OpenAI API key not configured, returning fallback enhancement')
      
      // Fallback enhancement when OpenAI is not configured
      const basicEnhancement = `${userPrompt}, high quality, detailed, professional design, transparent background, suitable for t-shirt printing, ${analysis?.suggestedStyle || 'digital-art'} style`
      
      const fallbackEnhancement = {
        enhancedPrompt: basicEnhancement,
        negativePrompt: 'background, low quality, blurry, watermark',
        qualityModifiers: ['high quality', 'detailed', 'professional'],
        commercialBoosters: ['trendy', 'appealing'],
        technicalSpecs: ['transparent background', 'print-ready', 'high contrast'],
        confidence: 0.6,
        reasoning: 'Basic enhancement applied - AI service not configured'
      }
      
      return new Response(
        JSON.stringify({ enhancement: JSON.stringify(fallbackEnhancement) }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Real GPT-4 enhancement
    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a master prompt engineer. Always respond with valid JSON that enhances creativity while maintaining commercial viability.'
          },
          {
            role: 'user',
            content: enhancementPrompt
          }
        ],
        temperature: 0.8,
        max_tokens: 1000
      })
    })

    if (!openaiResponse.ok) {
      throw new Error(`OpenAI API error: ${openaiResponse.status}`)
    }

    const openaiData = await openaiResponse.json()
    const enhancement = openaiData.choices[0]?.message?.content

    console.log('✅ AI Enhancement complete')

    return new Response(
      JSON.stringify({ enhancement }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ AI Enhancement error:', error)
    
    // Fallback on any error
    const { userPrompt, analysis } = await req.json().catch(() => ({ userPrompt: 'unknown', analysis: {} }))
    const basicEnhancement = `${userPrompt}, high quality, detailed, professional design, transparent background, suitable for t-shirt printing`
    
    const fallbackEnhancement = {
      enhancedPrompt: basicEnhancement,
      negativePrompt: 'background, low quality, blurry, watermark',
      qualityModifiers: ['high quality', 'detailed', 'professional'],
      commercialBoosters: ['trendy', 'appealing'],
      technicalSpecs: ['transparent background', 'print-ready', 'high contrast'],
      confidence: 0.6,
      reasoning: 'Fallback enhancement due to AI service error'
    }
    
    return new Response(
      JSON.stringify({ enhancement: JSON.stringify(fallbackEnhancement) }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
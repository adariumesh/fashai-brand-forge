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
    const { prompt, analysisPrompt, userId } = await req.json()
    
    console.log('🧠 AI Prompt Analysis Request:', { prompt, userId })
    
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')
    
    if (!OPENAI_API_KEY) {
      console.log('⚠️ OpenAI API key not configured, returning fallback analysis')
      
      // Fallback analysis when OpenAI is not configured
      const fallbackAnalysis = {
        designIntent: `Create a design based on: ${prompt}`,
        suggestedStyle: 'digital-art',
        targetAudience: 'general',
        emotionalTone: 'neutral',
        complexity: prompt.split(' ').length > 8 ? 'complex' : prompt.split(' ').length > 4 ? 'moderate' : 'simple',
        category: 'graphic',
        culturalReferences: [],
        technicalRequirements: ['transparent background', 'high contrast', 'print-ready'],
        commercialPotential: 0.7,
        confidence: 0.5
      }
      
      return new Response(
        JSON.stringify({ analysis: JSON.stringify(fallbackAnalysis) }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Real GPT-4 analysis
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
            content: 'You are an expert AI design analyst. Always respond with valid JSON.'
          },
          {
            role: 'user',
            content: analysisPrompt
          }
        ],
        temperature: 0.7,
        max_tokens: 800
      })
    })

    if (!openaiResponse.ok) {
      throw new Error(`OpenAI API error: ${openaiResponse.status}`)
    }

    const openaiData = await openaiResponse.json()
    const analysis = openaiData.choices[0]?.message?.content

    console.log('✅ AI Analysis complete')

    return new Response(
      JSON.stringify({ analysis }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ AI Analysis error:', error)
    
    // Fallback on any error
    const { prompt } = await req.json().catch(() => ({ prompt: 'unknown' }))
    const fallbackAnalysis = {
      designIntent: `Create a design based on: ${prompt}`,
      suggestedStyle: 'digital-art',
      targetAudience: 'general',
      emotionalTone: 'neutral',
      complexity: 'simple',
      category: 'graphic',
      culturalReferences: [],
      technicalRequirements: ['transparent background', 'high contrast', 'print-ready'],
      commercialPotential: 0.7,
      confidence: 0.5
    }
    
    return new Response(
      JSON.stringify({ analysis: JSON.stringify(fallbackAnalysis) }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
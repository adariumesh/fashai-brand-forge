// Phase 1 Simple AI Generation - Minimal Implementation
// Just: User Prompt → OpenAI → Image URL (No complexity)

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const startTime = Date.now()

  try {
    // Parse request and extract prompt
    const requestBody = await req.json()
    const { prompt, timestamp, requestId } = requestBody
    
    console.log('📥 Received request:', { prompt, timestamp, requestId });
    
    if (!prompt?.trim()) {
      throw new Error('Prompt is required')
    }

    console.log('🎨 Phase 1 AI Generation with prompt:', prompt)

    // Get OpenAI API key from environment
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')
    
    if (!OPENAI_API_KEY) {
      // For Phase 1 development, return a mock success response
      console.log('⚠️ No OpenAI API key - returning mock response for Phase 1 testing')
      
      return new Response(
        JSON.stringify({
          success: true,
          imageUrl: 'https://picsum.photos/1024/1024?random=' + Math.floor(Math.random() * 1000),
          revisedPrompt: prompt,
          cost: 0.04,
          generationTime: Date.now() - startTime,
          message: 'Phase 1 Mock Generation - Replace with real API key'
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Phase 1: Add "no background" requirement to every prompt
    const phase1Prompt = `${prompt}, isolated on transparent background, no background, cutout style, design element only`
    
    console.log('📝 Phase 1 Enhanced Prompt:', phase1Prompt)

    // Call OpenAI DALL-E 3 (Simple & Direct)
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: phase1Prompt, // Enhanced with "no background" requirement
        n: 1,
        size: '1024x1024',
        quality: 'hd',
        response_format: 'url'
      })
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(`OpenAI Error: ${error.error?.message || 'Generation failed'}`)
    }

    const data = await response.json()
    const imageUrl = data.data[0]?.url

    if (!imageUrl) {
      throw new Error('No image URL returned')
    }

    // Return simple success response
    return new Response(
      JSON.stringify({
        success: true,
        imageUrl: imageUrl,
        revisedPrompt: data.data[0]?.revised_prompt || prompt,
        cost: 0.04, // DALL-E 3 HD cost
        generationTime: Date.now() - startTime
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('❌ AI Generation Error:', error.message)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Generation failed',
        message: error.message,
        processing_time_ms: Date.now() - startTime,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
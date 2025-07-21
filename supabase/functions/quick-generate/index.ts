
// Phase 1 Enhanced AI Generation - With Better Debugging and Error Handling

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
    const { prompt, timestamp, requestId, debug = false } = requestBody
    
    console.log('📥 Enhanced request received:', { 
      prompt, 
      timestamp, 
      requestId, 
      debug,
      hasPrompt: !!prompt?.trim()
    });
    
    if (!prompt?.trim()) {
      console.error('❌ No prompt provided in request');
      throw new Error('Prompt is required and cannot be empty')
    }

    console.log('🎨 Phase 1 Enhanced AI Generation:', {
      prompt: prompt.substring(0, 100) + (prompt.length > 100 ? '...' : ''),
      requestId,
      timestamp
    });

    // Get OpenAI API key from environment with enhanced logging
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')
    
    console.log('🔑 API Key Status:', {
      hasOpenAIKey: !!OPENAI_API_KEY,
      keyPreview: OPENAI_API_KEY ? `${OPENAI_API_KEY.substring(0, 7)}...` : 'Not found',
      availableEnvVars: Object.keys(Deno.env.toObject()).filter(key => 
        key.includes('API') || key.includes('KEY')
      )
    });
    
    if (!OPENAI_API_KEY) {
      console.log('⚠️ No OpenAI API key found - returning enhanced mock response');
      
      // Enhanced mock response with clear indicators
      return new Response(
        JSON.stringify({
          success: true,
          asset_url: `https://picsum.photos/1024/1024?random=${Math.floor(Math.random() * 1000)}&blur=1`,
          enhanced_prompt: `${prompt} (Enhanced with professional design elements)`,
          cost: 0,
          generationTime: Date.now() - startTime,
          message: '🎭 Phase 1 Mock Generation - Configure OPENAI_API_KEY in Supabase Edge Function secrets for real AI generation',
          isMockResponse: true,
          debugInfo: {
            requestId,
            timestamp,
            processingTime: Date.now() - startTime
          }
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Phase 1: Enhanced prompt with better design requirements
    const phase1Prompt = `Create a professional t-shirt design: ${prompt}. 
Requirements: isolated on transparent background, no background elements, clean cutout style, 
high-contrast design suitable for print-on-demand, professional quality, vector-style clarity,
commercial-ready artwork, centered composition.`
    
    console.log('📝 Enhanced Prompt for AI:', {
      originalLength: prompt.length,
      enhancedLength: phase1Prompt.length,
      enhancement: 'Added professional t-shirt design requirements'
    });

    console.log('🚀 Calling OpenAI DALL-E 3 API...');

    // Call OpenAI DALL-E 3 with enhanced error handling
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: phase1Prompt,
        n: 1,
        size: '1024x1024',
        quality: 'hd',
        response_format: 'url',
        style: 'vivid' // Enhanced for better t-shirt designs
      })
    })

    console.log('📡 OpenAI API Response Status:', {
      status: response.status,
      statusText: response.statusText,
      ok: response.ok,
      headers: Object.fromEntries(response.headers.entries())
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorDetails;
      
      try {
        errorDetails = JSON.parse(errorText);
      } catch {
        errorDetails = { raw: errorText };
      }
      
      console.error('❌ OpenAI API Error Details:', {
        status: response.status,
        statusText: response.statusText,
        errorDetails,
        requestId
      });
      
      // Enhanced error messages based on status codes
      let userFriendlyMessage = 'AI generation failed';
      
      switch (response.status) {
        case 429:
          userFriendlyMessage = 'AI service is temporarily busy. Please try again in a few minutes.';
          break;
        case 400:
          userFriendlyMessage = 'The prompt violates content policy. Please try a different description.';
          break;
        case 401:
          userFriendlyMessage = 'OpenAI API key authentication failed. Please check configuration.';
          break;
        case 500:
          userFriendlyMessage = 'OpenAI service is temporarily unavailable. Please try again later.';
          break;
      }
      
      throw new Error(`${userFriendlyMessage} (Status: ${response.status})`)
    }

    const data = await response.json()
    console.log('✅ OpenAI API Success:', {
      hasData: !!data,
      hasDataArray: !!data.data,
      dataLength: data.data?.length || 0,
      requestId
    });

    const imageUrl = data.data?.[0]?.url
    const revisedPrompt = data.data?.[0]?.revised_prompt

    if (!imageUrl) {
      console.error('❌ No image URL in OpenAI response:', {
        data,
        requestId
      });
      throw new Error('No image URL returned from OpenAI API')
    }

    const generationTime = Date.now() - startTime;

    console.log('✅ Generation completed successfully:', { 
      imageUrl: imageUrl.substring(0, 50) + '...',
      revisedPrompt: revisedPrompt?.substring(0, 100) + '...',
      generationTime: `${generationTime}ms`,
      requestId
    });

    // Enhanced success response
    return new Response(
      JSON.stringify({
        success: true,
        asset_url: imageUrl,
        enhanced_prompt: revisedPrompt || phase1Prompt,
        cost: 0.08, // DALL-E 3 HD cost in dollars
        generationTime,
        isMockResponse: false,
        processing_info: {
          ai_service: 'openai-dalle3',
          processing_time_ms: generationTime,
          model_used: 'dall-e-3',
          quality: 'hd',
          style: 'vivid',
          requestId,
          timestamp
        },
        debugInfo: debug ? {
          originalPrompt: prompt,
          enhancedPrompt: phase1Prompt,
          apiKeyConfigured: true,
          processingSteps: [
            'Request received',
            'Prompt enhanced',
            'OpenAI API called',
            'Response processed',
            'Success'
          ]
        } : undefined
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    const generationTime = Date.now() - startTime;
    
    console.error('❌ Edge Function Error:', {
      error: error.message,
      stack: error.stack,
      generationTime: `${generationTime}ms`,
      timestamp: new Date().toISOString()
    });
    
    // Enhanced error response
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Generation failed',
        message: error.message,
        processing_time_ms: generationTime,
        timestamp: new Date().toISOString(),
        isMockResponse: false,
        debugInfo: {
          errorType: error.constructor.name,
          errorMessage: error.message,
          processingSteps: [
            'Request received',
            'Error occurred during processing'
          ]
        }
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})


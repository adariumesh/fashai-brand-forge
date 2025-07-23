
// Phase 1 Enhanced AI Generation - With Better Debugging and Error Handling

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// Utility function to sanitize prompt and remove control characters
function sanitizePrompt(prompt: string): string {
  if (!prompt || typeof prompt !== 'string') return '';
  
  // Remove control characters (0x00-0x1f and 0x7f-0x9f) except allowed whitespace
  const sanitized = prompt
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/g, '') // Remove control chars, keep \n, \t, \r
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
    
  console.log('🧹 Prompt sanitization:', {
    original_length: prompt.length,
    sanitized_length: sanitized.length,
    had_control_chars: prompt !== sanitized,
    preview: sanitized.substring(0, 100) + (sanitized.length > 100 ? '...' : '')
  });
  
  return sanitized;
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const startTime = Date.now()

  try {
    // Enhanced JSON parsing with detailed error handling
    let requestBody;
    
    try {
      // Get raw body text for debugging
      const rawBody = await req.text();
      console.log('📥 Raw request body received:', {
        length: rawBody.length,
        preview: rawBody.substring(0, 200) + (rawBody.length > 200 ? '...' : ''),
        hasControlChars: /[\x00-\x1f\x7f-\x9f]/.test(rawBody),
        encoding: 'UTF-8'
      });
      
      // Parse JSON with better error context
      requestBody = JSON.parse(rawBody);
      console.log('✅ JSON parsed successfully');
      
    } catch (jsonError) {
      console.error('❌ JSON parsing failed:', {
        error: jsonError.message,
        errorType: jsonError.constructor.name,
        position: jsonError.message.match(/position (\d+)/)?.[1] || 'unknown'
      });
      
      // Return detailed JSON error
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Invalid JSON in request body',
          details: jsonError.message,
          timestamp: new Date().toISOString(),
          help: 'Check for control characters, smart quotes, or invalid JSON syntax'
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }
    
    const { prompt: rawPrompt, timestamp, requestId, debug = false } = requestBody
    
    // Sanitize the prompt to remove any control characters
    const prompt = sanitizePrompt(rawPrompt);
    
    console.log('📥 Enhanced request received:', { 
      prompt: prompt.substring(0, 100) + (prompt.length > 100 ? '...' : ''), 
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

    // Use the user's enhanced prompt directly (already contains proper design element instructions)
    // The frontend has already added negative prompts to prevent mockups and ensure pure design elements
    const cleanPrompt = prompt.trim();
    
    console.log('📝 Using Clean User Prompt (Frontend Enhanced):', {
      promptLength: cleanPrompt.length,
      containsNegativePrompts: cleanPrompt.includes('no t-shirt') || cleanPrompt.includes('design element only'),
      enhancement: 'No additional contamination - using user prompt directly'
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
        prompt: cleanPrompt,
        n: 1,
        size: '1024x1024',
        quality: 'hd',
        response_format: 'url',
        style: 'vivid' // Vivid style for better design clarity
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
        enhanced_prompt: revisedPrompt || cleanPrompt,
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
          enhancedPrompt: cleanPrompt,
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


import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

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

// Model configurations based on OCIL guide templates
const MODELS = {
  dalle3: {
    endpoint: 'https://api.openai.com/v1/images/generations',
    cost_per_image: 0.04,
    max_size: "1024x1024",
    best_for: ['general', 'quick', 'artistic'],
    generation_time: 15 // seconds
  },
  sd3: {
    endpoint: 'https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-3-medium-diffusers',
    cost_per_image: 0.02,
    max_size: "1024x1024", 
    best_for: ['photorealistic', 'detailed', 'cost-efficient'],
    generation_time: 12 // seconds
  }
}

interface OCILAnalysis {
  complexity: 'simple' | 'medium' | 'complex';
  style: 'photorealistic' | 'artistic' | 'vector' | 'cartoon';
  isPhotorealistic: boolean;
  recommendedModel: 'dalle3' | 'sd3';
  confidence: number;
  reasoning: string;
}

async function analyzePrompt(prompt: string, userTier: string = 'free'): Promise<OCILAnalysis> {
  const lowerPrompt = prompt.toLowerCase();
  
  // Analyze complexity based on prompt length and keywords
  let complexity: 'simple' | 'medium' | 'complex' = 'simple';
  if (prompt.length > 100) complexity = 'complex';
  else if (prompt.length > 50) complexity = 'medium';
  
  // Detect photorealistic requirements
  const photoRealisticKeywords = ['photo', 'realistic', 'photorealistic', 'real person', 'photograph', 'portrait'];
  const isPhotorealistic = photoRealisticKeywords.some(keyword => lowerPrompt.includes(keyword));
  
  // Detect artistic style preferences
  const artisticKeywords = ['cartoon', 'anime', 'illustration', 'drawing', 'sketch', 'art style'];
  const isArtistic = artisticKeywords.some(keyword => lowerPrompt.includes(keyword));
  
  // Determine style category
  let style: 'photorealistic' | 'artistic' | 'vector' | 'cartoon' = 'artistic';
  if (isPhotorealistic) style = 'photorealistic';
  else if (lowerPrompt.includes('vector') || lowerPrompt.includes('logo')) style = 'vector';
  else if (lowerPrompt.includes('cartoon') || lowerPrompt.includes('anime')) style = 'cartoon';
  
  // OCIL routing logic based on templates
  let recommendedModel: 'dalle3' | 'sd3' = 'dalle3';
  let confidence = 0.7;
  let reasoning = 'Default DALL-E 3 routing';
  
  // Route to SD3 for photorealistic content (better quality, lower cost)
  if (isPhotorealistic && userTier !== 'free') {
    recommendedModel = 'sd3';
    confidence = 0.9;
    reasoning = 'SD3 selected for photorealistic content - superior quality and 50% cost reduction';
  }
  // Route to SD3 for cost optimization on paid tiers
  else if (complexity === 'simple' && userTier === 'premium') {
    recommendedModel = 'sd3';
    confidence = 0.8;
    reasoning = 'SD3 selected for cost optimization - 50% cheaper with equivalent quality for simple prompts';
  }
  // Keep DALL-E 3 for free users and artistic content
  else {
    recommendedModel = 'dalle3';
    confidence = 0.8;
    reasoning = 'DALL-E 3 selected for artistic content and free tier limitations';
  }
  
  return {
    complexity,
    style,
    isPhotorealistic,
    recommendedModel,
    confidence,
    reasoning
  };
}

async function generateWithDallE3(prompt: string): Promise<any> {
  const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
  
  const response = await fetch(MODELS.dalle3.endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: "dall-e-3",
      prompt: prompt,
      n: 1,
      size: "1024x1024",
      quality: "standard",
      style: "vivid"
    })
  });
  
  if (!response.ok) {
    throw new Error(`DALL-E 3 API error: ${response.status} ${response.statusText}`);
  }
  
  return await response.json();
}

async function generateWithSD3(prompt: string): Promise<any> {
  const HUGGINGFACE_API_KEY = Deno.env.get('HUGGINGFACE_API_KEY');
  
  if (!HUGGINGFACE_API_KEY) {
    throw new Error('HuggingFace API key not configured');
  }
  
  const response = await fetch(MODELS.sd3.endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${HUGGINGFACE_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inputs: prompt,
      parameters: {
        num_inference_steps: 28,
        guidance_scale: 7.0,
        width: 1024,
        height: 1024
      }
    })
  });
  
  if (!response.ok) {
    throw new Error(`SD3 API error: ${response.status} ${response.statusText}`);
  }
  
  // Convert binary response to base64 for consistency with DALL-E format
  const imageBuffer = await response.arrayBuffer();
  const base64Image = btoa(String.fromCharCode(...new Uint8Array(imageBuffer)));
  
  return {
    data: [{
      url: `data:image/png;base64,${base64Image}`
    }]
  };
}

serve(async (req) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const { 
      prompt, 
      userId, 
      userTier = 'free', 
      forceModel = null,
      size = '1024x1024',
      quality = 'standard'
    } = await req.json();
    
    console.log('🎨 OCIL Router Request:', { 
      prompt: prompt?.substring(0, 50) + '...', 
      userId, 
      userTier,
      forceModel,
      timestamp: new Date().toISOString()
    });
    
    // Analyze prompt to determine optimal model
    const analysis = await analyzePrompt(prompt, userTier);
    const selectedModel = forceModel || analysis.recommendedModel;
    
    console.log('🧠 OCIL Analysis:', {
      analysis,
      selectedModel,
      costSavings: selectedModel === 'sd3' ? '50%' : '0%'
    });
    
    // Apply user tier restrictions
    let finalModel = selectedModel;
    if (userTier === 'free' && selectedModel === 'sd3') {
      finalModel = 'dalle3';
      console.log('⚠️ Downgrading SD3 to DALL-E 3 for free tier user');
    }
    
    // Generate with selected model
    const startTime = Date.now();
    let result;
    
    try {
      if (finalModel === 'dalle3') {
        result = await generateWithDallE3(prompt);
      } else if (finalModel === 'sd3') {
        result = await generateWithSD3(prompt);
      } else {
        throw new Error(`Unknown model: ${finalModel}`);
      }
    } catch (modelError) {
      console.error(`❌ ${finalModel.toUpperCase()} generation failed:`, modelError);
      
      // Fallback to DALL-E 3 if SD3 fails
      if (finalModel === 'sd3') {
        console.log('🔄 Falling back to DALL-E 3...');
        result = await generateWithDallE3(prompt);
        finalModel = 'dalle3';
      } else {
        throw modelError;
      }
    }
    
    const generationTime = Date.now() - startTime;
    
    // Add OCIL metadata
    const response = {
      ...result,
      ocil_metadata: {
        model_used: finalModel,
        analysis: analysis,
        cost_estimate: MODELS[finalModel as keyof typeof MODELS].cost_per_image,
        generation_time_ms: generationTime,
        cost_savings_vs_dalle3: finalModel === 'sd3' ? '50%' : '0%',
        routing_reasoning: analysis.reasoning,
        timestamp: new Date().toISOString(),
        version: 'OCIL-MVP-1.0'
      }
    };
    
    console.log('✅ OCIL Generation complete:', {
      model: finalModel,
      timeMs: generationTime,
      cost: MODELS[finalModel as keyof typeof MODELS].cost_per_image,
      savings: finalModel === 'sd3' ? '50%' : '0%'
    });
    
    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ OCIL Router error:', error);
    
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error',
        ocil_metadata: {
          error: true,
          timestamp: new Date().toISOString(),
          version: 'OCIL-MVP-1.0'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
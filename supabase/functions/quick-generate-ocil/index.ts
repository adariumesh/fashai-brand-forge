import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// Environment configuration with fallbacks
const CONFIG = {
  huggingFaceApiKey: Deno.env.get('HUGGINGFACE_API_KEY'),
  openAiApiKey: Deno.env.get('OPENAI_API_KEY'),
  ocilEnabled: Deno.env.get('OCIL_ENABLED') === 'true',
  rolloutPercentage: parseInt(Deno.env.get('OCIL_ROLLOUT_PERCENTAGE') || '0'),
  debugMode: Deno.env.get('OCIL_DEBUG') === 'true'
}

interface GenerationRequest {
  prompt: string
  userId?: string
  userTier?: 'free' | 'premium' | 'enterprise'
  size?: '1024x1024' | '1024x1792' | '1792x1024'
  quality?: 'standard' | 'hd'
  forceModel?: string
  enableOCIL?: boolean
}

interface GenerationResponse {
  success: boolean
  imageUrl?: string
  cost: number // in cents
  service: string
  ocilMetadata?: {
    analysisUsed: any
    serviceUsed: string
    costSavings: number
    savingsPercentage: number
    routingTimeMs: number
    reasoning: string
  }
  errorMessage?: string
}

// Service availability checker
function isServiceAvailable(service: string): boolean {
  switch (service) {
    case 'huggingface-sd3':
      return !!CONFIG.huggingFaceApiKey
    case 'openai-dalle3':
      return !!CONFIG.openAiApiKey
    default:
      return false
  }
}

// User rollout checker
function shouldUseOCIL(userId?: string): boolean {
  if (!CONFIG.ocilEnabled) return false
  if (!userId) return CONFIG.rolloutPercentage >= 100
  
  // Simple hash-based rollout for consistent user experience
  let hash = 0
  for (let i = 0; i < userId.length; i++) {
    const char = userId.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32-bit integer
  }
  const userHash = Math.abs(hash) % 100
  return userHash < CONFIG.rolloutPercentage
}

// Prompt analysis for intelligent routing
function analyzePrompt(prompt: string, userTier: string = 'free') {
  const lowerPrompt = prompt.toLowerCase()
  
  // Complexity analysis
  let complexity: 'simple' | 'medium' | 'complex' = 'simple'
  if (prompt.length > 100) complexity = 'complex'
  else if (prompt.length > 50) complexity = 'medium'
  
  // Style detection
  const photoKeywords = ['photo', 'realistic', 'photorealistic', 'portrait', 'photograph']
  const isPhotorealistic = photoKeywords.some(kw => lowerPrompt.includes(kw))
  
  // Service recommendation
  let recommendedService = 'openai-dalle3' // Safe default
  let reasoning = 'Default DALL-E 3 routing'
  
  if (isServiceAvailable('huggingface-sd3')) {
    if (isPhotorealistic && userTier !== 'free') {
      recommendedService = 'huggingface-sd3'
      reasoning = 'SD3 for photorealistic content - better quality + 50% cost savings'
    } else if (complexity === 'simple' && userTier === 'premium') {
      recommendedService = 'huggingface-sd3'  
      reasoning = 'SD3 for cost optimization - 50% savings on simple prompts'
    }
  } else {
    reasoning += ' (SD3 unavailable - API key not configured)'
  }
  
  return {
    complexity,
    isPhotorealistic,
    recommendedService,
    reasoning,
    confidence: 0.8
  }
}

// Cost calculator
function getCostForService(service: string): number {
  const costs: Record<string, number> = {
    'openai-dalle3': 4,    // 4 cents - real OpenAI pricing
    'huggingface-sd3': 2,  // 2 cents - estimated HF pricing
  }
  return costs[service] || 4
}

// HuggingFace SD3 generation
async function generateWithSD3(prompt: string, size: string = '1024x1024'): Promise<string> {
  if (!CONFIG.huggingFaceApiKey) {
    throw new Error('HuggingFace API key not configured')
  }

  const [width, height] = size.split('x').map(Number)
  
  const requestBody = {
    inputs: prompt,
    parameters: {
      num_inference_steps: 28,
      guidance_scale: 7.0,
      width: width || 1024,
      height: height || 1024,
      negative_prompt: 'blurry, low quality, distorted, watermark'
    }
  }

  console.log('🎨 Generating with SD3:', {
    prompt: prompt.substring(0, 50) + '...',
    size: `${width}x${height}`
  })

  const response = await fetch(
    'https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-3-medium-diffusers',
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CONFIG.huggingFaceApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    }
  )

  if (!response.ok) {
    const errorText = await response.text()
    
    if (response.status === 401) {
      throw new Error('HuggingFace API authentication failed')
    } else if (response.status === 429) {
      throw new Error('HuggingFace API rate limit exceeded')
    } else if (errorText.includes('Model is loading')) {
      throw new Error('SD3 model is loading, please try again in a moment')
    } else {
      throw new Error(`HuggingFace SD3 error (${response.status}): ${errorText}`)
    }
  }

  // Handle response format
  const contentType = response.headers.get('Content-Type') || ''
  
  if (contentType.includes('application/json')) {
    const jsonData = await response.json()
    
    if (jsonData.error) {
      throw new Error(`SD3 error: ${jsonData.error}`)
    }
    
    if (jsonData.url || jsonData.images?.[0]) {
      return jsonData.url || jsonData.images[0]
    }
    
    throw new Error('Unexpected JSON response from SD3')
  }
  
  if (contentType.includes('image/')) {
    // Convert binary image to data URL
    const imageBuffer = await response.arrayBuffer()
    const base64Image = btoa(String.fromCharCode(...new Uint8Array(imageBuffer)))
    return `data:image/png;base64,${base64Image}`
  }
  
  throw new Error(`Unexpected response format from SD3: ${contentType}`)
}

// OpenAI DALL-E generation (placeholder - replace with your existing implementation)
async function generateWithDALLE(prompt: string, size: string = '1024x1024'): Promise<string> {
  if (!CONFIG.openAiApiKey) {
    throw new Error('OpenAI API key not configured')
  }

  console.log('🎨 Generating with DALL-E 3:', {
    prompt: prompt.substring(0, 50) + '...',
    size
  })

  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${CONFIG.openAiApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'dall-e-3',
      prompt: prompt,
      n: 1,
      size: size,
      quality: 'standard',
      style: 'vivid'
    })
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`OpenAI API error: ${error.error?.message || response.statusText}`)
  }

  const data = await response.json()
  const imageUrl = data.data[0]?.url

  if (!imageUrl) {
    throw new Error('No image URL returned from OpenAI')
  }

  return imageUrl
}

// Main generation function with OCIL routing
async function generateWithOCILRouting(request: GenerationRequest): Promise<GenerationResponse> {
  const startTime = Date.now()
  
  console.log('🎯 OCIL Generation Request:', {
    prompt: request.prompt.substring(0, 50) + '...',
    userTier: request.userTier,
    userId: request.userId,
    forceModel: request.forceModel,
    ocilEnabled: shouldUseOCIL(request.userId)
  })
  
  // Check if OCIL should be used
  const useOCIL = request.enableOCIL !== false && shouldUseOCIL(request.userId)
  
  if (!useOCIL) {
    console.log('📤 Using legacy DALL-E routing')
    const imageUrl = await generateWithDALLE(request.prompt, request.size)
    return {
      success: true,
      imageUrl,
      cost: getCostForService('openai-dalle3'),
      service: 'openai-dalle3'
    }
  }
  
  // Analyze prompt for optimal routing
  const analysis = analyzePrompt(request.prompt, request.userTier)
  
  console.log('🧠 OCIL Analysis:', {
    recommendedService: analysis.recommendedService,
    reasoning: analysis.reasoning,
    confidence: analysis.confidence
  })
  
  // Determine service priority
  let servicePriority: string[]
  
  if (request.forceModel) {
    servicePriority = [request.forceModel]
  } else if (request.userTier === 'free') {
    servicePriority = ['openai-dalle3'] // Free users always get DALL-E
  } else {
    // Premium users get intelligent routing
    if (analysis.recommendedService === 'huggingface-sd3') {
      servicePriority = ['huggingface-sd3', 'openai-dalle3']
    } else {
      servicePriority = ['openai-dalle3', 'huggingface-sd3']
    }
  }
  
  console.log('🔄 Service Priority:', servicePriority)
  
  // Try services in priority order
  let lastError: Error | null = null
  
  for (const service of servicePriority) {
    if (!isServiceAvailable(service)) {
      console.log(`⚠️ Skipping ${service} - not available`)
      continue
    }
    
    try {
      console.log(`🚀 Attempting generation with ${service}...`)
      
      let imageUrl: string
      
      if (service === 'huggingface-sd3') {
        imageUrl = await generateWithSD3(request.prompt, request.size)
      } else if (service === 'openai-dalle3') {
        imageUrl = await generateWithDALLE(request.prompt, request.size)
      } else {
        throw new Error(`Unknown service: ${service}`)
      }
      
      const cost = getCostForService(service)
      const costSavings = getCostForService('openai-dalle3') - cost
      const savingsPercentage = Math.round((costSavings / getCostForService('openai-dalle3')) * 100)
      
      console.log('✅ OCIL Generation Complete:', {
        service,
        cost: cost + '¢',
        savings: costSavings + '¢ (' + savingsPercentage + '%)',
        timeMs: Date.now() - startTime
      })
      
      return {
        success: true,
        imageUrl,
        cost,
        service,
        ocilMetadata: {
          analysisUsed: analysis,
          serviceUsed: service,
          costSavings,
          savingsPercentage,
          routingTimeMs: Date.now() - startTime,
          reasoning: analysis.reasoning
        }
      }
      
    } catch (error) {
      console.warn(`❌ ${service} failed:`, error.message)
      lastError = error as Error
      continue
    }
  }
  
  throw new Error(`All services failed. Last error: ${lastError?.message}`)
}

// Main server function
serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const startTime = Date.now()

  try {
    const requestBody = await req.json()
    
    const generationRequest: GenerationRequest = {
      prompt: requestBody.prompt,
      userId: requestBody.userId,
      userTier: requestBody.userTier || 'free',
      size: requestBody.size || '1024x1024',
      quality: requestBody.quality || 'standard',
      forceModel: requestBody.forceModel,
      enableOCIL: requestBody.enableOCIL
    }
    
    // Validate request
    if (!generationRequest.prompt?.trim()) {
      throw new Error('Prompt is required')
    }
    
    console.log('📥 OCIL Request received:', {
      prompt: generationRequest.prompt.substring(0, 50) + '...',
      userTier: generationRequest.userTier,
      userId: generationRequest.userId,
      configStatus: {
        hfApiKey: !!CONFIG.huggingFaceApiKey,
        openaiApiKey: !!CONFIG.openAiApiKey,
        ocilEnabled: CONFIG.ocilEnabled,
        rolloutPercentage: CONFIG.rolloutPercentage
      }
    })
    
    // Generate with OCIL routing
    const result = await generateWithOCILRouting(generationRequest)
    
    // TODO: Add your existing post-processing here
    // - Background removal
    // - Permanent storage
    // - Database logging
    // - Analytics tracking
    
    const responseTime = Date.now() - startTime
    
    console.log('✅ OCIL Response ready:', {
      success: result.success,
      service: result.service,
      cost: result.cost + '¢',
      savings: result.ocilMetadata?.costSavings + '¢',
      responseTimeMs: responseTime
    })
    
    return new Response(
      JSON.stringify({
        ...result,
        responseTimeMs: responseTime,
        timestamp: new Date().toISOString()
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ OCIL Generation failed:', error)
    
    const errorResponse: GenerationResponse = {
      success: false,
      cost: 0,
      service: 'none',
      errorMessage: error instanceof Error ? error.message : 'Unknown error'
    }
    
    return new Response(
      JSON.stringify({
        ...errorResponse,
        responseTimeMs: Date.now() - startTime,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

/**
 * DEPLOYMENT INSTRUCTIONS:
 * 
 * 1. Set up environment variables:
 *    supabase secrets set HUGGINGFACE_API_KEY="your_hf_key_here"
 *    supabase secrets set OPENAI_API_KEY="your_openai_key_here" 
 *    supabase secrets set OCIL_ENABLED="true"
 *    supabase secrets set OCIL_ROLLOUT_PERCENTAGE="10"
 * 
 * 2. Deploy this Edge Function:
 *    supabase functions deploy quick-generate-ocil
 * 
 * 3. Test the deployment:
 *    curl -X POST https://your-project.supabase.co/functions/v1/quick-generate-ocil \
 *      -H "Content-Type: application/json" \
 *      -d '{"prompt": "A cute cat", "userTier": "premium"}'
 * 
 * 4. Update your frontend to call this function instead of the original
 * 
 * 5. Monitor logs and gradually increase rollout percentage
 */
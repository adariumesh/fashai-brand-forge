/**
 * SD3 Extension for Existing ai-services.ts
 * 
 * This file contains the SD3 method that can be added to your existing AIImageService class.
 * Based on templates from OCIL_RESOURCE_ACCESS_GUIDE.md
 * 
 * INTEGRATION INSTRUCTIONS:
 * 1. Copy the generateWithHuggingFaceSD3 method to your existing ai-services.ts
 * 2. Add 'huggingface-sd3' to your existing service fallback array
 * 3. Update your service selection logic to use OCIL routing
 */

import { AIImageRequest, AIImageResponse } from './ai-services.ts';

/**
 * HuggingFace Stable Diffusion 3 Integration
 * Add this method to your existing AIImageService class
 * Requires HUGGINGFACE_API_KEY environment variable
 */
export async function generateWithHuggingFaceSD3(request: AIImageRequest): Promise<AIImageResponse> {
  const apiKey = Deno.env.get('HUGGINGFACE_API_KEY');
  
  if (!apiKey) {
    throw new Error('HuggingFace API key not configured');
  }

  console.log('🎨 Generating with Stable Diffusion 3:', {
    prompt: request.prompt.substring(0, 50) + '...',
    size: `${request.width || 1024}x${request.height || 1024}`,
    hasNegativePrompt: !!request.negativePrompt
  });

  // Use the exact endpoint from OCIL guide templates
  const endpoint = 'https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-3-medium-diffusers';
  
  // Prepare request body matching HuggingFace API format
  const requestBody = {
    inputs: request.prompt,
    parameters: {
      num_inference_steps: 28, // Optimal balance of speed/quality
      guidance_scale: 7.0,     // Good default for most prompts
      width: request.width || 1024,
      height: request.height || 1024,
      negative_prompt: request.negativePrompt || 'blurry, low quality, distorted, watermark, text'
    }
  };

  console.log('📤 Sending request to HuggingFace SD3 API...');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody)
  });

  console.log('📥 HuggingFace response received:', {
    status: response.status,
    contentType: response.headers.get('Content-Type'),
    contentLength: response.headers.get('Content-Length')
  });

  if (!response.ok) {
    let errorMessage = `HuggingFace SD3 API error: ${response.status} ${response.statusText}`;
    
    try {
      const errorText = await response.text();
      console.error('❌ HuggingFace API error details:', errorText);
      
      // Parse common HuggingFace error messages
      if (errorText.includes('Model is loading')) {
        errorMessage = 'HuggingFace SD3 model is currently loading. Please try again in a few moments.';
      } else if (errorText.includes('rate limit')) {
        errorMessage = 'HuggingFace API rate limit exceeded. Please try again later.';
      } else if (errorText.includes('not found')) {
        errorMessage = 'HuggingFace SD3 model not found. Please check the model name.';
      } else {
        errorMessage = `HuggingFace SD3 error: ${errorText}`;
      }
    } catch (parseError) {
      // If we can't parse the error, use the status text
      console.warn('Could not parse error response:', parseError);
    }
    
    throw new Error(errorMessage);
  }

  // Handle different response formats
  const contentType = response.headers.get('Content-Type') || '';
  
  if (contentType.includes('application/json')) {
    // JSON response (error or different format)
    const jsonData = await response.json();
    
    if (jsonData.error) {
      throw new Error(`HuggingFace SD3 error: ${jsonData.error}`);
    }
    
    // Some inference APIs return image URLs in JSON
    if (jsonData.url || jsonData.images?.[0]) {
      const imageUrl = jsonData.url || jsonData.images[0];
      
      return {
        url: imageUrl,
        width: request.width || 1024,
        height: request.height || 1024,
        format: 'png',
        service: 'huggingface-sd3',
        requestId: `sd3_${Date.now()}`
      };
    }
    
    throw new Error('Unexpected JSON response format from HuggingFace SD3');
  }
  
  if (contentType.includes('image/')) {
    // Binary image response - convert to base64 for compatibility
    const imageBuffer = await response.arrayBuffer();
    const base64Image = btoa(String.fromCharCode(...new Uint8Array(imageBuffer)));
    const dataUrl = `data:image/png;base64,${base64Image}`;
    
    console.log('✅ SD3 binary image converted to base64:', {
      originalSizeBytes: imageBuffer.byteLength,
      base64Length: base64Image.length
    });
    
    // Return in your existing AIImageResponse format
    return {
      url: dataUrl,
      width: request.width || 1024,
      height: request.height || 1024,
      format: 'png',
      service: 'huggingface-sd3',
      requestId: `sd3_${Date.now()}`
    };
  }
  
  throw new Error(`Unexpected response format from HuggingFace SD3: ${contentType}`);
}

/**
 * Enhanced Service Selection with OCIL Routing
 * Add this method to your existing AIImageService class to replace generateImageWithConfig
 */
export async function generateImageWithOCILRouting(
  request: AIImageRequest, 
  userTier: string = 'free',
  userId?: string
): Promise<AIImageResponse> {
  
  console.log('🎯 OCIL-Enhanced Generation Started:', {
    prompt: request.prompt.substring(0, 50) + '...',
    userTier,
    userId
  });
  
  // Import OCIL analyzer (you'll need to adjust import path)
  const { OCILAnalyzer, OCILRouter } = await import('./ocil-adapters.ts');
  
  // Analyze prompt for optimal routing
  const analysis = OCILAnalyzer.analyzePrompt(request.prompt, userTier);
  
  console.log('🧠 OCIL Analysis Complete:', {
    recommendedService: analysis.recommendedService,
    costSavings: analysis.costSavingsPercent + '%',
    reasoning: analysis.reasoning,
    confidence: analysis.confidence
  });
  
  // Get service priority order with OCIL intelligence
  const ocilRequest = { ...request, userTier, userId };
  const servicePriority = OCILRouter.getServicePriorityOrder(ocilRequest);
  
  console.log('🔄 Service Priority Order:', servicePriority);
  
  // Try services in priority order (extends your existing fallback logic)
  let lastError: Error | null = null;
  
  for (const serviceName of servicePriority) {
    try {
      console.log(`🚀 Attempting generation with ${serviceName}...`);
      
      let result: AIImageResponse;
      
      // Route to appropriate service (your existing + new SD3)
      switch (serviceName) {
        case 'openai-dalle3':
          // Use your existing OpenAI method
          result = await generateWithOpenAI(request);
          break;
          
        case 'huggingface-sd3':
          // Use new SD3 method
          result = await generateWithHuggingFaceSD3(request);
          break;
          
        case 'stability-ai':
          // Use your existing Stability method
          result = await generateWithStability(request);
          break;
          
        case 'replicate-flux':
          // Use your existing Replicate method
          result = await generateWithReplicate(request);
          break;
          
        default:
          throw new Error(`Unknown service: ${serviceName}`);
      }
      
      // Add OCIL metadata to response
      const enhancedResult = {
        ...result,
        ocilMetadata: {
          analysisUsed: analysis,
          serviceUsed: serviceName,
          costPerImage: getCostForService(serviceName),
          savingsVsDalle: getCostForService('openai-dalle3') - getCostForService(serviceName),
          routingSuccessful: true
        }
      };
      
      console.log('✅ OCIL Generation Successful:', {
        service: serviceName,
        cost: getCostForService(serviceName) + '¢',
        savings: (getCostForService('openai-dalle3') - getCostForService(serviceName)) + '¢'
      });
      
      return enhancedResult;
      
    } catch (error) {
      console.warn(`❌ ${serviceName} failed:`, error.message);
      lastError = error as Error;
      
      // Continue to next service in priority order
      continue;
    }
  }
  
  // If all services failed, throw the last error
  throw new Error(`All OCIL services failed. Last error: ${lastError?.message}`);
}

/**
 * Cost information for different services
 * Add this to your existing AIImageService class
 */
function getCostForService(serviceName: string): number {
  const costs: Record<string, number> = {
    'openai-dalle3': 4,    // 4 cents (your current cost)
    'huggingface-sd3': 2,  // 2 cents (50% savings!)
    'stability-ai': 4,     // 4 cents
    'replicate-flux': 15   // 15 cents (premium)
  };
  
  return costs[serviceName] || 4;
}

/**
 * Updated service availability check
 * Add this to your existing AIImageService class to include SD3
 */
export function getAvailableServicesWithSD3(): string[] {
  const services = [];
  
  if (Deno.env.get('OPENAI_API_KEY')) services.push('OpenAI DALL-E 3');
  if (Deno.env.get('HUGGINGFACE_API_KEY')) services.push('HuggingFace SD3'); // New!
  if (Deno.env.get('REPLICATE_API_TOKEN')) services.push('Replicate Flux');
  if (Deno.env.get('STABILITY_API_KEY')) services.push('Stability AI');
  
  return services;
}

/**
 * INTEGRATION EXAMPLE - How to update your existing ai-services.ts:
 * 
 * 1. Add the generateWithHuggingFaceSD3 method to your AIImageService class
 * 2. Replace your generateImageWithConfig method with generateImageWithOCILRouting
 * 3. Update your service availability check to include SD3
 * 4. Add the cost calculation helper
 * 
 * Your existing methods (generateWithOpenAI, generateWithStability, etc.) remain unchanged!
 * This is purely additive - no breaking changes to your existing infrastructure.
 */

// Placeholder imports for your existing methods (you'll adjust these)
declare function generateWithOpenAI(request: AIImageRequest): Promise<AIImageResponse>;
declare function generateWithStability(request: AIImageRequest): Promise<AIImageResponse>;
declare function generateWithReplicate(request: AIImageRequest): Promise<AIImageResponse>;
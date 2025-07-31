/**
 * Enhanced AI Services with OCIL Integration
 * Extends your existing ai-services.ts with SD3 and intelligent routing
 * 
 * SETUP INSTRUCTIONS:
 * 1. Add to Supabase secrets: supabase secrets set HUGGINGFACE_API_KEY="your_key_here"
 * 2. Copy methods from this file to your existing ai-services.ts
 * 3. Replace the placeholder service calls with your existing methods
 */

import { AIImageRequest, AIImageResponse } from './ai-services.ts';

// Configuration with environment variable handling
interface OCILConfig {
  huggingFaceApiKey: string | null;
  openAiApiKey: string | null;
  ocilEnabled: boolean;
  rolloutPercentage: number;
  costTrackingEnabled: boolean;
}

class OCILConfigManager {
  private static config: OCILConfig | null = null;
  
  static getConfig(): OCILConfig {
    if (!this.config) {
      this.config = {
        huggingFaceApiKey: Deno.env.get('HUGGINGFACE_API_KEY') || null,
        openAiApiKey: Deno.env.get('OPENAI_API_KEY') || null,
        ocilEnabled: Deno.env.get('OCIL_ENABLED') === 'true',
        rolloutPercentage: parseInt(Deno.env.get('OCIL_ROLLOUT_PERCENTAGE') || '0'),
        costTrackingEnabled: Deno.env.get('OCIL_COST_TRACKING') !== 'false'
      };
    }
    return this.config;
  }
  
  static isServiceAvailable(service: string): boolean {
    const config = this.getConfig();
    switch (service) {
      case 'huggingface-sd3':
        return !!config.huggingFaceApiKey;
      case 'openai-dalle3':
        return !!config.openAiApiKey;
      default:
        return false;
    }
  }
  
  static shouldUseOCIL(userId?: string): boolean {
    const config = this.getConfig();
    if (!config.ocilEnabled) return false;
    
    if (!userId) return config.rolloutPercentage >= 100;
    
    // Simple hash-based rollout
    const userHash = this.hashUserId(userId) % 100;
    return userHash < config.rolloutPercentage;
  }
  
  private static hashUserId(userId: string): number {
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      const char = userId.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }
}

// Cost calculation with real-time pricing
class OCILCostManager {
  private static readonly COSTS = {
    'openai-dalle3': 4,    // 4 cents - real OpenAI pricing
    'huggingface-sd3': 2,  // 2 cents - estimated HF pricing (need to verify)
    'stability-ai': 4,     // 4 cents - real Stability pricing
    'replicate-flux': 15   // 15 cents - real Replicate pricing
  };
  
  static getCostForService(service: string): number {
    return this.COSTS[service as keyof typeof this.COSTS] || 4;
  }
  
  static calculateSavings(selectedService: string, baselineService: string = 'openai-dalle3'): number {
    const selectedCost = this.getCostForService(selectedService);
    const baselineCost = this.getCostForService(baselineService);
    return baselineCost - selectedCost;
  }
  
  static getSavingsPercentage(selectedService: string, baselineService: string = 'openai-dalle3'): number {
    const savings = this.calculateSavings(selectedService, baselineService);
    const baselineCost = this.getCostForService(baselineService);
    return Math.round((savings / baselineCost) * 100);
  }
}

// Prompt analysis for intelligent routing
interface PromptAnalysis {
  complexity: 'simple' | 'medium' | 'complex';
  style: 'photorealistic' | 'artistic' | 'vector' | 'cartoon';
  isPhotorealistic: boolean;
  recommendedService: string;
  confidence: number;
  reasoning: string;
}

class OCILAnalyzer {
  static analyzePrompt(prompt: string, userTier: string = 'free'): PromptAnalysis {
    const lowerPrompt = prompt.toLowerCase();
    
    // Complexity analysis
    let complexity: 'simple' | 'medium' | 'complex' = 'simple';
    if (prompt.length > 100) complexity = 'complex';
    else if (prompt.length > 50) complexity = 'medium';
    
    // Advanced complexity indicators
    const complexityKeywords = [
      'hyperdetailed', 'intricate', 'complex composition', 'multiple characters',
      'detailed background', 'cinematic lighting', 'elaborate'
    ];
    if (complexityKeywords.some(kw => lowerPrompt.includes(kw))) {
      complexity = 'complex';
    }
    
    // Style detection
    const photoKeywords = [
      'photo', 'realistic', 'photorealistic', 'real person', 'photograph',
      'portrait', 'candid', 'documentary', 'professional photography'
    ];
    const isPhotorealistic = photoKeywords.some(kw => lowerPrompt.includes(kw));
    
    const vectorKeywords = ['logo', 'icon', 'simple', 'minimal', 'clean', 'geometric'];
    const cartoonKeywords = ['cartoon', 'anime', 'illustration', 'drawing'];
    
    let style: 'photorealistic' | 'artistic' | 'vector' | 'cartoon' = 'artistic';
    if (isPhotorealistic) style = 'photorealistic';
    else if (vectorKeywords.some(kw => lowerPrompt.includes(kw))) style = 'vector';
    else if (cartoonKeywords.some(kw => lowerPrompt.includes(kw))) style = 'cartoon';
    
    // Service recommendation logic
    let recommendedService = 'openai-dalle3'; // Safe default
    let confidence = 0.7;
    let reasoning = 'Default DALL-E 3 routing (safe fallback)';
    
    // Only recommend SD3 if it's available
    if (OCILConfigManager.isServiceAvailable('huggingface-sd3')) {
      // Route photorealistic requests to SD3 for premium users
      if (isPhotorealistic && userTier !== 'free') {
        recommendedService = 'huggingface-sd3';
        confidence = 0.9;
        reasoning = `SD3 for photorealistic content - better quality + ${OCILCostManager.getSavingsPercentage('huggingface-sd3')}% cost savings`;
      }
      // Route simple prompts to SD3 for cost optimization (premium users)
      else if (complexity === 'simple' && userTier === 'premium') {
        recommendedService = 'huggingface-sd3';
        confidence = 0.8;
        reasoning = `SD3 for cost optimization - ${OCILCostManager.getSavingsPercentage('huggingface-sd3')}% savings on simple prompts`;
      }
      // Keep complex artistic on DALL-E 3
      else if (complexity === 'complex' && style === 'artistic') {
        recommendedService = 'openai-dalle3';
        confidence = 0.9;
        reasoning = 'DALL-E 3 for complex artistic prompts - superior creative interpretation';
      }
    } else {
      reasoning = 'DALL-E 3 routing - SD3 not available (API key not configured)';
    }
    
    return {
      complexity,
      style,
      isPhotorealistic,
      recommendedService,
      confidence,
      reasoning
    };
  }
}

/**
 * HuggingFace Stable Diffusion 3 Integration
 * Add this method to your existing AIImageService class
 */
export async function generateWithHuggingFaceSD3(request: AIImageRequest): Promise<AIImageResponse> {
  const config = OCILConfigManager.getConfig();
  
  if (!config.huggingFaceApiKey) {
    throw new Error('HuggingFace API key not configured. Please set HUGGINGFACE_API_KEY in Supabase secrets.');
  }

  console.log('🎨 Generating with Stable Diffusion 3:', {
    prompt: request.prompt.substring(0, 50) + '...',
    size: `${request.width || 1024}x${request.height || 1024}`,
    hasNegativePrompt: !!request.negativePrompt
  });

  const endpoint = 'https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-3-medium-diffusers';
  
  const requestBody = {
    inputs: request.prompt,
    parameters: {
      num_inference_steps: 28,
      guidance_scale: 7.0,
      width: request.width || 1024,
      height: request.height || 1024,
      negative_prompt: request.negativePrompt || 'blurry, low quality, distorted, watermark'
    }
  };

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.huggingFaceApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('HuggingFace SD3 API Error:', {
        status: response.status,
        statusText: response.statusText,
        error: errorText
      });
      
      // Provide helpful error messages
      if (response.status === 401) {
        throw new Error('HuggingFace API authentication failed. Check your HUGGINGFACE_API_KEY.');
      } else if (response.status === 429) {
        throw new Error('HuggingFace API rate limit exceeded. Please try again later.');
      } else if (errorText.includes('Model is loading')) {
        throw new Error('SD3 model is loading. Please try again in a few moments.');
      } else {
        throw new Error(`HuggingFace SD3 error (${response.status}): ${errorText}`);
      }
    }

    // Handle different response formats
    const contentType = response.headers.get('Content-Type') || '';
    
    if (contentType.includes('application/json')) {
      const jsonData = await response.json();
      
      if (jsonData.error) {
        throw new Error(`HuggingFace SD3 error: ${jsonData.error}`);
      }
      
      // Some APIs return URLs in JSON
      if (jsonData.url || jsonData.images?.[0]) {
        const imageUrl = jsonData.url || jsonData.images[0];
        return {
          url: imageUrl,
          width: request.width || 1024,
          height: request.height || 1024,
          format: 'png',
          service: 'huggingface-sd3'
        };
      }
      
      throw new Error('Unexpected JSON response format from HuggingFace SD3');
    }
    
    if (contentType.includes('image/')) {
      // Binary image response - convert to data URL
      const imageBuffer = await response.arrayBuffer();
      const base64Image = btoa(String.fromCharCode(...new Uint8Array(imageBuffer)));
      const dataUrl = `data:image/png;base64,${base64Image}`;
      
      console.log('✅ SD3 generation successful:', {
        imageSizeBytes: imageBuffer.byteLength,
        cost: OCILCostManager.getCostForService('huggingface-sd3') + '¢'
      });
      
      return {
        url: dataUrl,
        width: request.width || 1024,
        height: request.height || 1024,
        format: 'png',
        service: 'huggingface-sd3'
      };
    }
    
    throw new Error(`Unexpected response format from HuggingFace SD3: ${contentType}`);
    
  } catch (error) {
    console.error('SD3 generation failed:', error);
    throw error;
  }
}

/**
 * Enhanced service selection with OCIL routing
 * This replaces your existing generateImageWithConfig method
 */
export async function generateImageWithOCILRouting(
  request: AIImageRequest,
  userTier: string = 'free',
  userId?: string
): Promise<AIImageResponse & { ocilMetadata?: any }> {
  
  const startTime = Date.now();
  
  console.log('🎯 OCIL-Enhanced Generation Started:', {
    prompt: request.prompt.substring(0, 50) + '...',
    userTier,
    userId,
    ocilEnabled: OCILConfigManager.shouldUseOCIL(userId)
  });
  
  // Check if OCIL should be used for this user
  if (!OCILConfigManager.shouldUseOCIL(userId)) {
    console.log('📤 Using legacy routing (OCIL disabled for this user)');
    // TODO: Replace with your existing generateImage method
    return await generateWithYourExistingMethod(request);
  }
  
  // Analyze prompt for optimal routing
  const analysis = OCILAnalyzer.analyzePrompt(request.prompt, userTier);
  
  console.log('🧠 OCIL Analysis:', {
    recommendedService: analysis.recommendedService,
    reasoning: analysis.reasoning,
    confidence: analysis.confidence,
    estimatedSavings: OCILCostManager.getSavingsPercentage(analysis.recommendedService) + '%'
  });
  
  // Determine service priority order
  const servicePriority = getServicePriorityOrder(analysis, userTier);
  
  console.log('🔄 Service Priority Order:', servicePriority);
  
  // Try services in priority order
  let lastError: Error | null = null;
  
  for (const serviceName of servicePriority) {
    if (!OCILConfigManager.isServiceAvailable(serviceName)) {
      console.log(`⚠️ Skipping ${serviceName} - API key not configured`);
      continue;
    }
    
    try {
      console.log(`🚀 Attempting generation with ${serviceName}...`);
      
      let result: AIImageResponse;
      
      switch (serviceName) {
        case 'huggingface-sd3':
          result = await generateWithHuggingFaceSD3(request);
          break;
          
        case 'openai-dalle3':
          // TODO: Replace with your existing OpenAI method
          result = await generateWithYourExistingOpenAI(request);
          break;
          
        case 'stability-ai':
          // TODO: Replace with your existing Stability method
          result = await generateWithYourExistingStability(request);
          break;
          
        case 'replicate-flux':
          // TODO: Replace with your existing Replicate method
          result = await generateWithYourExistingReplicate(request);
          break;
          
        default:
          console.warn(`Unknown service: ${serviceName}, skipping...`);
          continue;
      }
      
      // Add OCIL metadata
      const enhancedResult = {
        ...result,
        ocilMetadata: {
          analysisUsed: analysis,
          serviceUsed: serviceName,
          costPerImage: OCILCostManager.getCostForService(serviceName),
          savingsVsDalle: OCILCostManager.calculateSavings(serviceName),
          savingsPercentage: OCILCostManager.getSavingsPercentage(serviceName),
          routingTimeMs: Date.now() - startTime,
          fallbacksUsed: servicePriority.indexOf(serviceName)
        }
      };
      
      console.log('✅ OCIL Generation Complete:', {
        service: serviceName,
        cost: OCILCostManager.getCostForService(serviceName) + '¢',
        savings: OCILCostManager.calculateSavings(serviceName) + '¢',
        timeMs: Date.now() - startTime
      });
      
      return enhancedResult;
      
    } catch (error) {
      console.warn(`❌ ${serviceName} failed:`, error.message);
      lastError = error as Error;
      continue;
    }
  }
  
  throw new Error(`All OCIL services failed. Last error: ${lastError?.message}`);
}

function getServicePriorityOrder(analysis: PromptAnalysis, userTier: string): string[] {
  if (userTier === 'free') {
    // Free users always get existing services only
    return ['openai-dalle3', 'stability-ai', 'replicate-flux'];
  }
  
  // Premium users get intelligent routing
  if (analysis.recommendedService === 'huggingface-sd3') {
    return ['huggingface-sd3', 'openai-dalle3', 'stability-ai', 'replicate-flux'];
  } else {
    return ['openai-dalle3', 'huggingface-sd3', 'stability-ai', 'replicate-flux'];
  }
}

// Placeholder functions - replace these with your actual existing methods
async function generateWithYourExistingMethod(request: AIImageRequest): Promise<AIImageResponse> {
  // TODO: Replace with your existing generateImage method
  throw new Error('Please replace this with your existing generateImage method');
}

async function generateWithYourExistingOpenAI(request: AIImageRequest): Promise<AIImageResponse> {
  // TODO: Replace with your existing generateWithOpenAI method
  throw new Error('Please replace this with your existing generateWithOpenAI method');
}

async function generateWithYourExistingStability(request: AIImageRequest): Promise<AIImageResponse> {
  // TODO: Replace with your existing generateWithStability method
  throw new Error('Please replace this with your existing generateWithStability method');
}

async function generateWithYourExistingReplicate(request: AIImageRequest): Promise<AIImageResponse> {
  // TODO: Replace with your existing generateWithReplicate method
  throw new Error('Please replace this with your existing generateWithReplicate method');
}

/**
 * INTEGRATION INSTRUCTIONS:
 * 
 * 1. Set up environment variables in Supabase:
 *    supabase secrets set HUGGINGFACE_API_KEY="your_hf_key_here"
 *    supabase secrets set OCIL_ENABLED="true"
 *    supabase secrets set OCIL_ROLLOUT_PERCENTAGE="10"
 * 
 * 2. Copy the generateWithHuggingFaceSD3 method to your existing ai-services.ts
 * 
 * 3. Replace the placeholder functions with your existing methods:
 *    - generateWithYourExistingOpenAI → your generateWithOpenAI
 *    - generateWithYourExistingStability → your generateWithStability
 *    - etc.
 * 
 * 4. Update your existing generateImageWithConfig to call generateImageWithOCILRouting
 * 
 * 5. Test with gradual rollout by adjusting OCIL_ROLLOUT_PERCENTAGE
 */
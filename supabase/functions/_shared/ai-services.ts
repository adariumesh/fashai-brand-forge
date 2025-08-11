// AI Service Integration for Promptheos
// Supports multiple AI services with fallback capabilities

export interface AIImageRequest {
  prompt: string
  width?: number
  height?: number
  quality?: 'standard' | 'hd'
  style?: string
  negativePrompt?: string
}

export interface AIImageResponse {
  url: string
  width: number
  height: number
  format: string
  service: string
  requestId?: string
}

export interface AIServiceConfig {
  apiKey: string
  baseUrl?: string
  model?: string
  timeout?: number
}

export class AIImageService {
  private static readonly DEFAULT_CONFIG = {
    width: 1024,
    height: 1024,
    quality: 'hd' as const,
    timeout: 300000 // 5 minutes - realistic for AI generation
  }

  /**
   * OpenAI DALL-E Integration
   * Requires OPENAI_API_KEY environment variable
   */
  static async generateWithOpenAI(request: AIImageRequest): Promise<AIImageResponse> {
    const apiKey = Deno.env.get('OPENAI_API_KEY')
    if (!apiKey) {
      throw new Error('OpenAI API key not configured')
    }

    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: request.prompt,
        n: 1,
        size: `${request.width || this.DEFAULT_CONFIG.width}x${request.height || this.DEFAULT_CONFIG.height}`,
        quality: request.quality || this.DEFAULT_CONFIG.quality,
        response_format: 'url'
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

    return {
      url: imageUrl,
      width: request.width || this.DEFAULT_CONFIG.width,
      height: request.height || this.DEFAULT_CONFIG.height,
      format: 'png',
      service: 'openai-dalle3'
    }
  }

  /**
   * Stability AI Integration
   * Requires STABILITY_API_KEY environment variable
   */
  static async generateWithStability(request: AIImageRequest): Promise<AIImageResponse> {
    const apiKey = Deno.env.get('STABILITY_API_KEY')
    if (!apiKey) {
      throw new Error('Stability AI API key not configured')
    }

    const textPrompts = [{ text: request.prompt, weight: 1 }]
    if (request.negativePrompt) {
      textPrompts.push({ text: request.negativePrompt, weight: -1 })
    }

    const requestBody = {
      text_prompts: textPrompts,
      cfg_scale: 7,
      height: request.height || this.DEFAULT_CONFIG.height,
      width: request.width || this.DEFAULT_CONFIG.width,
      samples: 1,
      steps: 30
    }

    const response = await fetch('https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      let errorMessage = `Stability AI error: ${response.status} ${response.statusText}`
      try {
        const error = await response.json()
        errorMessage = `Stability AI error: ${error.message || error.name || errorMessage}`
      } catch (parseError) {
        const errorText = await response.text()
        errorMessage = `Stability AI error: ${response.status} - ${errorText}`
      }
      throw new Error(errorMessage)
    }

    const data = await response.json()
    const imageBase64 = data.artifacts[0]?.base64

    if (!imageBase64) {
      throw new Error('No image data returned from Stability AI')
    }

    // Convert base64 to blob URL (you might want to save this to Supabase Storage)
    const imageUrl = `data:image/png;base64,${imageBase64}`

    return {
      url: imageUrl,
      width: request.width || this.DEFAULT_CONFIG.width,
      height: request.height || this.DEFAULT_CONFIG.height,
      format: 'png',
      service: 'stability-ai'
    }
  }

  /**
   * Replicate Integration (Flux, Midjourney alternatives)
   * Requires REPLICATE_API_TOKEN environment variable
   */
  static async generateWithReplicate(request: AIImageRequest): Promise<AIImageResponse> {
    const apiToken = Deno.env.get('REPLICATE_API_TOKEN')
    if (!apiToken) {
      throw new Error('Replicate API token not configured')
    }

    // Using Flux Pro model for high-quality t-shirt designs
    const response = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        'Authorization': `Token ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        version: 'black-forest-labs/flux-pro',
        input: {
          prompt: request.prompt,
          width: request.width || this.DEFAULT_CONFIG.width,
          height: request.height || this.DEFAULT_CONFIG.height,
          num_outputs: 1,
          guidance_scale: 3.5,
          num_inference_steps: 28,
          output_format: 'png'
        }
      })
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(`Replicate API error: ${error.detail || response.statusText}`)
    }

    const prediction = await response.json()
    
    // Poll for completion
    let result = prediction
    while (result.status === 'starting' || result.status === 'processing') {
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      const pollResponse = await fetch(`https://api.replicate.com/v1/predictions/${result.id}`, {
        headers: {
          'Authorization': `Token ${apiToken}`,
        }
      })
      
      result = await pollResponse.json()
    }

    if (result.status === 'failed') {
      throw new Error(`Replicate generation failed: ${result.error}`)
    }

    const imageUrl = result.output?.[0]
    if (!imageUrl) {
      throw new Error('No image URL returned from Replicate')
    }

    return {
      url: imageUrl,
      width: request.width || this.DEFAULT_CONFIG.width,
      height: request.height || this.DEFAULT_CONFIG.height,
      format: 'png',
      service: 'replicate-flux',
      requestId: result.id
    }
  }

  /**
   * Smart service selection with fallback
   * Tries multiple services in order of preference
   */
  static async generateImage(request: AIImageRequest): Promise<AIImageResponse> {
    const services = [
      { name: 'OpenAI', method: () => this.generateWithOpenAI(request) },
      { name: 'Replicate', method: () => this.generateWithReplicate(request) },
      { name: 'Stability', method: () => this.generateWithStability(request) }
    ]

    let lastError: Error | null = null

    for (const service of services) {
      try {
        console.log(`Attempting image generation with ${service.name}...`)
        const result = await service.method()
        console.log(`Successfully generated image with ${service.name}`)
        return result
      } catch (error) {
        console.warn(`${service.name} failed:`, error.message)
        lastError = error
        continue
      }
    }

    throw new Error(`All AI services failed. Last error: ${lastError?.message}`)
  }

  /**
   * Get available services based on configured API keys
   */
  static getAvailableServices(): string[] {
    const services = []
    
    if (Deno.env.get('OPENAI_API_KEY')) services.push('OpenAI DALL-E 3')
    if (Deno.env.get('REPLICATE_API_TOKEN')) services.push('Replicate Flux')
    if (Deno.env.get('STABILITY_API_KEY')) services.push('Stability AI')
    
    return services
  }

  /**
   * Enhanced service selection with configuration management
   */
  static async generateImageWithConfig(request: AIImageRequest): Promise<AIImageResponse> {
    try {
      // Try to use ConfigManager for service selection
      const config = await import('./config.ts').then(m => m.ConfigManager.getInstance())
      const preferredService = config.getPreferredAIService()
      
      if (preferredService && preferredService.enabled) {
        console.log(`Using preferred AI service: ${preferredService.name}`)
        
        // Route to appropriate service based on configuration
        if (preferredService.name.includes('OpenAI')) {
          return await this.generateWithOpenAI(request)
        } else if (preferredService.name.includes('Replicate')) {
          return await this.generateWithReplicate(request)
        } else if (preferredService.name.includes('Stability')) {
          return await this.generateWithStability(request)
        }
      }
    } catch (configError) {
      console.warn('Config manager not available, falling back to default service selection:', configError.message)
    }

    // Fallback to original service selection
    return await this.generateImage(request)
  }
}
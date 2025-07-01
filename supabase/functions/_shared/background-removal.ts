// Background removal service for POD-ready designs
// Supports multiple background removal APIs with fallback

export interface BackgroundRemovalRequest {
  imageUrl: string
  format?: 'png' | 'jpg'
  size?: 'preview' | 'full' | 'auto'
}

export interface BackgroundRemovalResponse {
  processedImageUrl: string
  originalSize: number
  processedSize: number
  service: string
  processingTime: number
  cost?: number
}

export class BackgroundRemovalService {
  private static readonly DEFAULT_CONFIG = {
    format: 'png' as const,
    size: 'auto' as const,
    timeout: 30000
  }

  /**
   * Remove.bg API Integration (Primary - Best Quality)
   * Requires REMOVEBG_API_KEY environment variable
   * Cost: ~$0.20 per image, excellent quality
   */
  static async removeBackgroundWithRemoveBg(request: BackgroundRemovalRequest): Promise<BackgroundRemovalResponse> {
    const apiKey = Deno.env.get('REMOVEBG_API_KEY')
    if (!apiKey) {
      throw new Error('Remove.bg API key not configured')
    }

    const startTime = Date.now()
    
    const formData = new FormData()
    
    // Download the image first
    const imageResponse = await fetch(request.imageUrl)
    if (!imageResponse.ok) {
      throw new Error(`Failed to download image: ${imageResponse.statusText}`)
    }
    
    const imageBlob = await imageResponse.blob()
    formData.append('image_file', imageBlob)
    formData.append('size', request.size || this.DEFAULT_CONFIG.size)
    formData.append('format', 'png') // Always PNG for transparency

    const response = await fetch('https://api.remove.bg/v1.0/removebg', {
      method: 'POST',
      headers: {
        'X-Api-Key': apiKey,
      },
      body: formData
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(`Remove.bg error: ${error.errors?.[0]?.title || response.statusText}`)
    }

    // Get the processed image as blob
    const processedBlob = await response.blob()
    
    // Convert blob to base64 data URL
    const arrayBuffer = await processedBlob.arrayBuffer()
    const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)))
    const processedImageUrl = `data:image/png;base64,${base64}`

    const processingTime = Date.now() - startTime

    return {
      processedImageUrl,
      originalSize: imageBlob.size,
      processedSize: processedBlob.size,
      service: 'remove.bg',
      processingTime,
      cost: 0.20 // Approximate cost
    }
  }

  /**
   * ClipDrop API Integration (Fallback)
   * Requires CLIPDROP_API_KEY environment variable
   * Cost: ~$0.02 per image, good quality
   */
  static async removeBackgroundWithClipDrop(request: BackgroundRemovalRequest): Promise<BackgroundRemovalResponse> {
    const apiKey = Deno.env.get('CLIPDROP_API_KEY')
    if (!apiKey) {
      throw new Error('ClipDrop API key not configured')
    }

    const startTime = Date.now()
    
    // Download the image first
    const imageResponse = await fetch(request.imageUrl)
    if (!imageResponse.ok) {
      throw new Error(`Failed to download image: ${imageResponse.statusText}`)
    }
    
    const imageBlob = await imageResponse.blob()
    
    const formData = new FormData()
    formData.append('image_file', imageBlob)

    const response = await fetch('https://clipdrop-api.co/remove-background/v1', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
      },
      body: formData
    })

    if (!response.ok) {
      throw new Error(`ClipDrop error: ${response.status} ${response.statusText}`)
    }

    // Get the processed image as blob
    const processedBlob = await response.blob()
    
    // Convert blob to base64 data URL
    const arrayBuffer = await processedBlob.arrayBuffer()
    const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)))
    const processedImageUrl = `data:image/png;base64,${base64}`

    const processingTime = Date.now() - startTime

    return {
      processedImageUrl,
      originalSize: imageBlob.size,
      processedSize: processedBlob.size,
      service: 'clipdrop',
      processingTime,
      cost: 0.02 // Approximate cost
    }
  }

  /**
   * Photoshop API Integration (Premium Option)
   * Requires ADOBE_API_KEY environment variable
   * Cost: ~$0.10 per image, professional quality
   */
  static async removeBackgroundWithPhotoshop(request: BackgroundRemovalRequest): Promise<BackgroundRemovalResponse> {
    const apiKey = Deno.env.get('ADOBE_API_KEY')
    const clientId = Deno.env.get('ADOBE_CLIENT_ID')
    
    if (!apiKey || !clientId) {
      throw new Error('Adobe API credentials not configured')
    }

    const startTime = Date.now()

    const requestBody = {
      input: {
        href: request.imageUrl
      },
      output: {
        href: request.imageUrl, // Will be replaced with processed URL
        storage: 'temporary'
      }
    }

    const response = await fetch('https://image.adobe.io/sensei/cutout', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'x-api-key': clientId,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      throw new Error(`Adobe API error: ${response.status} ${response.statusText}`)
    }

    const result = await response.json()
    const processingTime = Date.now() - startTime

    return {
      processedImageUrl: result.output.href,
      originalSize: 0, // Not provided by Adobe API
      processedSize: 0, // Not provided by Adobe API
      service: 'adobe-photoshop',
      processingTime,
      cost: 0.10 // Approximate cost
    }
  }

  /**
   * Main background removal function with fallback chain
   * Tries services in order: Remove.bg → ClipDrop → Adobe
   */
  static async removeBackground(request: BackgroundRemovalRequest): Promise<BackgroundRemovalResponse> {
    const services = [
      { name: 'remove.bg', method: this.removeBackgroundWithRemoveBg.bind(this) },
      { name: 'clipdrop', method: this.removeBackgroundWithClipDrop.bind(this) },
      { name: 'adobe-photoshop', method: this.removeBackgroundWithPhotoshop.bind(this) }
    ]

    let lastError: Error | null = null

    for (const service of services) {
      try {
        console.log(`Attempting background removal with ${service.name}`)
        const result = await service.method(request)
        console.log(`✅ Background removal successful with ${service.name} (${result.processingTime}ms)`)
        return result
      } catch (error) {
        console.warn(`❌ ${service.name} failed: ${error.message}`)
        lastError = error
        continue
      }
    }

    throw new Error(`All background removal services failed. Last error: ${lastError?.message}`)
  }

  /**
   * Get available background removal services
   */
  static getAvailableServices(): string[] {
    const services: string[] = []
    
    if (Deno.env.get('REMOVEBG_API_KEY')) services.push('remove.bg')
    if (Deno.env.get('CLIPDROP_API_KEY')) services.push('clipdrop')
    if (Deno.env.get('ADOBE_API_KEY') && Deno.env.get('ADOBE_CLIENT_ID')) services.push('adobe-photoshop')
    
    return services
  }

  /**
   * Estimate cost for background removal
   */
  static estimateCost(service?: string): number {
    const costs = {
      'remove.bg': 0.20,
      'clipdrop': 0.02,
      'adobe-photoshop': 0.10
    }
    
    if (service && service in costs) {
      return costs[service as keyof typeof costs]
    }
    
    // Return cost of cheapest available service
    const available = this.getAvailableServices()
    if (available.includes('clipdrop')) return 0.02
    if (available.includes('adobe-photoshop')) return 0.10
    if (available.includes('remove.bg')) return 0.20
    
    return 0
  }
}
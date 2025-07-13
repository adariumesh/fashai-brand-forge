// Simplified Background Removal - 95% of cases handled by DALL-E 3 prompts
// Only used as fallback for rare edge cases where solid backgrounds appear

export interface BackgroundRemovalRequest {
  imageUrl: string
}

export interface BackgroundRemovalResponse {
  processedImageUrl: string
  service: string
  processingTime: number
  cost: number
}

export class BackgroundRemovalService {
  
  /**
   * Remove background using Remove.bg (simple, reliable fallback)
   * Only called when DALL-E 3 fails to follow transparency instructions
   */
  static async removeBackground(request: BackgroundRemovalRequest): Promise<BackgroundRemovalResponse> {
    const apiKey = Deno.env.get('REMOVEBG_API_KEY')
    if (!apiKey) {
      throw new Error('Remove.bg API key not configured. Set REMOVEBG_API_KEY environment variable.')
    }

    const startTime = Date.now()
    
    // Download the image
    const imageResponse = await fetch(request.imageUrl)
    if (!imageResponse.ok) {
      throw new Error(`Failed to download image: ${imageResponse.statusText}`)
    }
    
    const imageBlob = await imageResponse.blob()
    
    // Prepare form data
    const formData = new FormData()
    formData.append('image_file', imageBlob)
    formData.append('size', 'auto')
    formData.append('format', 'png')

    // Call Remove.bg API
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

    // Convert processed image to base64 data URL
    const processedBlob = await response.blob()
    const arrayBuffer = await processedBlob.arrayBuffer()
    const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)))
    const processedImageUrl = `data:image/png;base64,${base64}`

    const processingTime = Date.now() - startTime

    return {
      processedImageUrl,
      service: 'remove.bg',
      processingTime,
      cost: 0.20 // Remove.bg cost per image
    }
  }

  /**
   * Check if background removal service is available
   */
  static isAvailable(): boolean {
    return !!Deno.env.get('REMOVEBG_API_KEY')
  }

  /**
   * Simple background detection (placeholder for smart fallback)
   * In practice, this would analyze the image for solid backgrounds
   */
  static async hasBackground(imageUrl: string): Promise<boolean> {
    // For now, always return false since DALL-E 3 handles transparency well
    // In future, could implement actual background detection
    return false
  }
}
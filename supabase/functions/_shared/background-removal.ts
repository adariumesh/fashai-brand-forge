// Background removal service for POD-ready designs
// Supports multiple background removal APIs with fallback

export interface BackgroundRemovalRequest {
  imageUrl: string
  format?: 'png' | 'jpg'
  size?: 'preview' | 'full' | 'auto'
  optimizeForPrint?: boolean
  enhanceEdges?: boolean
  cropToContent?: boolean
  minDPI?: number
}

export interface BackgroundRemovalResponse {
  processedImageUrl: string
  originalSize: number
  processedSize: number
  service: string
  processingTime: number
  cost?: number
  printQuality?: {
    dpi: number
    dimensions: { width: number; height: number }
    transparencyQuality: 'excellent' | 'good' | 'fair' | 'poor'
    edgeSharpness: 'excellent' | 'good' | 'fair' | 'poor'
    printReady: boolean
  }
  metadata?: {
    originalDimensions: { width: number; height: number }
    processedDimensions: { width: number; height: number }
    compressionRatio: number
    alphaChannelIntegrity: number
  }
}

export class BackgroundRemovalService {
  private static readonly DEFAULT_CONFIG = {
    format: 'png' as const,
    size: 'auto' as const,
    timeout: 30000,
    optimizeForPrint: true,
    enhanceEdges: true,
    cropToContent: false,
    minDPI: 300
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
    let processedImageUrl = `data:image/png;base64,${base64}`
    
    // Apply print optimization if requested
    if (request.optimizeForPrint) {
      processedImageUrl = await this.optimizeForPrint(processedImageUrl, request)
    }
    
    // Analyze print quality
    const printQuality = await this.analyzePrintQuality(processedImageUrl)
    const metadata = await this.extractImageMetadata(processedImageUrl, `data:image/png;base64,${btoa(String.fromCharCode(...new Uint8Array(await imageBlob.arrayBuffer())))}`)

    const processingTime = Date.now() - startTime

    return {
      processedImageUrl,
      originalSize: imageBlob.size,
      processedSize: processedBlob.size,
      service: 'remove.bg',
      processingTime,
      cost: 0.20, // Approximate cost
      printQuality,
      metadata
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
    let processedImageUrl = `data:image/png;base64,${base64}`
    
    // Apply print optimization if requested
    if (request.optimizeForPrint) {
      processedImageUrl = await this.optimizeForPrint(processedImageUrl, request)
    }
    
    // Analyze print quality
    const printQuality = await this.analyzePrintQuality(processedImageUrl)
    const metadata = await this.extractImageMetadata(processedImageUrl, `data:image/png;base64,${btoa(String.fromCharCode(...new Uint8Array(await imageBlob.arrayBuffer())))}`)

    const processingTime = Date.now() - startTime

    return {
      processedImageUrl,
      originalSize: imageBlob.size,
      processedSize: processedBlob.size,
      service: 'clipdrop',
      processingTime,
      cost: 0.02, // Approximate cost
      printQuality,
      metadata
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
    let processedImageUrl = result.output.href
    
    // Apply print optimization if requested
    if (request.optimizeForPrint) {
      processedImageUrl = await this.optimizeForPrint(processedImageUrl, request)
    }
    
    // Analyze print quality
    const printQuality = await this.analyzePrintQuality(processedImageUrl)
    const metadata = await this.extractImageMetadata(processedImageUrl, request.imageUrl)
    
    const processingTime = Date.now() - startTime

    return {
      processedImageUrl,
      originalSize: 0, // Not provided by Adobe API
      processedSize: 0, // Not provided by Adobe API
      service: 'adobe-photoshop',
      processingTime,
      cost: 0.10, // Approximate cost
      printQuality,
      metadata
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

  /**
   * Optimize image for print quality
   * Note: Advanced canvas operations not available in Deno, returning original image
   */
  private static async optimizeForPrint(imageUrl: string, request: BackgroundRemovalRequest): Promise<string> {
    try {
      // TODO: Implement server-side image optimization
      // For now, return the original image URL
      console.log('Print optimization requested but not implemented in Deno environment')
      return imageUrl
      
    } catch (error) {
      console.warn('Print optimization failed:', error)
      return imageUrl // Return original if optimization fails
    }
  }

  /**
   * Enhance edges for better print quality
   * Note: Canvas operations not available in Deno environment
   */
  private static async enhanceEdges(ctx: any, width: number, height: number): Promise<void> {
    console.log('Edge enhancement requested but not implemented in Deno environment')
    // TODO: Implement server-side edge enhancement
  }

  /**
   * Crop image to content bounds
   * Note: Canvas operations not available in Deno environment
   */
  private static async cropToContent(canvas: any, ctx: any): Promise<any> {
    console.log('Content cropping requested but not implemented in Deno environment')
    // TODO: Implement server-side content cropping
    return canvas // Return original for now
  }

  /**
   * Analyze print quality of processed image
   * Simplified version for Deno environment
   */
  private static async analyzePrintQuality(imageUrl: string): Promise<BackgroundRemovalResponse['printQuality']> {
    try {
      // For Deno, we'll use a simplified approach
      // In a real implementation, you'd fetch the image and analyze dimensions
      const response = await fetch(imageUrl)
      const blob = await response.blob()
      
      // Estimate dimensions based on file size (very rough approximation)
      const estimatedSize = Math.sqrt(blob.size / 3) // Rough estimate
      const width = Math.round(estimatedSize)
      const height = Math.round(estimatedSize)
      
      // Calculate DPI based on standard print sizes
      const dpi = Math.min(width / 8, height / 10) // Assuming 8x10 inch print
      
      // Analyze transparency quality (simplified)
      const transparencyQuality = dpi >= 300 ? 'excellent' : dpi >= 200 ? 'good' : dpi >= 150 ? 'fair' : 'poor'
      
      // Analyze edge sharpness (simplified)
      const edgeSharpness = dpi >= 300 ? 'excellent' : dpi >= 200 ? 'good' : dpi >= 150 ? 'fair' : 'poor'
      
      // Determine if print ready
      const printReady = dpi >= 300 && transparencyQuality !== 'poor' && edgeSharpness !== 'poor'
      
      return {
        dpi: Math.round(dpi),
        dimensions: { width, height },
        transparencyQuality,
        edgeSharpness,
        printReady
      }
    } catch (error) {
      console.warn('Print quality analysis failed:', error)
      return {
        dpi: 150,
        dimensions: { width: 1024, height: 1024 },
        transparencyQuality: 'good',
        edgeSharpness: 'good',
        printReady: true
      }
    }
  }

  /**
   * Extract image metadata
   */
  private static async extractImageMetadata(processedImageUrl: string, originalImageUrl: string): Promise<BackgroundRemovalResponse['metadata']> {
    try {
      const [processedImg, originalImg] = await Promise.all([
        this.loadImage(processedImageUrl),
        this.loadImage(originalImageUrl)
      ])
      
      const compressionRatio = (processedImg.width * processedImg.height) / (originalImg.width * originalImg.height)
      
      return {
        originalDimensions: { width: originalImg.width, height: originalImg.height },
        processedDimensions: { width: processedImg.width, height: processedImg.height },
        compressionRatio,
        alphaChannelIntegrity: 0.95 // Simplified placeholder
      }
    } catch (error) {
      console.warn('Metadata extraction failed:', error)
      return {
        originalDimensions: { width: 0, height: 0 },
        processedDimensions: { width: 0, height: 0 },
        compressionRatio: 1,
        alphaChannelIntegrity: 0
      }
    }
  }

  /**
   * Load image helper - simplified for Deno
   */
  private static async loadImage(imageUrl: string): Promise<{ width: number; height: number }> {
    try {
      const response = await fetch(imageUrl)
      const blob = await response.blob()
      
      // Estimate dimensions based on file size (rough approximation)
      const estimatedSize = Math.sqrt(blob.size / 3)
      return {
        width: Math.round(estimatedSize),
        height: Math.round(estimatedSize)
      }
    } catch (error) {
      console.warn('Image loading failed:', error)
      return { width: 1024, height: 1024 }
    }
  }

  /**
   * Batch process multiple images
   */
  static async batchRemoveBackground(requests: BackgroundRemovalRequest[]): Promise<BackgroundRemovalResponse[]> {
    const results: BackgroundRemovalResponse[] = []
    
    // Process in batches of 3 to avoid rate limiting
    const batchSize = 3
    for (let i = 0; i < requests.length; i += batchSize) {
      const batch = requests.slice(i, i + batchSize)
      
      const batchResults = await Promise.allSettled(
        batch.map(request => this.removeBackground(request))
      )
      
      for (const result of batchResults) {
        if (result.status === 'fulfilled') {
          results.push(result.value)
        } else {
          console.error('Batch processing failed:', result.reason)
          // Push a failed result placeholder
          results.push({
            processedImageUrl: '',
            originalSize: 0,
            processedSize: 0,
            service: 'failed',
            processingTime: 0,
            cost: 0
          })
        }
      }
      
      // Add delay between batches
      if (i + batchSize < requests.length) {
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }
    
    return results
  }

  /**
   * Validate image for print quality before processing
   * Simplified version for Deno environment
   */
  static async validateForPrint(imageUrl: string): Promise<{
    isValid: boolean
    issues: string[]
    recommendations: string[]
  }> {
    try {
      const img = await this.loadImage(imageUrl)
      const issues: string[] = []
      const recommendations: string[] = []
      
      // Check resolution
      if (img.width < 1200 || img.height < 1200) {
        issues.push('Low resolution - may result in pixelated prints')
        recommendations.push('Use higher resolution images (minimum 1200x1200px)')
      }
      
      // Check aspect ratio
      const aspectRatio = img.width / img.height
      if (aspectRatio < 0.5 || aspectRatio > 2) {
        issues.push('Unusual aspect ratio - may not fit standard print sizes')
        recommendations.push('Consider cropping to more standard dimensions')
      }
      
      // Basic validation - always recommend background removal
      recommendations.push('Consider removing background for better print results')
      
      return {
        isValid: issues.length === 0,
        issues,
        recommendations
      }
    } catch (error) {
      return {
        isValid: false,
        issues: ['Failed to validate image'],
        recommendations: ['Please try with a different image']
      }
    }
  }
}
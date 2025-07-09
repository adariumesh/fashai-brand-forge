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
   */
  private static async optimizeForPrint(imageUrl: string, request: BackgroundRemovalRequest): Promise<string> {
    try {
      // Create a canvas element for image processing
      const canvas = new OffscreenCanvas(1, 1)
      const ctx = canvas.getContext('2d')
      
      if (!ctx) {
        throw new Error('Canvas context not available')
      }

      // Load the image
      const img = new Image()
      await new Promise((resolve, reject) => {
        img.onload = resolve
        img.onerror = reject
        img.src = imageUrl
      })

      // Calculate optimal dimensions for print (minimum 300 DPI)
      const minDPI = request.minDPI || 300
      const targetWidth = Math.max(img.width, (8 * minDPI)) // 8 inches minimum width
      const targetHeight = Math.max(img.height, (10 * minDPI)) // 10 inches minimum height
      
      // Resize canvas to target dimensions
      canvas.width = targetWidth
      canvas.height = targetHeight
      
      // Apply image smoothing for better quality
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      
      // Draw the image with high quality scaling
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
      
      // Enhance edges if requested
      if (request.enhanceEdges) {
        await this.enhanceEdges(ctx, targetWidth, targetHeight)
      }
      
      // Crop to content if requested
      if (request.cropToContent) {
        const croppedCanvas = await this.cropToContent(canvas, ctx)
        return croppedCanvas.convertToBlob({ type: 'image/png' }).then(blob => {
          return new Promise((resolve) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result as string)
            reader.readAsDataURL(blob)
          })
        })
      }
      
      // Convert to blob and return as data URL
      const blob = await canvas.convertToBlob({ type: 'image/png' })
      return new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.readAsDataURL(blob)
      })
      
    } catch (error) {
      console.warn('Print optimization failed:', error)
      return imageUrl // Return original if optimization fails
    }
  }

  /**
   * Enhance edges for better print quality
   */
  private static async enhanceEdges(ctx: OffscreenCanvasRenderingContext2D, width: number, height: number): Promise<void> {
    const imageData = ctx.getImageData(0, 0, width, height)
    const data = imageData.data
    
    // Apply edge enhancement algorithm
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3]
      
      // Enhance edge pixels (pixels with partial transparency)
      if (alpha > 0 && alpha < 255) {
        // Sharpen the edge by increasing contrast
        const factor = 1.2
        data[i] = Math.min(255, data[i] * factor)     // Red
        data[i + 1] = Math.min(255, data[i + 1] * factor) // Green
        data[i + 2] = Math.min(255, data[i + 2] * factor) // Blue
        
        // Improve alpha channel definition
        data[i + 3] = alpha > 127 ? Math.min(255, alpha * 1.1) : Math.max(0, alpha * 0.9)
      }
    }
    
    ctx.putImageData(imageData, 0, 0)
  }

  /**
   * Crop image to content bounds
   */
  private static async cropToContent(canvas: OffscreenCanvas, ctx: OffscreenCanvasRenderingContext2D): Promise<OffscreenCanvas> {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    
    let minX = canvas.width, minY = canvas.height, maxX = 0, maxY = 0
    
    // Find content bounds
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const alpha = data[(y * canvas.width + x) * 4 + 3]
        if (alpha > 0) {
          minX = Math.min(minX, x)
          minY = Math.min(minY, y)
          maxX = Math.max(maxX, x)
          maxY = Math.max(maxY, y)
        }
      }
    }
    
    // Add padding
    const padding = 20
    minX = Math.max(0, minX - padding)
    minY = Math.max(0, minY - padding)
    maxX = Math.min(canvas.width - 1, maxX + padding)
    maxY = Math.min(canvas.height - 1, maxY + padding)
    
    // Create new canvas with cropped dimensions
    const croppedCanvas = new OffscreenCanvas(maxX - minX + 1, maxY - minY + 1)
    const croppedCtx = croppedCanvas.getContext('2d')
    
    if (!croppedCtx) {
      return canvas // Return original if cropping fails
    }
    
    // Copy cropped content
    const croppedImageData = ctx.getImageData(minX, minY, maxX - minX + 1, maxY - minY + 1)
    croppedCtx.putImageData(croppedImageData, 0, 0)
    
    return croppedCanvas
  }

  /**
   * Analyze print quality of processed image
   */
  private static async analyzePrintQuality(imageUrl: string): Promise<BackgroundRemovalResponse['printQuality']> {
    try {
      const img = new Image()
      await new Promise((resolve, reject) => {
        img.onload = resolve
        img.onerror = reject
        img.src = imageUrl
      })
      
      const width = img.width
      const height = img.height
      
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
        dpi: 0,
        dimensions: { width: 0, height: 0 },
        transparencyQuality: 'poor',
        edgeSharpness: 'poor',
        printReady: false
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
   * Load image helper
   */
  private static async loadImage(imageUrl: string): Promise<HTMLImageElement> {
    const img = new Image()
    return new Promise((resolve, reject) => {
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = imageUrl
    })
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
   */
  static validateForPrint(imageUrl: string): Promise<{
    isValid: boolean
    issues: string[]
    recommendations: string[]
  }> {
    return new Promise(async (resolve) => {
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
        
        // Check file size (approximate)
        const canvas = new OffscreenCanvas(img.width, img.height)
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(img, 0, 0)
          const imageData = ctx.getImageData(0, 0, img.width, img.height)
          
          // Check for transparency (simplified)
          let hasTransparency = false
          for (let i = 3; i < imageData.data.length; i += 4) {
            if (imageData.data[i] < 255) {
              hasTransparency = true
              break
            }
          }
          
          if (!hasTransparency) {
            recommendations.push('Consider removing background for better print results')
          }
        }
        
        resolve({
          isValid: issues.length === 0,
          issues,
          recommendations
        })
      } catch (error) {
        resolve({
          isValid: false,
          issues: ['Failed to validate image'],
          recommendations: ['Please try with a different image']
        })
      }
    })
  }
}
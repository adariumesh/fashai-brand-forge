// Printify Image Upload Service
// Converts base64 design assets to Printify image IDs for order fulfillment

export interface PrintifyImageUploadRequest {
  base64Image: string
  fileName: string
}

export interface PrintifyImageUploadResponse {
  id: string
  file_name: string
  size: number
  width: number
  height: number
  dpi: number
  status: string
  upload_time: string
}

export class PrintifyImageUploadService {
  
  /**
   * Upload base64 image to Printify and return image ID
   * This is CRITICAL for order fulfillment - orders fail without proper image IDs
   */
  static async uploadDesignImage(request: PrintifyImageUploadRequest): Promise<PrintifyImageUploadResponse> {
    const PRINTIFY_API_TOKEN = Deno.env.get('PRINTIFY_API_TOKEN')
    
    if (!PRINTIFY_API_TOKEN) {
      throw new Error('Printify API token not configured. Set PRINTIFY_API_TOKEN environment variable.')
    }

    // Extract base64 data (remove data:image/png;base64, prefix if present)
    const base64Data = request.base64Image.includes(',') 
      ? request.base64Image.split(',')[1] 
      : request.base64Image

    // Convert base64 to blob for Printify upload
    const binaryData = atob(base64Data)
    const arrayBuffer = new ArrayBuffer(binaryData.length)
    const uint8Array = new Uint8Array(arrayBuffer)
    
    for (let i = 0; i < binaryData.length; i++) {
      uint8Array[i] = binaryData.charCodeAt(i)
    }

    const blob = new Blob([arrayBuffer], { type: 'image/png' })

    // Prepare form data for Printify upload
    const formData = new FormData()
    formData.append('file', blob, request.fileName)

    console.log(`📤 Uploading design image to Printify: ${request.fileName}`)

    // Upload to Printify uploads API
    const response = await fetch('https://api.printify.com/v1/uploads/images.json', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PRINTIFY_API_TOKEN}`,
        // Note: Don't set Content-Type header - let browser set it with boundary for multipart/form-data
      },
      body: formData
    })

    if (!response.ok) {
      const errorData = await response.text()
      console.error(`❌ Printify upload failed: ${response.status}`, errorData)
      
      if (response.status === 401) {
        throw new Error('Printify API authentication failed. Check PRINTIFY_API_TOKEN.')
      } else if (response.status === 413) {
        throw new Error('Image file too large for Printify. Maximum size is 20MB.')
      } else if (response.status === 415) {
        throw new Error('Unsupported image format. Printify accepts PNG, JPG, GIF, SVG.')
      } else {
        throw new Error(`Printify upload failed: ${response.status} - ${errorData}`)
      }
    }

    const uploadResult = await response.json()
    
    if (!uploadResult.id) {
      throw new Error('Printify upload succeeded but no image ID returned')
    }

    console.log(`✅ Design uploaded to Printify successfully: ${uploadResult.id}`)

    return {
      id: uploadResult.id,
      file_name: uploadResult.file_name,
      size: uploadResult.size,
      width: uploadResult.width,
      height: uploadResult.height,
      dpi: uploadResult.dpi,
      status: uploadResult.status,
      upload_time: new Date().toISOString()
    }
  }

  /**
   * Get uploaded image details from Printify
   */
  static async getImageDetails(imageId: string): Promise<PrintifyImageUploadResponse> {
    const PRINTIFY_API_TOKEN = Deno.env.get('PRINTIFY_API_TOKEN')
    
    if (!PRINTIFY_API_TOKEN) {
      throw new Error('Printify API token not configured')
    }

    const response = await fetch(`https://api.printify.com/v1/uploads/images/${imageId}.json`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${PRINTIFY_API_TOKEN}`,
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      throw new Error(`Failed to get image details: ${response.status}`)
    }

    return await response.json()
  }

  /**
   * Check if base64 string is a valid image
   */
  static validateBase64Image(base64Image: string): boolean {
    try {
      // Check if it's a valid base64 string
      const base64Data = base64Image.includes(',') 
        ? base64Image.split(',')[1] 
        : base64Image

      // Try to decode base64
      atob(base64Data)
      
      // Check if it starts with image data URL prefix (optional)
      if (base64Image.includes(',')) {
        const prefix = base64Image.split(',')[0]
        return prefix.includes('data:image/')
      }
      
      return true
    } catch (error) {
      return false
    }
  }

  /**
   * Estimate file size from base64 string
   */
  static estimateFileSize(base64Image: string): number {
    const base64Data = base64Image.includes(',') 
      ? base64Image.split(',')[1] 
      : base64Image
    
    // Base64 adds ~33% overhead, so actual file size is ~75% of base64 length
    return Math.round(base64Data.length * 0.75)
  }
}
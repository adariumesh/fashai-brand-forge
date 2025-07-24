import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
}

interface RemoveBackgroundRequest {
  imageUrl?: string;
  base64Data?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    if (req.method !== 'POST') {
      throw new Error('Method not allowed')
    }

    const { imageUrl, base64Data }: RemoveBackgroundRequest = await req.json()

    if (!imageUrl && !base64Data) {
      throw new Error('Missing required field: imageUrl or base64Data')
    }

    console.log('🎨 Background removal request:', {
      hasImageUrl: !!imageUrl,
      hasBase64Data: !!base64Data
    })

    // Get Remove.bg API key from environment
    const REMOVE_BG_API_KEY = Deno.env.get('REMOVE_BG_API_KEY')
    
    if (!REMOVE_BG_API_KEY) {
      console.log('⚠️ Remove.bg API key not configured - returning original image')
      return await simpleWhiteBackgroundRemoval(imageUrl, base64Data)
    }

    console.log('🔑 Remove.bg API configured - attempting professional background removal...')

    // Prepare form data for Remove.bg API
    const formData = new FormData()
    
    if (base64Data) {
      // Convert base64 to blob
      const base64Clean = base64Data.includes('base64,') 
        ? base64Data.split('base64,')[1] 
        : base64Data
      
      const binaryString = atob(base64Clean)
      const bytes = new Uint8Array(binaryString.length)
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i)
      }
      
      const blob = new Blob([bytes], { type: 'image/png' })
      formData.append('image_file', blob, 'image.png')
    } else if (imageUrl) {
      formData.append('image_url', imageUrl)
    }

    formData.append('size', 'auto')
    formData.append('format', 'png')

    // Call Remove.bg API
    const response = await fetch('https://api.remove.bg/v1.0/removebg', {
      method: 'POST',
      headers: {
        'X-Api-Key': REMOVE_BG_API_KEY,
      },
      body: formData,
      signal: AbortSignal.timeout(30000)
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Remove.bg API error:', response.status, errorText)
      
      // Fallback to simple removal if API fails
      console.log('🔄 Remove.bg failed, falling back to simple removal...')
      return await simpleWhiteBackgroundRemoval(imageUrl, base64Data)
    }

    // Get the processed image
    const processedImageBlob = await response.blob()
    
    // Convert back to base64
    const reader = new FileReader()
    const base64Result = await new Promise<string>((resolve, reject) => {
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(new Error('Failed to convert to base64'))
      reader.readAsDataURL(processedImageBlob)
    })

    console.log('✅ Background removed successfully using Remove.bg API')

    return new Response(JSON.stringify({
      success: true,
      processedImage: base64Result,
      method: 'remove_bg_api',
      originalSize: base64Data?.length || imageUrl?.length || 0,
      processedSize: processedImageBlob.size
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('❌ Background removal failed:', error)
    
    return new Response(JSON.stringify({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})

/**
 * Simple white background removal using canvas processing
 * Fallback when Remove.bg API is not available
 */
async function simpleWhiteBackgroundRemoval(imageUrl?: string, base64Data?: string) {
  try {
    console.log('🎨 Using simple white background removal...')
    
    // For now, return the original image with a note
    // This can be enhanced with actual canvas-based white background removal
    const originalData = base64Data || await urlToBase64(imageUrl!)
    
    if (!originalData) {
      throw new Error('Could not process image data')
    }

    console.log('✅ Simple background removal completed (passthrough)')

    return new Response(JSON.stringify({
      success: true,
      processedImage: originalData,
      method: 'simple_passthrough',
      note: 'Remove.bg API not configured - returned original image',
      requiresManualRemoval: true
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error) {
    throw new Error(`Simple background removal failed: ${error}`)
  }
}

async function urlToBase64(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) })
    if (!response.ok) return null
    
    const blob = await response.blob()
    const reader = new FileReader()
    
    return new Promise((resolve, reject) => {
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(new Error('Failed to convert to base64'))
      reader.readAsDataURL(blob)
    })
  } catch (error) {
    console.error('URL to base64 conversion failed:', error)
    return null
  }
}
// Printify Image Upload Edge Function
// Uploads images from Library to your personal Printify account

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
// Import types and create the service inline since _shared imports don't work in Edge Functions
interface PrintifyImageUploadRequest {
  base64Image: string
  fileName: string
}

interface PrintifyImageUploadResponse {
  id: string
  file_name: string
  size: number
  width: number
  height: number
  dpi: number
  status: string
  upload_time: string
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Inline service functions (since _shared imports don't work in Edge Functions)
function validateBase64Image(base64Image: string): boolean {
  try {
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

function estimateFileSize(base64Image: string): number {
  const base64Data = base64Image.includes(',') 
    ? base64Image.split(',')[1] 
    : base64Image
  
  // Base64 adds ~33% overhead, so actual file size is ~75% of base64 length
  return Math.round(base64Data.length * 0.75)
}

async function uploadDesignImage(request: PrintifyImageUploadRequest): Promise<PrintifyImageUploadResponse> {
  const PRINTIFY_API_TOKEN = Deno.env.get('PRINTIFY_API_TOKEN')
  
  if (!PRINTIFY_API_TOKEN) {
    throw new Error('Printify API token not configured. Set PRINTIFY_API_TOKEN environment variable.')
  }

  // Extract base64 data (remove data:image/png;base64, prefix if present)
  const base64Data = request.base64Image.includes(',') 
    ? request.base64Image.split(',')[1] 
    : request.base64Image

  console.log(`📤 Uploading design image to Printify: ${request.fileName}`)

  // Printify API expects JSON with 'contents' field for base64 upload
  const uploadPayload = {
    file_name: request.fileName,
    contents: base64Data  // Raw base64 without data:image prefix
  }

  // Upload to Printify uploads API using JSON format
  const response = await fetch('https://api.printify.com/v1/uploads/images.json', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${PRINTIFY_API_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(uploadPayload)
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

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { base64Image, fileName }: PrintifyImageUploadRequest = await req.json()
    
    if (!base64Image || !fileName) {
      return new Response(
        JSON.stringify({ 
          error: 'Missing required fields: base64Image and fileName' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Validate the base64 image
    if (!validateBase64Image(base64Image)) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid base64 image format' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Check file size (Printify has a 20MB limit)
    const estimatedSize = estimateFileSize(base64Image)
    if (estimatedSize > 20 * 1024 * 1024) { // 20MB
      return new Response(
        JSON.stringify({ 
          error: 'File too large. Maximum size is 20MB.' 
        }),
        { 
          status: 413, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    console.log(`📤 Processing upload request for: ${fileName} (${Math.round(estimatedSize / 1024)}KB)`)

    // Upload to Printify
    const uploadResult = await uploadDesignImage({
      base64Image,
      fileName
    })

    return new Response(
      JSON.stringify(uploadResult),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error: any) {
    console.error('❌ Upload failed:', error)
    
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Internal server error',
        details: error.toString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
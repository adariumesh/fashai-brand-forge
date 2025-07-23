import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface StoreImageRequest {
  temporaryUrl: string;
  userId: string;
  prompt: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    if (req.method !== 'POST') {
      throw new Error('Method not allowed')
    }

    const { temporaryUrl, userId, prompt }: StoreImageRequest = await req.json()

    if (!temporaryUrl || !userId || !prompt) {
      throw new Error('Missing required fields: temporaryUrl, userId, prompt')
    }

    console.log('🖼️ Server-side image storage request:', {
      temporaryUrl: temporaryUrl.substring(0, 50) + '...',
      userId,
      prompt: prompt.substring(0, 50) + '...'
    })

    // Initialize Supabase client with service role key for storage access
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Step 1: Download image from OpenAI (server-side, no CORS issues)
    console.log('⬇️ Downloading image from OpenAI...')
    const downloadResponse = await fetch(temporaryUrl, {
      method: 'GET',
      signal: AbortSignal.timeout(30000) // 30 second timeout
    })

    if (!downloadResponse.ok) {
      throw new Error(`Failed to download image: HTTP ${downloadResponse.status}`)
    }

    const contentType = downloadResponse.headers.get('content-type') || 'image/png'
    const imageBlob = await downloadResponse.blob()

    console.log('✅ Image downloaded:', {
      size: imageBlob.size,
      type: contentType
    })

    // Step 2: Generate unique filename
    const safePrompt = prompt
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, '-')
      .substring(0, 30)

    const timestamp = Date.now()
    const randomSuffix = Math.random().toString(36).substring(2, 8)
    const fileName = `${safePrompt}-${timestamp}-${randomSuffix}.png`
    const storagePath = `${userId}/${fileName}`

    // Step 3: Upload to Supabase Storage
    console.log('⬆️ Uploading to Supabase Storage:', storagePath)
    
    const { error: uploadError } = await supabase.storage
      .from('generated-images')
      .upload(storagePath, imageBlob, {
        contentType,
        upsert: true,
        cacheControl: '31536000' // Cache for 1 year
      })

    if (uploadError) {
      console.error('❌ Upload error:', uploadError)
      throw new Error(`Upload failed: ${uploadError.message}`)
    }

    // Step 4: Get permanent public URL
    const { data: urlData } = supabase.storage
      .from('generated-images')
      .getPublicUrl(storagePath)

    if (!urlData?.publicUrl) {
      throw new Error('Failed to generate public URL')
    }

    const permanentUrl = urlData.publicUrl

    console.log('✅ Image stored permanently:', {
      storagePath,
      permanentUrl: permanentUrl.substring(0, 50) + '...',
      fileSize: imageBlob.size
    })

    return new Response(
      JSON.stringify({
        success: true,
        permanentUrl,
        storagePath,
        metadata: {
          originalUrl: temporaryUrl,
          fileSize: imageBlob.size,
          contentType,
          timestamp: new Date().toISOString()
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    console.error('❌ Image storage failed:', error)

    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
        timestamp: new Date().toISOString()
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  }
})
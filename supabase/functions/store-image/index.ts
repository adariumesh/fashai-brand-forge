import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
}

interface StoreImageRequest {
  temporaryUrl?: string;
  base64Data?: string;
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

    const { temporaryUrl, base64Data, userId, prompt }: StoreImageRequest = await req.json()

    if ((!temporaryUrl && !base64Data) || !userId || !prompt) {
      throw new Error('Missing required fields: (temporaryUrl OR base64Data), userId, prompt')
    }

    console.log('🖼️ Server-side image storage request:', {
      temporaryUrl: temporaryUrl ? temporaryUrl.substring(0, 50) + '...' : 'N/A',
      hasBase64Data: !!base64Data,
      userId,
      prompt: prompt.substring(0, 50) + '...'
    })

    // Initialize Supabase client with service role key for storage access
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    
    console.log('🔑 Environment check:', {
      hasSupabaseUrl: !!supabaseUrl,
      hasServiceKey: !!supabaseServiceKey,
      urlPreview: supabaseUrl ? supabaseUrl.substring(0, 30) + '...' : 'Missing',
      keyPreview: supabaseServiceKey ? supabaseServiceKey.substring(0, 7) + '...' : 'Missing'
    })
    
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing required environment variables: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in Edge Function secrets')
    }
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Step 1: Get image data (either from URL or base64)
    let imageBlob: Blob;
    let contentType = 'image/png';
    
    if (base64Data) {
      console.log('📄 Processing base64 image data...')
      
      // Handle base64 with or without data URL prefix
      const base64Clean = base64Data.includes('base64,') 
        ? base64Data.split('base64,')[1] 
        : base64Data;
      
      // Decode base64 to bytes
      const binaryString = atob(base64Clean);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      
      // Detect content type from base64 prefix if available
      if (base64Data.includes('data:image/')) {
        contentType = base64Data.split(';')[0].split(':')[1];
      }
      
      imageBlob = new Blob([bytes], { type: contentType });
      console.log('✅ Base64 processed:', { size: imageBlob.size, type: contentType });
      
    } else if (temporaryUrl) {
      console.log('⬇️ Downloading image from URL...')
      
      let downloadResponse: Response | null = null;
      let lastError: Error | null = null;
      
      // Retry up to 3 times with exponential backoff
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          console.log(`🔄 Download attempt ${attempt}/3...`)
          
          downloadResponse = await fetch(temporaryUrl, {
            method: 'GET',
            headers: {
              'User-Agent': 'Promptheos-ImageStorage/1.0',
              'Accept': 'image/*,*/*',
            },
            signal: AbortSignal.timeout(45000) // 45 second timeout
          })

          if (downloadResponse.ok) {
            console.log('✅ Download successful')
            break
          } else {
            throw new Error(`HTTP ${downloadResponse.status}: ${downloadResponse.statusText}`)
          }
        } catch (error) {
          lastError = error instanceof Error ? error : new Error('Unknown download error')
          console.error(`❌ Download attempt ${attempt} failed:`, lastError.message)
          
          if (attempt < 3) {
            const delayMs = Math.pow(2, attempt) * 1000 // 2s, 4s, 8s
            console.log(`⏳ Waiting ${delayMs}ms before retry...`)
            await new Promise(resolve => setTimeout(resolve, delayMs))
          }
        }
      }

      if (!downloadResponse?.ok) {
        throw new Error(`Failed to download image after 3 attempts: ${lastError?.message}`)
      }

      contentType = downloadResponse.headers.get('content-type') || 'image/png'
      imageBlob = await downloadResponse.blob()
      console.log('✅ Image downloaded:', { size: imageBlob.size, type: contentType });
      
    } else {
      throw new Error('No image data provided (neither temporaryUrl nor base64Data)')
    }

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
    
    // First, check if bucket exists and we have access
    const { data: buckets, error: bucketListError } = await supabase.storage.listBuckets()
    
    if (bucketListError) {
      console.error('❌ Cannot access storage buckets:', bucketListError)
      throw new Error(`Storage access failed: ${bucketListError.message}. Check service role permissions.`)
    }
    
    const bucketExists = buckets?.some(bucket => bucket.name === 'generated-images')
    if (!bucketExists) {
      console.error('❌ Bucket "generated-images" not found. Available buckets:', buckets?.map(b => b.name))
      throw new Error('Storage bucket "generated-images" does not exist. Create it in Supabase Storage.')
    }
    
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
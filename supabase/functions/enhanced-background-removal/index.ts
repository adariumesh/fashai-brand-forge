import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { BackgroundRemovalService } from '../_shared/background-removal.ts'

interface SmartBackgroundRemovalRequest {
  imageUrl: string
  forceRemoval?: boolean // Override smart detection
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { 
        status: 405, 
        headers: corsHeaders 
      })
    }

    const requestBody: SmartBackgroundRemovalRequest = await req.json()
    
    // Validate required fields
    if (!requestBody.imageUrl) {
      return new Response(
        JSON.stringify({ 
          error: 'Missing required field: imageUrl' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('🔍 Smart background removal check for:', requestBody.imageUrl)

    // Smart fallback: Check if background removal is actually needed
    let needsBackgroundRemoval = false
    
    if (requestBody.forceRemoval) {
      console.log('⚡ Force removal requested, skipping detection')
      needsBackgroundRemoval = true
    } else {
      needsBackgroundRemoval = await BackgroundRemovalService.hasBackground(requestBody.imageUrl)
      console.log(`📊 Background detected: ${needsBackgroundRemoval}`)
    }

    // If no background detected, return original image
    if (!needsBackgroundRemoval) {
      console.log('✅ No background removal needed - DALL-E 3 transparency worked correctly')
      return new Response(
        JSON.stringify({
          success: true,
          result: {
            processedImageUrl: requestBody.imageUrl,
            service: 'none-needed',
            processingTime: 0,
            cost: 0,
            message: 'Image already has transparent background'
          },
          backgroundDetected: false,
          costSaved: 0.20
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Check if background removal service is available
    if (!BackgroundRemovalService.isAvailable()) {
      return new Response(
        JSON.stringify({ 
          error: 'Background removal service not configured. Please set REMOVEBG_API_KEY environment variable.' 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Process background removal (rare case)
    console.log('🔧 Processing background removal with Remove.bg...')
    const startTime = Date.now()
    const result = await BackgroundRemovalService.removeBackground({
      imageUrl: requestBody.imageUrl
    })
    const totalTime = Date.now() - startTime

    console.log(`✅ Background removal completed in ${totalTime}ms`)

    return new Response(
      JSON.stringify({
        success: true,
        result: {
          processedImageUrl: result.processedImageUrl,
          service: result.service,
          processingTime: result.processingTime,
          totalTime,
          cost: result.cost,
          message: 'Background successfully removed'
        },
        backgroundDetected: true,
        note: 'This was a rare case where DALL-E 3 did not follow transparency instructions'
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('💥 Smart background removal failed:', error)
    
    let status = 500
    let errorMessage = 'Background removal service error'
    
    if (error.message.includes('API key not configured')) {
      status = 500
      errorMessage = 'Background removal service not configured'
    } else if (error.message.includes('Failed to download image')) {
      status = 400
      errorMessage = 'Invalid image URL or image not accessible'
    }
    
    return new Response(
      JSON.stringify({ 
        success: false,
        error: errorMessage,
        details: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
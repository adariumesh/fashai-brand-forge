import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { BackgroundRemovalService, BackgroundRemovalRequest, BackgroundRemovalResponse } from '../_shared/background-removal.ts'

interface EnhancedBackgroundRemovalRequest {
  imageUrl: string
  optimizeForPrint?: boolean
  enhanceEdges?: boolean
  cropToContent?: boolean
  minDPI?: number
  size?: 'preview' | 'full' | 'auto'
  validateFirst?: boolean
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

    const requestBody: EnhancedBackgroundRemovalRequest = await req.json()
    
    // Validate required fields
    if (!requestBody.imageUrl) {
      return new Response(
        JSON.stringify({ 
          error: 'Missing required field: imageUrl' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Processing enhanced background removal for:', requestBody.imageUrl)

    // Validate image for print quality if requested
    let validationResult = null
    if (requestBody.validateFirst) {
      validationResult = await BackgroundRemovalService.validateForPrint(requestBody.imageUrl)
      
      if (!validationResult.isValid) {
        console.warn('Image validation failed:', validationResult.issues)
        // Continue processing but include validation warnings
      }
    }

    // Check available services
    const availableServices = BackgroundRemovalService.getAvailableServices()
    if (availableServices.length === 0) {
      return new Response(
        JSON.stringify({ 
          error: 'No background removal services configured. Please set up API keys for Remove.bg, ClipDrop, or Adobe Photoshop.' 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Prepare background removal request
    const bgRemovalRequest: BackgroundRemovalRequest = {
      imageUrl: requestBody.imageUrl,
      format: 'png',
      size: requestBody.size || 'auto',
      optimizeForPrint: requestBody.optimizeForPrint ?? true,
      enhanceEdges: requestBody.enhanceEdges ?? true,
      cropToContent: requestBody.cropToContent ?? false,
      minDPI: requestBody.minDPI || 300
    }

    // Estimate cost
    const estimatedCost = BackgroundRemovalService.estimateCost()
    console.log(`Estimated cost: $${estimatedCost}`)

    // Process background removal
    const startTime = Date.now()
    const result = await BackgroundRemovalService.removeBackground(bgRemovalRequest)
    const totalTime = Date.now() - startTime

    console.log(`✅ Background removal completed in ${totalTime}ms using ${result.service}`)

    // Prepare response
    const response = {
      success: true,
      result: {
        processedImageUrl: result.processedImageUrl,
        service: result.service,
        processingTime: result.processingTime,
        totalTime,
        cost: result.cost,
        printQuality: result.printQuality,
        metadata: result.metadata
      },
      validation: validationResult,
      availableServices,
      estimatedCost
    }

    // Log quality metrics
    if (result.printQuality) {
      console.log(`Print quality: DPI=${result.printQuality.dpi}, Ready=${result.printQuality.printReady}`)
    }

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Enhanced background removal failed:', error)
    
    // Determine error type and status
    let status = 500
    let errorMessage = 'Internal server error'
    
    if (error.message.includes('API key not configured')) {
      status = 500
      errorMessage = 'Background removal service not configured'
    } else if (error.message.includes('Failed to download image')) {
      status = 400
      errorMessage = 'Invalid image URL or image not accessible'
    } else if (error.message.includes('All background removal services failed')) {
      status = 503
      errorMessage = 'All background removal services are currently unavailable'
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

// Export for testing
export { BackgroundRemovalService }
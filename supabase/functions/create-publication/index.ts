import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { PrintifyMockupGenerator, PrintifyMockupRequest } from '../_shared/mockup-generator.ts'
import { PlacementEngine } from '../_shared/placement-engine.ts'

interface CreatePublicationRequest {
  asset_url: string
  product_id: string
  placements: string[]
  product_color?: string
  design_color?: string
  style?: 'flat' | '3d' | 'lifestyle'
  design_analysis?: any // From previous step
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    const requestBody: CreatePublicationRequest = await req.json()
    const { 
      asset_url, 
      product_id, 
      placements, 
      product_color = '#ffffff',
      design_color,
      style = '3d',
      design_analysis 
    } = requestBody

    // Validate required fields
    if (!asset_url || !product_id || !placements || placements.length === 0) {
      return new Response(
        JSON.stringify({ 
          error: 'asset_url, product_id, and placements are required',
          received: { 
            has_asset_url: !!asset_url, 
            has_product_id: !!product_id, 
            placements_count: placements?.length || 0 
          }
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    console.log('Publication request:', {
      asset_url,
      product_id,
      placements,
      style
    })

    // Analyze placement selections
    const placementAnalysis = PlacementEngine.analyzePlacements(placements, product_id)
    console.log('Placement analysis:', placementAnalysis)

    // Get suggestions if design analysis is available
    let placementSuggestions: string[] = []
    if (design_analysis) {
      placementSuggestions = PlacementEngine.suggestPlacements(design_analysis)
      console.log('Placement suggestions:', placementSuggestions)
    }

    // Check Printify API availability
    const isPrintifyAvailable = PrintifyMockupGenerator.isAvailable()
    console.log('Printify API available:', isPrintifyAvailable)

    // Create Printify mockup request
    const mockupRequest: PrintifyMockupRequest = {
      assetUrl: asset_url,
      productId: product_id,
      placements: placements,
      productColor: product_color,
      variants: ['S', 'M', 'L', 'XL'] // Standard sizes
    }

    let mockupResponse
    try {
      // Generate mockups with Printify API
      mockupResponse = await PrintifyMockupGenerator.generateMockups(mockupRequest)
      console.log('Mockup generation successful:', mockupResponse.mockups.length, 'mockups created')
    } catch (mockupError) {
      console.error('Mockup generation failed:', mockupError.message)
      
      // Fallback: create basic mockup data
      mockupResponse = {
        mockups: placements.map((placement: string) => {
          const placementInfo = PlacementEngine.PLACEMENT_OPTIONS.find(p => p.id === placement)
          return {
            placement,
            mockupUrl: `https://via.placeholder.com/600x600/f8f9fa/333?text=${encodeURIComponent(
              placementInfo?.displayName || placement
            )}`,
            productView: placement.includes('back') ? 'back' : 'front',
            placement_info: placementInfo,
            processing_info: {
              resized: false,
              positioned: false,
              blended: false,
              service_used: 'emergency-fallback'
            }
          }
        }),
        product_info: PlacementEngine.PRODUCT_TEMPLATES.find(p => p.id === product_id),
        placement_analysis: placementAnalysis,
        total_cost_estimate: placementAnalysis.pricing.total * 15.99,
        processing_time: 0
      }
    }

    // Prepare response
    const response = {
      mockups: mockupResponse.mockups,
      product_info: mockupResponse.product_info,
      placement_analysis: {
        selected_placements: placementAnalysis.placements,
        conflicts: placementAnalysis.conflicts,
        suggestions: placementAnalysis.suggestions,
        placement_suggestions: placementSuggestions,
        pricing: placementAnalysis.pricing,
        print_methods: placementAnalysis.printMethods
      },
      cost_estimate: {
        base_price: 15.99,
        placement_multiplier: placementAnalysis.pricing.total,
        total_estimate: mockupResponse.total_cost_estimate,
        currency: 'USD'
      },
      mockup_services: {
        available: isPrintifyAvailable ? ['printify'] : [],
        used: mockupResponse.mockups[0]?.processing_info?.service_used || 'unknown',
        printify_available: isPrintifyAvailable,
        usage_estimate: PrintifyMockupGenerator.getUsageEstimate()
      },
      processing_info: {
        processing_time_ms: mockupResponse.processing_time,
        mockups_generated: mockupResponse.mockups.length,
        status: 'success'
      },
      status: 'success',
      message: `Generated ${mockupResponse.mockups.length} mockups for ${placements.length} placements`
    }

    console.log('Publication response prepared:', {
      mockups_count: response.mockups.length,
      total_cost: response.cost_estimate.total_estimate,
      conflicts: response.placement_analysis.conflicts.length
    })

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error in create-publication function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error.message,
        timestamp: new Date().toISOString(),
        stack: error.stack
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
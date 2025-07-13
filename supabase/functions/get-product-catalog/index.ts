import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

// Inlined CORS utilities
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Max-Age': '86400',
}

function handleCors(req: Request) {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  return null
}

interface PrintifyProduct {
  id: number
  title: string
  description: string
  tags: string[]
  options: Array<{
    name: string
    type: string
    values: Array<{
      id: number
      title: string
    }>
  }>
  variants: Array<{
    id: number
    title: string
    options: Record<string, unknown>
    placeholders: Array<{
      position: string
      height: number
      width: number
    }>
  }>
  images: Array<{
    src: string
    variant_ids: number[]
    position: string
    is_default: boolean
  }>
  print_areas: Array<{
    variant_ids: number[]
    placeholders: Array<{
      position: string
      height: number
      width: number
    }>
  }>
}

interface ProductCatalogResponse {
  products: Array<{
    id: number
    title: string
    description: string
    base_price: number
    image_url: string
    print_areas: string[]
    variants: Array<{
      id: number
      title: string
      price: number
      options: Record<string, unknown>
    }>
  }>
  cached_at: string
  cache_duration: string
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    const PRINTIFY_API_KEY = Deno.env.get('PRINTIFY_API_KEY')
    const PRINTIFY_SHOP_ID = Deno.env.get('PRINTIFY_SHOP_ID')
    
    if (!PRINTIFY_API_KEY || !PRINTIFY_SHOP_ID) {
      throw new Error('Printify API credentials not configured. Please add PRINTIFY_API_KEY and PRINTIFY_SHOP_ID environment variables.')
    }

    console.log('📦 Fetching products from Printify API...')
    
    // Fetch real products from Printify API
    const printifyResponse = await fetch('https://api.printify.com/v1/catalog/blueprints.json', {
      headers: {
        'Authorization': `Bearer ${PRINTIFY_API_KEY}`,
        'Content-Type': 'application/json'
      }
    })

    if (!printifyResponse.ok) {
      throw new Error(`Printify API failed: ${printifyResponse.status}`)
    }

    const blueprintsData = await printifyResponse.json()
    
    // Filter for t-shirt blueprints only
    const tshirtBlueprints = blueprintsData.data.filter((blueprint: any) => 
      blueprint.title.toLowerCase().includes('shirt') && 
      !blueprint.title.toLowerCase().includes('long') // Exclude long sleeves for simplicity
    ).slice(0, 3) // Limit to 3 t-shirt types

    const products = []
    
    for (const blueprint of tshirtBlueprints) {
      // Get detailed blueprint info
      const detailResponse = await fetch(`https://api.printify.com/v1/catalog/blueprints/${blueprint.id}.json`, {
        headers: {
          'Authorization': `Bearer ${PRINTIFY_API_KEY}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (detailResponse.ok) {
        const detailData = await detailResponse.json()
        
        products.push({
          id: blueprint.id,
          title: blueprint.title,
          description: blueprint.description || "High-quality custom t-shirt",
          base_price: 19.99, // Standard base price
          image_url: detailData.images?.[0]?.src || "https://via.placeholder.com/300x300?text=T-Shirt",
          print_areas: ["front", "back"],
          variants: detailData.variants?.slice(0, 10).map((variant: any, index: number) => ({
            id: variant.id || (blueprint.id * 100 + index),
            title: variant.title || `Variant ${index + 1}`,
            price: 19.99,
            options: variant.options || {}
          })) || []
        })
      }
    }

    if (products.length === 0) {
      // Fallback to basic t-shirt if API fails
      const fallbackProducts = [
        {
          id: 1,
          title: "Classic Unisex T-Shirt",
          description: "100% cotton, comfortable fit, perfect for custom designs",
          base_price: 19.99,
          image_url: "https://images.printify.com/api/catalog/615fdbefd5b2a60012e8dc55.jpg",
          print_areas: ["front", "back"],
          variants: [
            { id: 101, title: "White - S", price: 19.99, options: { color: "White", size: "S" } },
            { id: 102, title: "White - M", price: 19.99, options: { color: "White", size: "M" } },
            { id: 103, title: "White - L", price: 21.99, options: { color: "White", size: "L" } },
            { id: 104, title: "Black - S", price: 19.99, options: { color: "Black", size: "S" } },
            { id: 105, title: "Black - M", price: 19.99, options: { color: "Black", size: "M" } },
            { id: 106, title: "Black - L", price: 21.99, options: { color: "Black", size: "L" } }
          ]
        }
      ]
      console.log('⚠️ Using fallback products (Printify API returned no t-shirts)')
      return new Response(JSON.stringify({
        success: true,
        products: fallbackProducts,
        cached_at: new Date().toISOString(),
        cache_duration: '15 minutes',
        source: 'fallback'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Return real Printify products
    console.log(`✅ Fetched ${products.length} t-shirt products from Printify`)
    
    const response: ProductCatalogResponse = {
      success: true,
      products: products,
      cached_at: new Date().toISOString(),
      cache_duration: '15 minutes',
      source: 'printify-api'
    }

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=900' // Cache for 15 minutes
        }
      }
    )

  } catch (error) {
    console.error('💥 Error in printify-products function:', error)
    
    // Fail fast instead of fake success - return proper error response
    let errorMessage = 'Product catalog service is temporarily unavailable'
    let statusCode = 500
    
    if (error.message?.includes('PRINTIFY_API_TOKEN')) {
      errorMessage = 'Print service not configured. Please contact support.'
      statusCode = 503
    } else if (error.message?.includes('network') || error.message?.includes('fetch')) {
      errorMessage = 'Unable to connect to print service. Please try again later.'
      statusCode = 503
    } else if (error.message?.includes('rate limit')) {
      errorMessage = 'Print service is busy. Please try again in a few minutes.'
      statusCode = 429
    }
    
    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
        details: error.message,
        timestamp: new Date().toISOString(),
        products: [], // Empty array instead of fake products
        fallback_used: false // Explicitly state no fallback was used
      }),
      { 
        status: statusCode, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
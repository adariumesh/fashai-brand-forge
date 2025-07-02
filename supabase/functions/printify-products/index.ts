import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders, handleCors } from '../_shared/cors.ts'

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
    const PRINTIFY_API_TOKEN = Deno.env.get('PRINTIFY_API_TOKEN')
    const PRINTIFY_SHOP_ID = Deno.env.get('PRINTIFY_SHOP_ID')
    
    if (!PRINTIFY_API_TOKEN) {
      return new Response(
        JSON.stringify({ 
          error: 'Printify API configuration missing',
          message: 'PRINTIFY_API_TOKEN environment variable not set'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('🛍️ FETCHING PRINTIFY PRODUCT CATALOG')
    console.log('Shop ID:', PRINTIFY_SHOP_ID || 'default')

    // Fetch products from Printify API
    const printifyResponse = await fetch('https://api.printify.com/v1/catalog/products.json', {
      headers: {
        'Authorization': `Bearer ${PRINTIFY_API_TOKEN}`,
        'Content-Type': 'application/json'
      }
    })

    if (!printifyResponse.ok) {
      console.error('❌ Printify API error:', printifyResponse.status, await printifyResponse.text())
      return new Response(
        JSON.stringify({ 
          error: 'Printify API error',
          message: `Failed to fetch products: ${printifyResponse.status}`,
          status: printifyResponse.status
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const printifyData = await printifyResponse.json()
    console.log('✅ Retrieved products from Printify:', printifyData.data?.length || 0)

    // Transform Printify data to our format
    const transformedProducts = printifyData.data?.map((product: PrintifyProduct) => {
      // Get base price from first variant
      const basePrice = 15.99 // Default fallback - in real implementation, calculate from variants
      
      // Get primary image
      const primaryImage = product.images?.find(img => img.is_default) || product.images?.[0]
      
      // Get print areas
      const printAreas = product.print_areas?.map(area => 
        area.placeholders.map(placeholder => placeholder.position)
      ).flat() || ['front', 'back']

      // Transform variants
      const variants = product.variants?.slice(0, 10).map(variant => ({
        id: variant.id,
        title: variant.title,
        price: basePrice, // In real implementation, get actual pricing
        options: variant.options
      })) || []

      return {
        id: product.id,
        title: product.title,
        description: product.description,
        base_price: basePrice,
        image_url: primaryImage?.src || 'https://via.placeholder.com/300x300?text=Product',
        print_areas: printAreas,
        variants
      }
    }) || []

    // Filter for apparel products (t-shirts, hoodies, etc.)
    const apparelProducts = transformedProducts.filter((product: any) => 
      product.title.toLowerCase().includes('shirt') ||
      product.title.toLowerCase().includes('hoodie') ||
      product.title.toLowerCase().includes('tank') ||
      product.title.toLowerCase().includes('apparel')
    )

    const response: ProductCatalogResponse = {
      products: apparelProducts.slice(0, 20), // Limit to 20 products for performance
      cached_at: new Date().toISOString(),
      cache_duration: '1 hour'
    }

    console.log('📦 Sending product catalog:', {
      total_products: response.products.length,
      sample_product: response.products[0]?.title
    })

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=3600' // Cache for 1 hour
        }
      }
    )

  } catch (error) {
    console.error('💥 Error in printify-products function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        message: 'Failed to fetch product catalog',
        details: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
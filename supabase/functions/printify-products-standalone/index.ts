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
    const PRINTIFY_API_TOKEN = Deno.env.get('PRINTIFY_API_TOKEN')
    
    if (!PRINTIFY_API_TOKEN) {
      console.log('⚠️ PRINTIFY_API_TOKEN not configured, using fallback products')
      
      // Return fallback product catalog for testing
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
        },
        {
          id: 2,
          title: "Premium Hoodie",
          description: "Soft fleece, kangaroo pocket, ideal for cool weather",
          base_price: 39.99,
          image_url: "https://images.printify.com/api/catalog/615fdbefd5b2a60012e8dc56.jpg",
          print_areas: ["front", "back"],
          variants: [
            { id: 201, title: "Gray - M", price: 39.99, options: { color: "Gray", size: "M" } },
            { id: 202, title: "Gray - L", price: 42.99, options: { color: "Gray", size: "L" } },
            { id: 203, title: "Navy - M", price: 39.99, options: { color: "Navy", size: "M" } },
            { id: 204, title: "Navy - L", price: 42.99, options: { color: "Navy", size: "L" } }
          ]
        },
        {
          id: 3,
          title: "Tank Top",
          description: "Lightweight, breathable, perfect for summer",
          base_price: 16.99,
          image_url: "https://images.printify.com/api/catalog/615fdbefd5b2a60012e8dc57.jpg",
          print_areas: ["front"],
          variants: [
            { id: 301, title: "White - S", price: 16.99, options: { color: "White", size: "S" } },
            { id: 302, title: "White - M", price: 16.99, options: { color: "White", size: "M" } },
            { id: 303, title: "Black - S", price: 16.99, options: { color: "Black", size: "S" } },
            { id: 304, title: "Black - M", price: 16.99, options: { color: "Black", size: "M" } }
          ]
        }
      ]

      const response: ProductCatalogResponse = {
        products: fallbackProducts,
        cached_at: new Date().toISOString(),
        cache_duration: 'fallback'
      }

      return new Response(
        JSON.stringify(response),
        { 
          status: 200, 
          headers: { 
            ...corsHeaders, 
            'Content-Type': 'application/json',
            'Cache-Control': 'public, max-age=300' // Cache for 5 minutes
          }
        }
      )
    }

    console.log('🛍️ FETCHING PRINTIFY PRODUCT CATALOG')

    // Fetch products from Printify API
    const printifyResponse = await fetch('https://api.printify.com/v1/catalog/products.json', {
      headers: {
        'Authorization': `Bearer ${PRINTIFY_API_TOKEN}`,
        'Content-Type': 'application/json'
      }
    })

    if (!printifyResponse.ok) {
      console.error('❌ Printify API error:', printifyResponse.status, await printifyResponse.text())
      
      // Return fallback on API error
      const fallbackResponse: ProductCatalogResponse = {
        products: [
          {
            id: 999,
            title: "API Error - Fallback Product",
            description: "Printify API unavailable, using fallback",
            base_price: 19.99,
            image_url: "https://via.placeholder.com/300x300?text=Product",
            print_areas: ["front"],
            variants: [
              { id: 9999, title: "Default - M", price: 19.99, options: { color: "Default", size: "M" } }
            ]
          }
        ],
        cached_at: new Date().toISOString(),
        cache_duration: 'error_fallback'
      }

      return new Response(
        JSON.stringify(fallbackResponse),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const printifyData = await printifyResponse.json()
    console.log('✅ Retrieved products from Printify:', printifyData.data?.length || 0)

    // Transform Printify data to our format
    const transformedProducts = printifyData.data?.map((product: PrintifyProduct) => {
      // Get base price from first variant (fallback to reasonable default)
      const basePrice = 19.99 // In real implementation, get from Printify pricing API
      
      // Get primary image
      const primaryImage = product.images?.find(img => img.is_default) || product.images?.[0]
      
      // Get print areas from product structure
      const printAreas = ['front', 'back'] // Simplified - in real implementation, parse from product.print_areas

      // Transform variants (limit to 10 for performance)
      const variants = product.variants?.slice(0, 10).map(variant => ({
        id: variant.id,
        title: variant.title,
        price: basePrice,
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

    // Filter for apparel products
    const apparelProducts = transformedProducts.filter((product: any) => 
      product.title.toLowerCase().includes('shirt') ||
      product.title.toLowerCase().includes('hoodie') ||
      product.title.toLowerCase().includes('tank') ||
      product.title.toLowerCase().includes('tee')
    )

    const response: ProductCatalogResponse = {
      products: apparelProducts.slice(0, 20), // Limit to 20 products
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
          'Cache-Control': 'public, max-age=3600'
        }
      }
    )

  } catch (error) {
    console.error('💥 Error in printify-products function:', error)
    
    // Return fallback on any error
    const errorFallback: ProductCatalogResponse = {
      products: [
        {
          id: 500,
          title: "Error Fallback - Classic T-Shirt",
          description: "System error occurred, using fallback product",
          base_price: 19.99,
          image_url: "https://via.placeholder.com/300x300?text=Fallback+Product",
          print_areas: ["front"],
          variants: [
            { id: 5000, title: "Fallback - M", price: 19.99, options: { color: "Default", size: "M" } }
          ]
        }
      ],
      cached_at: new Date().toISOString(),
      cache_duration: 'error_fallback'
    }
    
    return new Response(
      JSON.stringify(errorFallback),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
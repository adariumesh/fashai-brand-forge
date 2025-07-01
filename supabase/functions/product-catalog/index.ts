import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { ProductCatalog } from '../_shared/product-catalog.ts'

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    const url = new URL(req.url)
    const endpoint = url.pathname.split('/').pop()

    switch (endpoint) {
      case 'catalog':
        return handleGetCatalog(req)
      
      case 'pricing':
        return handleGetPricing(req)
      
      case 'recommendations':
        return handleGetRecommendations(req)
      
      case 'search':
        return handleSearchProducts(req)
      
      case 'featured':
        return handleGetFeatured(req)
      
      default:
        return handleGetCatalog(req)
    }

  } catch (error) {
    console.error('Error in product-catalog function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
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

/**
 * Get complete product catalog
 */
async function handleGetCatalog(req: Request) {
  const catalog = ProductCatalog.getProductCatalog()
  const tiers = ProductCatalog.getPricingTiers()

  const response = {
    products: catalog,
    pricing_tiers: tiers,
    categories: [...new Set(catalog.map(p => p.category))],
    total_products: catalog.length,
    price_range: {
      min: Math.min(...catalog.flatMap(p => p.variants.map(v => v.price))),
      max: Math.max(...catalog.flatMap(p => p.variants.map(v => v.price)))
    },
    available_sizes: [...new Set(catalog.flatMap(p => p.variants.map(v => v.size)))],
    available_colors: [...new Set(catalog.flatMap(p => p.variants.map(v => v.color)))],
    status: 'success'
  }

  return new Response(
    JSON.stringify(response),
    { 
      status: 200, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    }
  )
}

/**
 * Calculate pricing for specific product and quantity
 */
async function handleGetPricing(req: Request) {
  const url = new URL(req.url)
  const productId = url.searchParams.get('productId')
  const variantId = url.searchParams.get('variantId')
  const quantity = parseInt(url.searchParams.get('quantity') || '1')

  if (!productId || !variantId) {
    return new Response(
      JSON.stringify({ 
        error: 'productId and variantId are required parameters' 
      }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  try {
    const pricing = ProductCatalog.calculatePricing(productId, variantId, quantity)
    const tiers = ProductCatalog.getPricingTiers()
    
    const applicableTier = tiers.find(t => 
      quantity >= t.minQuantity && (!t.maxQuantity || quantity <= t.maxQuantity)
    )

    const response = {
      pricing,
      applicable_tier: applicableTier,
      next_tier: tiers.find(t => t.minQuantity > quantity),
      breakdown: {
        item_price: pricing.basePrice,
        quantity,
        subtotal_before_discount: pricing.basePrice * quantity,
        discount_applied: pricing.discountPercent,
        discount_amount: pricing.discountAmount,
        subtotal_after_discount: pricing.subtotal,
        shipping: pricing.estimatedShipping,
        total: pricing.total
      },
      savings_info: {
        current_savings: pricing.savings,
        potential_savings: tiers.filter(t => t.minQuantity > quantity)
          .map(t => ({
            tier: t.name,
            min_quantity: t.minQuantity,
            discount_percent: t.discountPercent,
            potential_savings: (pricing.basePrice * quantity) * (t.discountPercent / 100)
          }))
      },
      status: 'success'
    }

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: error.message 
      }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
}

/**
 * Get product recommendations based on design analysis
 */
async function handleGetRecommendations(req: Request) {
  let designAnalysis = {}

  if (req.method === 'POST') {
    designAnalysis = await req.json()
  } else {
    // Support GET requests with query parameters
    const url = new URL(req.url)
    designAnalysis = {
      style: url.searchParams.get('style'),
      category: url.searchParams.get('category'),
      mood: url.searchParams.get('mood'),
      colors: url.searchParams.get('colors')?.split(',')
    }
  }

  const recommendations = ProductCatalog.getProductRecommendations(designAnalysis)

  const response = {
    recommendations,
    design_analysis: designAnalysis,
    recommendation_count: recommendations.length,
    reasoning: {
      style_match: designAnalysis.style ? `Products selected based on ${designAnalysis.style} style` : null,
      category_match: designAnalysis.category ? `Products selected for ${designAnalysis.category} category` : null,
      mood_match: designAnalysis.mood ? `Products selected for ${designAnalysis.mood} mood` : null
    },
    status: 'success'
  }

  return new Response(
    JSON.stringify(response),
    { 
      status: 200, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    }
  )
}

/**
 * Search products by criteria
 */
async function handleSearchProducts(req: Request) {
  const url = new URL(req.url)
  
  const criteria = {
    category: url.searchParams.get('category') || undefined,
    priceRange: url.searchParams.get('minPrice') && url.searchParams.get('maxPrice') ? {
      min: parseFloat(url.searchParams.get('minPrice')!),
      max: parseFloat(url.searchParams.get('maxPrice')!)
    } : undefined,
    features: url.searchParams.get('features')?.split(',') || undefined,
    material: url.searchParams.get('material') || undefined
  }

  const results = ProductCatalog.searchProducts(criteria)

  const response = {
    results,
    search_criteria: criteria,
    result_count: results.length,
    filters_applied: Object.keys(criteria).filter(key => criteria[key as keyof typeof criteria] !== undefined),
    status: 'success'
  }

  return new Response(
    JSON.stringify(response),
    { 
      status: 200, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    }
  )
}

/**
 * Get featured products
 */
async function handleGetFeatured(req: Request) {
  const featured = ProductCatalog.getFeaturedProducts()

  const response = {
    featured_products: featured,
    featured_count: featured.length,
    selection_criteria: 'Most popular products for showcasing custom designs',
    status: 'success'
  }

  return new Response(
    JSON.stringify(response),
    { 
      status: 200, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    }
  )
}
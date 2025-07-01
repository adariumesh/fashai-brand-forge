import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { createSupabaseClient } from '../_shared/supabase.ts'

interface PublishDesignRequest {
  designId: string
  title: string
  description?: string
  tags?: string[]
  category?: string
  basePrice?: number
  creatorRoyaltyPercent?: number
  availableProducts?: string[]
  featuredProductId?: string
}

interface AddToCartRequest {
  publishedDesignId: string
  productId: string
  variantId: string
  quantity?: number
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    const url = new URL(req.url)
    const pathSegments = url.pathname.split('/').filter(Boolean)
    const endpoint = pathSegments[pathSegments.length - 1]

    // Route to appropriate handler
    switch (endpoint) {
      case 'browse':
        return handleBrowseDesigns(req)
      
      case 'publish':
        return handlePublishDesign(req)
      
      case 'cart':
        if (req.method === 'GET') return handleGetCart(req)
        if (req.method === 'POST') return handleAddToCart(req)
        if (req.method === 'DELETE') return handleRemoveFromCart(req)
        break
        
      case 'like':
        return handleLikeDesign(req)
        
      case 'review':
        if (req.method === 'GET') return handleGetReviews(req)
        if (req.method === 'POST') return handleAddReview(req)
        break
        
      case 'featured':
        return handleGetFeaturedDesigns(req)
        
      case 'trending':
        return handleGetTrendingDesigns(req)
        
      case 'search':
        return handleSearchDesigns(req)
        
      case 'creator':
        return handleGetCreatorStats(req)
        
      default:
        return new Response(
          JSON.stringify({ error: 'Endpoint not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
    }

  } catch (error) {
    console.error('Error in storefront-api function:', error)
    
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
 * Browse published designs with filtering and pagination
 */
async function handleBrowseDesigns(req: Request) {
  const supabase = createSupabaseClient(req)
  const url = new URL(req.url)
  
  // Parse query parameters
  const category = url.searchParams.get('category')
  const tags = url.searchParams.get('tags')?.split(',')
  const minPrice = url.searchParams.get('minPrice')
  const maxPrice = url.searchParams.get('maxPrice')
  const sortBy = url.searchParams.get('sortBy') || 'created_at'
  const sortOrder = url.searchParams.get('sortOrder') || 'desc'
  const page = parseInt(url.searchParams.get('page') || '1')
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '20'), 50)
  const offset = (page - 1) * limit

  let query = supabase
    .from('published_designs')
    .select(`
      *,
      designs!inner(id, prompt, asset_url, design_metadata),
      creator:auth.users!creator_id(id, email),
      review_summary:design_reviews(rating),
      total_reviews:design_reviews(count)
    `)
    .eq('status', 'approved')

  // Apply filters
  if (category) {
    query = query.eq('category', category)
  }

  if (tags && tags.length > 0) {
    query = query.overlaps('tags', tags)
  }

  if (minPrice) {
    query = query.gte('base_price', parseFloat(minPrice))
  }

  if (maxPrice) {
    query = query.lte('base_price', parseFloat(maxPrice))
  }

  // Apply sorting
  const validSortFields = ['created_at', 'base_price', 'view_count', 'like_count', 'purchase_count']
  if (validSortFields.includes(sortBy)) {
    query = query.order(sortBy, { ascending: sortOrder === 'asc' })
  }

  // Apply pagination
  query = query.range(offset, offset + limit - 1)

  const { data: designs, error, count } = await query

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  // Process results to include calculated fields
  const processedDesigns = designs?.map(design => ({
    id: design.id,
    title: design.title,
    description: design.description,
    tags: design.tags,
    category: design.category,
    base_price: design.base_price,
    view_count: design.view_count,
    like_count: design.like_count,
    purchase_count: design.purchase_count,
    slug: design.slug,
    featured: design.featured,
    trending: design.trending,
    created_at: design.created_at,
    design: {
      id: design.designs.id,
      prompt: design.designs.prompt,
      asset_url: design.designs.asset_url,
      design_metadata: design.designs.design_metadata
    },
    creator: {
      id: design.creator?.id,
      email: design.creator?.email?.split('@')[0] // Hide email domain
    },
    mockup_urls: design.mockup_urls,
    available_products: design.available_products,
    rating: {
      average: design.review_summary?.length > 0 
        ? design.review_summary.reduce((sum: number, r: any) => sum + r.rating, 0) / design.review_summary.length 
        : 0,
      count: design.total_reviews?.[0]?.count || 0
    }
  }))

  const response = {
    designs: processedDesigns,
    pagination: {
      page,
      limit,
      total: count || 0,
      pages: Math.ceil((count || 0) / limit),
      has_next: page * limit < (count || 0),
      has_prev: page > 1
    },
    filters: {
      category,
      tags,
      price_range: { min: minPrice, max: maxPrice },
      sort: { by: sortBy, order: sortOrder }
    },
    status: 'success'
  }

  return new Response(
    JSON.stringify(response),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

/**
 * Publish a design to the marketplace
 */
async function handlePublishDesign(req: Request) {
  const supabase = createSupabaseClient(req)
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  
  if (authError || !user) {
    return new Response(
      JSON.stringify({ error: 'Authentication required' }),
      { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  const requestBody: PublishDesignRequest = await req.json()
  const {
    designId,
    title,
    description,
    tags = [],
    category = 'apparel',
    basePrice = 19.99,
    creatorRoyaltyPercent = 25.0,
    availableProducts = ['basic-tshirt'],
    featuredProductId = 'basic-tshirt'
  } = requestBody

  // Verify user owns the design
  const { data: design, error: designError } = await supabase
    .from('designs')
    .select('*')
    .eq('id', designId)
    .eq('user_id', user.id)
    .single()

  if (designError || !design) {
    return new Response(
      JSON.stringify({ error: 'Design not found or access denied' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  // Check if design is already published
  const { data: existingPublication } = await supabase
    .from('published_designs')
    .select('id')
    .eq('design_id', designId)
    .single()

  if (existingPublication) {
    return new Response(
      JSON.stringify({ error: 'Design is already published' }),
      { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  // Create published design
  const { data: publishedDesign, error: publishError } = await supabase
    .from('published_designs')
    .insert({
      design_id: designId,
      creator_id: user.id,
      title,
      description,
      tags,
      category,
      base_price: basePrice,
      creator_royalty_percent: creatorRoyaltyPercent,
      platform_fee_percent: 20.0, // Fixed platform fee
      available_products: availableProducts,
      featured_product_id: featuredProductId,
      status: 'pending' // Requires approval
    })
    .select()
    .single()

  if (publishError) {
    return new Response(
      JSON.stringify({ error: publishError.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  const response = {
    published_design: publishedDesign,
    message: 'Design submitted for review. It will be available in the marketplace once approved.',
    next_steps: [
      'Your design is now under review',
      'You will be notified when it is approved',
      'Approved designs appear in the public marketplace',
      'You earn royalties on each sale'
    ],
    status: 'success'
  }

  return new Response(
    JSON.stringify(response),
    { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

/**
 * Add item to shopping cart
 */
async function handleAddToCart(req: Request) {
  const supabase = createSupabaseClient(req)
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  
  if (authError || !user) {
    return new Response(
      JSON.stringify({ error: 'Authentication required' }),
      { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  const requestBody: AddToCartRequest = await req.json()
  const { publishedDesignId, productId, variantId, quantity = 1 } = requestBody

  // Get published design and pricing
  const { data: publishedDesign, error: designError } = await supabase
    .from('published_designs')
    .select('*')
    .eq('id', publishedDesignId)
    .eq('status', 'approved')
    .single()

  if (designError || !publishedDesign) {
    return new Response(
      JSON.stringify({ error: 'Design not found or not available' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  const unitPrice = publishedDesign.base_price
  const totalPrice = unitPrice * quantity

  // Add or update cart item
  const { data: cartItem, error: cartError } = await supabase
    .from('cart_items')
    .upsert({
      user_id: user.id,
      published_design_id: publishedDesignId,
      product_id: productId,
      variant_id: variantId,
      quantity,
      unit_price: unitPrice,
      total_price: totalPrice
    })
    .select()
    .single()

  if (cartError) {
    return new Response(
      JSON.stringify({ error: cartError.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  return new Response(
    JSON.stringify({
      cart_item: cartItem,
      message: 'Item added to cart successfully',
      status: 'success'
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

/**
 * Get user's shopping cart
 */
async function handleGetCart(req: Request) {
  const supabase = createSupabaseClient(req)
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  
  if (authError || !user) {
    return new Response(
      JSON.stringify({ error: 'Authentication required' }),
      { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  const { data: cartItems, error } = await supabase
    .from('cart_items')
    .select(`
      *,
      published_design:published_designs(
        id, title, description, base_price, slug,
        design:designs(asset_url, prompt)
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  const totalItems = cartItems?.reduce((sum, item) => sum + item.quantity, 0) || 0
  const totalAmount = cartItems?.reduce((sum, item) => sum + item.total_price, 0) || 0

  return new Response(
    JSON.stringify({
      cart_items: cartItems,
      summary: {
        total_items: totalItems,
        total_amount: totalAmount,
        currency: 'USD'
      },
      status: 'success'
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

/**
 * Get featured designs for homepage
 */
async function handleGetFeaturedDesigns(req: Request) {
  const supabase = createSupabaseClient(req)
  
  const { data: designs, error } = await supabase
    .from('published_designs')
    .select(`
      *,
      designs!inner(asset_url, prompt),
      creator:auth.users!creator_id(email)
    `)
    .eq('status', 'approved')
    .eq('featured', true)
    .order('view_count', { ascending: false })
    .limit(8)

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  return new Response(
    JSON.stringify({
      featured_designs: designs,
      count: designs?.length || 0,
      status: 'success'
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

/**
 * Search designs by keyword
 */
async function handleSearchDesigns(req: Request) {
  const url = new URL(req.url)
  const query = url.searchParams.get('q')
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '20'), 50)
  
  if (!query) {
    return new Response(
      JSON.stringify({ error: 'Search query is required' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  const supabase = createSupabaseClient(req)
  
  const { data: designs, error } = await supabase
    .from('published_designs')
    .select(`
      *,
      designs!inner(asset_url, prompt)
    `)
    .eq('status', 'approved')
    .or(`title.ilike.%${query}%,description.ilike.%${query}%,tags.cs.{${query}}`)
    .order('view_count', { ascending: false })
    .limit(limit)

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  return new Response(
    JSON.stringify({
      search_results: designs,
      query,
      count: designs?.length || 0,
      status: 'success'
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

/**
 * Placeholder implementations for other endpoints
 */
async function handleRemoveFromCart(req: Request) {
  return new Response(
    JSON.stringify({ message: 'Remove from cart - Implementation pending' }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function handleLikeDesign(req: Request) {
  return new Response(
    JSON.stringify({ message: 'Like design - Implementation pending' }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function handleGetReviews(req: Request) {
  return new Response(
    JSON.stringify({ message: 'Get reviews - Implementation pending' }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function handleAddReview(req: Request) {
  return new Response(
    JSON.stringify({ message: 'Add review - Implementation pending' }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function handleGetTrendingDesigns(req: Request) {
  return new Response(
    JSON.stringify({ message: 'Get trending - Implementation pending' }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function handleGetCreatorStats(req: Request) {
  return new Response(
    JSON.stringify({ message: 'Creator stats - Implementation pending' }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}
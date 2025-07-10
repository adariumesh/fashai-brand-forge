import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

// CORS headers for frontend requests
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

interface SearchFilters {
  query?: string
  category?: string
  tags?: string[]
  priceRange?: { min?: number; max?: number }
  colors?: string[]
  styles?: string[]
  rating?: { min?: number }
  sortBy?: 'relevance' | 'price_asc' | 'price_desc' | 'popular' | 'newest' | 'trending'
  page?: number
  limit?: number
}

interface UserPreferences {
  favoriteCategories?: string[]
  favoriteStyles?: string[]
  priceRange?: { min?: number; max?: number }
  viewHistory?: string[]
  purchaseHistory?: string[]
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { action, filters, userId } = await req.json()

    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )

    switch (action) {
      case 'advanced-search':
        return await handleAdvancedSearch(supabaseClient, filters)
      
      case 'recommendations':
        return await handleRecommendations(supabaseClient, userId, filters)
      
      case 'trending':
        return await handleTrending(supabaseClient, filters)
      
      case 'similar-designs':
        return await handleSimilarDesigns(supabaseClient, filters)
      
      case 'autocomplete':
        return await handleAutocomplete(supabaseClient, filters)
      
      case 'faceted-search':
        return await handleFacetedSearch(supabaseClient, filters)
      
      default:
        throw new Error(`Unknown action: ${action}`)
    }

  } catch (error) {
    console.error('Advanced marketplace search error:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'An unexpected error occurred'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

async function handleAdvancedSearch(supabase: SupabaseClient, filters: SearchFilters) {
  const { query, category, tags, priceRange, colors, styles, rating, sortBy, page = 1, limit = 12 } = filters
  
  let queryBuilder = supabase
    .from('published_designs')
    .select(`
      *,
      designs!inner(
        id,
        prompt,
        asset_url,
        design_metadata
      ),
      profiles!creator_id(
        id,
        email,
        username,
        avatar_url
      ),
      design_reviews(rating),
      design_likes(id)
    `)
    .eq('status', 'approved')

  // Text search with ranking
  if (query) {
    queryBuilder = queryBuilder.or(`
      title.ilike.%${query}%,
      description.ilike.%${query}%,
      tags.cs.{${query}},
      designs.prompt.ilike.%${query}%
    `)
  }

  // Category filter
  if (category && category !== 'all') {
    queryBuilder = queryBuilder.eq('category', category)
  }

  // Tags filter
  if (tags && tags.length > 0) {
    queryBuilder = queryBuilder.overlaps('tags', tags)
  }

  // Price range filter
  if (priceRange?.min !== undefined) {
    queryBuilder = queryBuilder.gte('base_price', priceRange.min)
  }
  if (priceRange?.max !== undefined) {
    queryBuilder = queryBuilder.lte('base_price', priceRange.max)
  }

  // Color filter (based on design metadata)
  if (colors && colors.length > 0) {
    queryBuilder = queryBuilder.or(
      colors.map(color => `designs.design_metadata->>'dominant_color'.ilike.%${color}%`).join(',')
    )
  }

  // Style filter
  if (styles && styles.length > 0) {
    queryBuilder = queryBuilder.overlaps('tags', styles)
  }

  // Rating filter
  if (rating?.min !== undefined) {
    // This would require a computed column or aggregation
    // For now, we'll handle this in post-processing
  }

  // Sorting
  switch (sortBy) {
    case 'price_asc':
      queryBuilder = queryBuilder.order('base_price', { ascending: true })
      break
    case 'price_desc':
      queryBuilder = queryBuilder.order('base_price', { ascending: false })
      break
    case 'popular':
      queryBuilder = queryBuilder.order('purchase_count', { ascending: false })
      break
    case 'newest':
      queryBuilder = queryBuilder.order('created_at', { ascending: false })
      break
    case 'trending':
      queryBuilder = queryBuilder.eq('trending', true).order('view_count', { ascending: false })
      break
    default: // relevance
      if (query) {
        // For relevance, we'll sort by a combination of factors
        queryBuilder = queryBuilder.order('featured', { ascending: false })
          .order('purchase_count', { ascending: false })
          .order('view_count', { ascending: false })
      } else {
        queryBuilder = queryBuilder.order('created_at', { ascending: false })
      }
  }

  // Pagination
  const offset = (page - 1) * limit
  queryBuilder = queryBuilder.range(offset, offset + limit - 1)

  const { data: designs, error } = await queryBuilder

  if (error) throw error

  // Post-process results
  const processedDesigns = designs?.map(design => ({
    ...design,
    rating: {
      average: design.design_reviews?.length > 0 
        ? design.design_reviews.reduce((sum: number, review: any) => sum + review.rating, 0) / design.design_reviews.length
        : 0,
      count: design.design_reviews?.length || 0
    },
    like_count: design.design_likes?.length || 0,
    relevance_score: calculateRelevanceScore(design, query)
  })) || []

  // Filter by rating if specified
  const filteredDesigns = rating?.min 
    ? processedDesigns.filter(design => design.rating.average >= rating.min!)
    : processedDesigns

  // Get total count for pagination
  const { count: totalCount } = await supabase
    .from('published_designs')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'approved')

  return new Response(
    JSON.stringify({
      success: true,
      designs: filteredDesigns,
      pagination: {
        page,
        limit,
        total: totalCount || 0,
        pages: Math.ceil((totalCount || 0) / limit)
      },
      facets: await getFacets(supabase, filters)
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function handleRecommendations(supabase: SupabaseClient, userId: string, filters: Record<string, unknown>) {
  if (!userId) {
    return new Response(
      JSON.stringify({
        success: false,
        error: 'User ID required for recommendations'
      }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  // Get user preferences and history
  const { data: userPrefs } = await supabase
    .from('user_ai_preferences')
    .select('*')
    .eq('user_id', userId)
    .single()

  const { data: viewHistory } = await supabase
    .from('design_views')
    .select('design_id, published_designs(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20)

  const { data: purchaseHistory } = await supabase
    .from('orders')
    .select('order_details')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(10)

  // Build recommendation query based on user preferences
  let queryBuilder = supabase
    .from('published_designs')
    .select(`
      *,
      designs!inner(
        id,
        prompt,
        asset_url,
        design_metadata
      ),
      profiles!creator_id(
        id,
        email,
        username,
        avatar_url
      ),
      design_reviews(rating),
      design_likes(id)
    `)
    .eq('status', 'approved')
    .limit(filters.limit || 12)

  // Favorite styles preference
  if (userPrefs?.favorite_styles?.length > 0) {
    queryBuilder = queryBuilder.overlaps('tags', userPrefs.favorite_styles)
  }

  // Similar to viewed designs
  if (viewHistory?.length > 0) {
    const viewedCategories = [...new Set(viewHistory.map(v => v.published_designs?.category).filter(Boolean))]
    if (viewedCategories.length > 0) {
      queryBuilder = queryBuilder.in('category', viewedCategories)
    }
  }

  // Collaborative filtering - users who liked similar designs
  const { data: similarUsers } = await supabase
    .from('design_likes')
    .select('user_id')
    .in('published_design_id', viewHistory?.map(v => v.design_id) || [])
    .neq('user_id', userId)

  if (similarUsers?.length > 0) {
    const similarUserIds = [...new Set(similarUsers.map(u => u.user_id))]
    const { data: similarLikes } = await supabase
      .from('design_likes')
      .select('published_design_id')
      .in('user_id', similarUserIds)
      .limit(20)

    if (similarLikes?.length > 0) {
      const recommendedDesignIds = [...new Set(similarLikes.map(l => l.published_design_id))]
      queryBuilder = queryBuilder.in('id', recommendedDesignIds)
    }
  }

  // Order by popularity and recency
  queryBuilder = queryBuilder
    .order('purchase_count', { ascending: false })
    .order('view_count', { ascending: false })
    .order('created_at', { ascending: false })

  const { data: recommendations, error } = await queryBuilder

  if (error) throw error

  // Post-process and score recommendations
  const processedRecommendations = recommendations?.map(design => ({
    ...design,
    rating: {
      average: design.design_reviews?.length > 0 
        ? design.design_reviews.reduce((sum: number, review: any) => sum + review.rating, 0) / design.design_reviews.length
        : 0,
      count: design.design_reviews?.length || 0
    },
    like_count: design.design_likes?.length || 0,
    recommendation_score: calculateRecommendationScore(design, userPrefs, viewHistory, purchaseHistory)
  })) || []

  // Sort by recommendation score
  processedRecommendations.sort((a, b) => b.recommendation_score - a.recommendation_score)

  return new Response(
    JSON.stringify({
      success: true,
      recommendations: processedRecommendations,
      reason: 'Based on your preferences and browsing history'
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function handleTrending(supabase: SupabaseClient, filters: Record<string, unknown>) {
  const { limit = 12, category, timeframe = '7d' } = filters

  // Calculate trending score based on recent activity
  const timeframeQuery = timeframe === '7d' ? '7 days' : timeframe === '30d' ? '30 days' : '24 hours'
  
  const { data: trending, error } = await supabase
    .from('trending_designs')
    .select(`
      *,
      designs!inner(
        id,
        prompt,
        asset_url,
        design_metadata
      ),
      profiles!creator_id(
        id,
        email,
        username,
        avatar_url
      )
    `)
    .eq('status', 'approved')
    .gte('created_at', `now() - interval '${timeframeQuery}'`)
    .order('trend_score', { ascending: false })
    .limit(limit)

  if (error) throw error

  return new Response(
    JSON.stringify({
      success: true,
      trending: trending || [],
      timeframe
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function handleSimilarDesigns(supabase: SupabaseClient, filters: Record<string, unknown>) {
  const { designId, limit = 6 } = filters

  if (!designId) {
    throw new Error('Design ID required for similar designs')
  }

  // Get the reference design
  const { data: referenceDesign, error: refError } = await supabase
    .from('published_designs')
    .select(`
      *,
      designs!inner(
        id,
        prompt,
        asset_url,
        design_metadata
      )
    `)
    .eq('id', designId)
    .single()

  if (refError) throw refError

  // Find similar designs based on tags, category, and metadata
  const { data: similarDesigns, error } = await supabase
    .from('published_designs')
    .select(`
      *,
      designs!inner(
        id,
        prompt,
        asset_url,
        design_metadata
      ),
      profiles!creator_id(
        id,
        email,
        username,
        avatar_url
      ),
      design_reviews(rating),
      design_likes(id)
    `)
    .eq('status', 'approved')
    .neq('id', designId)
    .or(`
      category.eq.${referenceDesign.category},
      tags.cs.{${referenceDesign.tags?.join(',') || ''}}
    `)
    .limit(limit)

  if (error) throw error

  // Calculate similarity scores
  const processedSimilar = similarDesigns?.map(design => ({
    ...design,
    rating: {
      average: design.design_reviews?.length > 0 
        ? design.design_reviews.reduce((sum: number, review: any) => sum + review.rating, 0) / design.design_reviews.length
        : 0,
      count: design.design_reviews?.length || 0
    },
    like_count: design.design_likes?.length || 0,
    similarity_score: calculateSimilarityScore(design, referenceDesign)
  })) || []

  // Sort by similarity score
  processedSimilar.sort((a, b) => b.similarity_score - a.similarity_score)

  return new Response(
    JSON.stringify({
      success: true,
      similar: processedSimilar,
      reference: referenceDesign
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function handleAutocomplete(supabase: SupabaseClient, filters: Record<string, unknown>) {
  const { query, limit = 10 } = filters

  if (!query || query.length < 2) {
    return new Response(
      JSON.stringify({
        success: true,
        suggestions: []
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  // Get suggestions from titles, tags, and categories
  const { data: suggestions, error } = await supabase.rpc('get_search_suggestions', {
    search_query: query,
    suggestion_limit: limit
  })

  if (error) throw error

  return new Response(
    JSON.stringify({
      success: true,
      suggestions: suggestions || []
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function handleFacetedSearch(supabase: SupabaseClient, filters: Record<string, unknown>) {
  const facets = await getFacets(supabase, filters)

  return new Response(
    JSON.stringify({
      success: true,
      facets
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function getFacets(supabase: SupabaseClient, filters: Record<string, unknown>) {
  // Get available categories
  const { data: categories } = await supabase
    .from('published_designs')
    .select('category')
    .eq('status', 'approved')
    .group('category')

  // Get popular tags
  const { data: tags } = await supabase
    .from('published_designs')
    .select('tags')
    .eq('status', 'approved')
    .limit(100)

  // Get price ranges
  const { data: priceStats } = await supabase
    .from('published_designs')
    .select('base_price')
    .eq('status', 'approved')
    .order('base_price', { ascending: true })

  // Process tags
  const allTags = tags?.flatMap(t => t.tags || []) || []
  const tagCounts = allTags.reduce((acc: any, tag: string) => {
    acc[tag] = (acc[tag] || 0) + 1
    return acc
  }, {})
  
  const popularTags = Object.entries(tagCounts)
    .sort(([,a], [,b]) => (b as number) - (a as number))
    .slice(0, 20)
    .map(([tag, count]) => ({ tag, count }))

  // Calculate price ranges
  const prices = priceStats?.map(p => p.base_price) || []
  const priceRanges = [
    { label: 'Under $20', min: 0, max: 19.99, count: prices.filter(p => p < 20).length },
    { label: '$20 - $30', min: 20, max: 29.99, count: prices.filter(p => p >= 20 && p < 30).length },
    { label: '$30 - $50', min: 30, max: 49.99, count: prices.filter(p => p >= 30 && p < 50).length },
    { label: '$50+', min: 50, max: 999, count: prices.filter(p => p >= 50).length }
  ]

  return {
    categories: categories?.map(c => c.category) || [],
    tags: popularTags,
    priceRanges,
    totalDesigns: prices.length
  }
}

function calculateRelevanceScore(design: Record<string, unknown>, query?: string): number {
  if (!query) return 0

  let score = 0
  const queryLower = query.toLowerCase()

  // Title match (highest weight)
  if (design.title?.toLowerCase().includes(queryLower)) {
    score += 10
  }

  // Description match
  if (design.description?.toLowerCase().includes(queryLower)) {
    score += 5
  }

  // Tags match
  if (design.tags?.some((tag: string) => tag.toLowerCase().includes(queryLower))) {
    score += 7
  }

  // Prompt match
  if (design.designs?.prompt?.toLowerCase().includes(queryLower)) {
    score += 3
  }

  // Popularity boost
  score += Math.log(design.view_count + 1) * 0.1
  score += Math.log(design.purchase_count + 1) * 0.2

  return score
}

function calculateRecommendationScore(design: Record<string, unknown>, userPrefs: Record<string, unknown>, viewHistory: Record<string, unknown>, purchaseHistory: Record<string, unknown>): number {
  let score = 0

  // Base popularity score
  score += Math.log(design.view_count + 1) * 0.1
  score += Math.log(design.purchase_count + 1) * 0.2

  // User preference matching
  if (userPrefs?.favorite_styles?.some((style: string) => design.tags?.includes(style))) {
    score += 5
  }

  // Category preference from history
  const viewedCategories = viewHistory?.map((v: any) => v.published_designs?.category) || []
  if (viewedCategories.includes(design.category)) {
    score += 3
  }

  // Recency bonus
  const daysSinceCreated = (Date.now() - new Date(design.created_at).getTime()) / (1000 * 60 * 60 * 24)
  if (daysSinceCreated < 7) {
    score += 2
  }

  // Rating boost
  const avgRating = design.design_reviews?.length > 0 
    ? design.design_reviews.reduce((sum: number, review: any) => sum + review.rating, 0) / design.design_reviews.length
    : 0
  score += avgRating * 0.5

  return score
}

function calculateSimilarityScore(design: Record<string, unknown>, reference: Record<string, unknown>): number {
  let score = 0

  // Category match
  if (design.category === reference.category) {
    score += 3
  }

  // Tags overlap
  const designTags = design.tags || []
  const referenceTags = reference.tags || []
  const commonTags = designTags.filter((tag: string) => referenceTags.includes(tag))
  score += commonTags.length * 2

  // Price similarity
  const priceDiff = Math.abs(design.base_price - reference.base_price)
  if (priceDiff < 10) {
    score += 1
  }

  // Creator similarity (same creator gets bonus)
  if (design.creator_id === reference.creator_id) {
    score += 1
  }

  return score
}
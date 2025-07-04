import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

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

// Inlined Supabase client utility
function createSupabaseClient() {
  return createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  )
}

interface PrintifyProduct {
  id: number
  title: string
  description: string
  brand: string
  model: string
  images: Array<{
    src: string
    alt: string
  }>
  variants: Array<{
    id: number
    title: string
    price: number
    options: {
      size?: string
      color?: string
      [key: string]: unknown
    }
  }>
  print_areas: string[]
  blueprint_id: number
  tags: string[]
}

interface CachedProduct {
  printify_id: number
  title: string
  description: string
  brand: string
  model: string
  images: any
  variants: any
  print_areas: any
  print_providers: any
  tags: string[]
  base_price: number
  is_available: boolean
  popularity_score: number
  category: string
  blueprint_id: number
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    const supabase = createSupabaseClient()
    const PRINTIFY_API_TOKEN = Deno.env.get('PRINTIFY_API_TOKEN')
    
    console.log('🔄 Starting Printify product cache refresh...')

    // Check if we need to refresh cache (older than 1 hour)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
    
    const { data: existingCache, error: cacheCheckError } = await supabase
      .from('printify_product_cache')
      .select('cached_at')
      .gte('cached_at', oneHourAgo)
      .limit(1)

    if (cacheCheckError) {
      console.error('❌ Cache check error:', cacheCheckError)
    }

    // If we have recent cache and this isn't a forced refresh, return cached data
    if (existingCache && existingCache.length > 0 && req.method === 'GET') {
      console.log('✅ Cache is fresh, returning cached products')
      
      const { data: cachedProducts, error: fetchError } = await supabase
        .from('printify_product_cache')
        .select('*')
        .eq('is_available', true)
        .order('popularity_score', { ascending: false })
        .limit(20)

      if (fetchError) {
        throw new Error(`Failed to fetch cached products: ${fetchError.message}`)
      }

      return new Response(
        JSON.stringify({
          success: true,
          products: cachedProducts,
          cached: true,
          count: cachedProducts?.length || 0
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // If no Printify API token, return existing cache or error
    if (!PRINTIFY_API_TOKEN) {
      console.log('⚠️ No Printify API token, returning existing cache')
      
      const { data: cachedProducts, error: fetchError } = await supabase
        .from('printify_product_cache')
        .select('*')
        .eq('is_available', true)
        .order('popularity_score', { ascending: false })
        .limit(20)

      return new Response(
        JSON.stringify({
          success: true,
          products: cachedProducts || [],
          cached: true,
          message: 'Using existing cache - no API token available',
          count: cachedProducts?.length || 0
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Fetch fresh data from Printify API
    console.log('📡 Fetching fresh data from Printify API...')

    // Get popular blueprint IDs (t-shirts)
    const popularBlueprints = [5, 146, 3, 71, 6] // Gildan 18000, Bella+Canvas 3001, etc.
    
    const productPromises = popularBlueprints.map(async (blueprintId) => {
      try {
        const response = await fetch(
          `https://api.printify.com/v1/catalog/blueprints/${blueprintId}/print_providers.json`,
          {
            headers: {
              'Authorization': `Bearer ${PRINTIFY_API_TOKEN}`,
              'Content-Type': 'application/json'
            }
          }
        )

        if (!response.ok) {
          console.warn(`⚠️ Failed to fetch blueprint ${blueprintId}: ${response.status}`)
          return null
        }

        const data = await response.json()
        
        // Transform to our cache format
        return {
          printify_id: blueprintId,
          title: data.title || `T-Shirt Blueprint ${blueprintId}`,
          description: data.description || 'High-quality custom t-shirt',
          brand: data.brand || 'Generic',
          model: data.model || 'Standard',
          images: data.images || [{ 
            src: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop', 
            alt: 'T-Shirt' 
          }],
          variants: data.variants || [
            { id: 1, title: 'M / Black', price: 19.99, options: { size: 'M', color: 'Black' } }
          ],
          print_areas: data.print_areas || ['front', 'back'],
          print_providers: data.print_providers || [],
          tags: ['t-shirt', 'custom', 'printify'],
          base_price: 19.99,
          is_available: true,
          popularity_score: blueprintId === 5 ? 100 : 50, // Prioritize Gildan 18000
          category: 'T-Shirts',
          blueprint_id: blueprintId
        } as CachedProduct

      } catch (error) {
        console.error(`❌ Error fetching blueprint ${blueprintId}:`, error)
        return null
      }
    })

    const fetchedProducts = (await Promise.all(productPromises)).filter(Boolean) as CachedProduct[]
    
    console.log(`📦 Fetched ${fetchedProducts.length} products from Printify`)

    // If no products fetched, return existing cache
    if (fetchedProducts.length === 0) {
      const { data: cachedProducts } = await supabase
        .from('printify_product_cache')
        .select('*')
        .eq('is_available', true)
        .order('popularity_score', { ascending: false })
        .limit(20)

      return new Response(
        JSON.stringify({
          success: true,
          products: cachedProducts || [],
          cached: true,
          message: 'API fetch failed, using existing cache',
          count: cachedProducts?.length || 0
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Update cache with fresh data
    console.log('💾 Updating product cache...')

    const { error: upsertError } = await supabase
      .from('printify_product_cache')
      .upsert(
        fetchedProducts.map(product => ({
          ...product,
          cached_at: new Date().toISOString()
        })),
        { 
          onConflict: 'printify_id',
          ignoreDuplicates: false 
        }
      )

    if (upsertError) {
      console.error('❌ Cache upsert error:', upsertError)
      throw new Error(`Failed to update cache: ${upsertError.message}`)
    }

    // Return updated cache
    const { data: updatedProducts, error: fetchError } = await supabase
      .from('printify_product_cache')
      .select('*')
      .eq('is_available', true)
      .order('popularity_score', { ascending: false })
      .limit(20)

    if (fetchError) {
      throw new Error(`Failed to fetch updated products: ${fetchError.message}`)
    }

    console.log('✅ Product cache refresh complete')

    return new Response(
      JSON.stringify({
        success: true,
        products: updatedProducts,
        cached: false,
        refreshed: true,
        count: updatedProducts?.length || 0,
        message: 'Cache refreshed successfully'
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('💥 Error in printify-cache function:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false,
        error: 'Cache refresh failed',
        message: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
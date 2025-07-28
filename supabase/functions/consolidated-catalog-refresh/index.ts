// Consolidated Catalog Refresh - Lightweight incremental updates
// This is the second of two consolidated catalog functions (scraper + refresh)
// Designed for regular updates without the overhead of comprehensive analysis

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
}

interface RefreshStats {
  new_products: number
  updated_products: number
  removed_products: number
  unchanged_products: number
  errors: number
  total_processed: number
}

interface RefreshSession {
  session_id: string
  refresh_type: 'incremental' | 'targeted' | 'availability_check'
  start_time: string
  params: any
  stats: RefreshStats
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const requestBody = await req.json().catch(() => ({}))
    const {
      refresh_type = 'incremental',     // 'incremental', 'targeted', 'availability_check'
      target_categories = [],           // Specific categories to refresh (empty = all)
      target_product_ids = [],          // Specific products to refresh
      check_availability_only = false, // Only check availability, don't update full data
      update_pricing = true,            // Update pricing information
      update_variants = false,          // Update variant information (slower)
      max_products = 100,               // Maximum products to process
      use_cache = true,                 // Use existing cache when possible
      dry_run = false                   // Test run without saving changes
    } = requestBody

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    console.log(`🔄 Starting consolidated catalog refresh...`)
    console.log(`   Type: ${refresh_type}`)
    console.log(`   Max products: ${max_products}`)
    console.log(`   Update variants: ${update_variants}`)
    console.log(`   Dry run: ${dry_run}`)

    // Create refresh session
    const session = createRefreshSession(refresh_type, requestBody)
    console.log(`📊 Session: ${session.session_id}`)

    // Determine which products to refresh
    const productsToRefresh = await determineRefreshScope(
      supabase, 
      refresh_type, 
      { target_categories, target_product_ids, max_products }
    )

    console.log(`🔍 Found ${productsToRefresh.length} products to refresh`)

    if (productsToRefresh.length === 0) {
      return new Response(JSON.stringify({
        success: true,
        message: 'No products need refreshing',
        session,
        stats: session.stats
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Perform the refresh
    const refreshResults = await performCatalogRefresh(
      supabase,
      productsToRefresh,
      {
        check_availability_only,
        update_pricing,
        update_variants,
        use_cache,
        dry_run
      }
    )

    // Update session stats
    session.stats = refreshResults.stats
    session.stats.total_processed = productsToRefresh.length

    console.log(`✅ Catalog refresh completed!`)
    console.log(`   New: ${session.stats.new_products}`)
    console.log(`   Updated: ${session.stats.updated_products}`)
    console.log(`   Errors: ${session.stats.errors}`)

    // Update bucketing data if new products were added
    let bucketingUpdate = null
    if (session.stats.new_products > 0 && !dry_run) {
      console.log('🔄 Triggering incremental bucketing for new products...')
      bucketingUpdate = await triggerIncrementalBucketing(supabase, refreshResults.new_product_ids)
    }

    return new Response(JSON.stringify({
      success: true,
      session,
      refresh_results: {
        stats: session.stats,
        new_products: refreshResults.new_product_ids,
        updated_products: refreshResults.updated_product_ids,
        errors: refreshResults.errors,
        processing_time: calculateProcessingTime(session.start_time)
      },
      bucketing_update: bucketingUpdate,
      next_recommended_refresh: calculateNextRefreshTime(refresh_type),
      cache_status: refreshResults.cache_performance
    }), {
      status: 200,
      headers: { 
        ...corsHeaders, 
        'Content-Type': 'application/json'
      }
    })

  } catch (error) {
    console.error('💥 Catalog refresh failed:', error)
    
    return new Response(JSON.stringify({
      success: false,
      error: 'Consolidated catalog refresh failed',
      details: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})

function createRefreshSession(refreshType: string, params: any): RefreshSession {
  return {
    session_id: `refresh_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    refresh_type: refreshType as any,
    start_time: new Date().toISOString(),
    params,
    stats: {
      new_products: 0,
      updated_products: 0,
      removed_products: 0,
      unchanged_products: 0,
      errors: 0,
      total_processed: 0
    }
  }
}

async function determineRefreshScope(
  supabase: any, 
  refreshType: string, 
  options: any
): Promise<any[]> {
  let productsToRefresh: any[] = []

  switch (refreshType) {
    case 'targeted':
      if (options.target_product_ids.length > 0) {
        // Refresh specific products
        const { data, error } = await supabase
          .from('printify_product_cache')
          .select('printify_id, title, cached_at')
          .in('printify_id', options.target_product_ids)

        if (!error) {
          productsToRefresh = data || []
        }
      } else if (options.target_categories.length > 0) {
        // Refresh specific categories
        const { data, error } = await supabase
          .from('printify_product_cache')
          .select('printify_id, title, cached_at, category')
          .in('category', options.target_categories)
          .limit(options.max_products)

        if (!error) {
          productsToRefresh = data || []
        }
      }
      break

    case 'availability_check':
      // Check products that haven't been verified recently
      const { data: staleProducts, error: staleError } = await supabase
        .from('printify_product_cache')
        .select('printify_id, title, cached_at, is_available')
        .lt('cached_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) // 24 hours old
        .limit(options.max_products)

      if (!staleError) {
        productsToRefresh = staleProducts || []
      }
      break

    case 'incremental':
    default:
      // Refresh oldest cached products
      const { data: oldProducts, error: oldError } = await supabase
        .from('printify_product_cache')
        .select('printify_id, title, cached_at')
        .order('cached_at', { ascending: true })
        .limit(options.max_products)

      if (!oldError) {
        productsToRefresh = oldProducts || []
      }
      break
  }

  return productsToRefresh
}

async function performCatalogRefresh(
  supabase: any,
  productsToRefresh: any[],
  options: any
): Promise<{
  stats: RefreshStats;
  new_product_ids: number[];
  updated_product_ids: number[];
  errors: any[];
  cache_performance: any;
}> {
  const stats: RefreshStats = {
    new_products: 0,
    updated_products: 0,
    removed_products: 0,
    unchanged_products: 0,
    errors: 0,
    total_processed: 0
  }

  const newProductIds: number[] = []
  const updatedProductIds: number[] = []
  const errors: any[] = []
  const cacheHits = { hits: 0, misses: 0 }

  const PROXY_URL = `${Deno.env.get('SUPABASE_URL')}/functions/v1/printify-proxy`
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

  for (const product of productsToRefresh) {
    try {
      console.log(`🔍 Refreshing: ${product.title}`)

      // Check if we should use cache
      if (options.use_cache && isRecentlyCached(product.cached_at)) {
        console.log(`   ✅ Using cache (recent)`)
        stats.unchanged_products++
        cacheHits.hits++
        continue
      }

      cacheHits.misses++

      // Get current product data from Printify
      const currentData = await fetchProductFromPrintify(
        PROXY_URL, 
        supabaseKey, 
        product.printify_id,
        options
      )

      if (!currentData) {
        console.log(`   ❌ Product not found or unavailable`)
        stats.removed_products++
        
        if (!options.dry_run) {
          // Mark as unavailable
          await supabase
            .from('printify_product_cache')
            .update({ 
              is_available: false, 
              cached_at: new Date().toISOString() 
            })
            .eq('printify_id', product.printify_id)
        }
        continue
      }

      // Compare with existing data to determine if update is needed
      const updateNeeded = await isUpdateNeeded(supabase, product.printify_id, currentData)

      if (!updateNeeded) {
        console.log(`   ✅ No changes detected`)
        stats.unchanged_products++
        
        if (!options.dry_run) {
          // Update cached_at timestamp
          await supabase
            .from('printify_product_cache')
            .update({ cached_at: new Date().toISOString() })
            .eq('printify_id', product.printify_id)
        }
        continue
      }

      // Update the product data
      if (!options.dry_run) {
        const { error: updateError } = await supabase
          .from('printify_product_cache')
          .upsert({
            printify_id: currentData.printify_id,
            blueprint_id: currentData.blueprint_id,
            title: currentData.title,
            brand: currentData.brand,
            model: currentData.model,
            description: currentData.description,
            variants: currentData.variants,
            print_areas: currentData.print_areas,
            images: currentData.images,
            tags: currentData.tags,
            base_price: currentData.base_price,
            cached_at: new Date().toISOString(),
            category: currentData.category,
            is_available: currentData.is_available,
            
            // Preserve comprehensive_data if it exists
            comprehensive_data: currentData.comprehensive_data
          }, {
            onConflict: 'printify_id'
          })

        if (updateError) {
          console.error(`   ❌ Update failed: ${updateError.message}`)
          errors.push({ printify_id: product.printify_id, error: updateError.message })
          stats.errors++
          continue
        }
      }

      console.log(`   ✅ Updated successfully`)
      stats.updated_products++
      updatedProductIds.push(product.printify_id)

    } catch (error) {
      console.error(`   ❌ Error refreshing ${product.printify_id}:`, error.message)
      errors.push({ printify_id: product.printify_id, error: error.message })
      stats.errors++
    }
  }

  return {
    stats,
    new_product_ids: newProductIds,
    updated_product_ids: updatedProductIds,
    errors,
    cache_performance: {
      cache_hit_rate: cacheHits.hits / (cacheHits.hits + cacheHits.misses),
      total_cache_hits: cacheHits.hits,
      total_cache_misses: cacheHits.misses
    }
  }
}

async function fetchProductFromPrintify(
  proxyUrl: string,
  supabaseKey: string,
  productId: number,
  options: any
): Promise<any | null> {
  try {
    // Get basic blueprint info
    const blueprintResponse = await fetch(proxyUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      },
      body: JSON.stringify({
        endpoint: `/catalog/blueprints/${productId}.json`,
        method: 'GET',
        params: {}
      }),
      signal: AbortSignal.timeout(15000)
    })

    const blueprintResult = await blueprintResponse.json()
    
    if (!blueprintResult.success) {
      return null
    }

    const blueprint = blueprintResult.data

    // Get print providers (quick availability check)
    const providersResponse = await fetch(proxyUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      },
      body: JSON.stringify({
        endpoint: `/catalog/blueprints/${productId}/print_providers.json`,
        method: 'GET',
        params: {}
      }),
      signal: AbortSignal.timeout(15000)
    })

    const providersResult = await providersResponse.json()
    
    if (!providersResult.success) {
      return null
    }

    const providers = Array.isArray(providersResult.data) ? providersResult.data : (providersResult.data.data || [])
    
    if (providers.length === 0) {
      return null
    }

    const primaryProvider = providers[0]

    // Get variants only if requested (more expensive)
    let variants: any[] = []
    let printAreas: any[] = []
    
    if (options.update_variants) {
      try {
        const variantsResponse = await fetch(proxyUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseKey}`,
            'apikey': supabaseKey
          },
          body: JSON.stringify({
            endpoint: `/catalog/blueprints/${productId}/print_providers/${primaryProvider.id}/variants.json`,
            method: 'GET',
            params: {}
          }),
          signal: AbortSignal.timeout(20000)
        })

        const variantsResult = await variantsResponse.json()
        
        if (variantsResult.success) {
          const variantsData = variantsResult.data
          variants = Array.isArray(variantsData) ? variantsData : (variantsData.variants || [])
          printAreas = extractBasicPrintAreas(variants, variantsData.print_areas)
        }
      } catch (variantError) {
        console.warn(`Could not get variants for ${productId}:`, variantError.message)
      }
    }

    return {
      printify_id: blueprint.id,
      blueprint_id: blueprint.id,
      title: blueprint.title,
      brand: blueprint.brand || 'Unknown',
      model: blueprint.model || 'Unknown',
      description: blueprint.description || '',
      variants: variants,
      print_areas: printAreas,
      images: blueprint.images?.map((img: string) => ({
        src: img,
        position: 'front',
        is_default: true
      })) || [],
      tags: blueprint.tags || [],
      base_price: variants.length > 0 ? 
        Math.min(...variants.map(v => v.price || 0)) / 100 : 19.99,
      category: categorizeProduct(blueprint),
      is_available: true,
      
      // Don't overwrite comprehensive_data - preserve it
      comprehensive_data: undefined
    }

  } catch (error) {
    console.error(`Failed to fetch product ${productId}:`, error)
    return null
  }
}

function extractBasicPrintAreas(variants: any[], fallbackPrintAreas: any[] = []): any[] {
  const printAreas: any[] = []
  const surfaceMap = new Map<string, any>()

  // Simple extraction for refresh (not comprehensive analysis)
  if (variants && variants.length > 0) {
    variants.forEach(variant => {
      if (variant.placeholders && Array.isArray(variant.placeholders)) {
        variant.placeholders.forEach((placeholder: any) => {
          const position = placeholder.position || 'front'
          
          if (!surfaceMap.has(position)) {
            surfaceMap.set(position, {
              position,
              variant_ids: [variant.id],
              coordinates: {
                x: placeholder.x || 0.5,
                y: placeholder.y || 0.5,
                width: placeholder.width || 200,
                height: placeholder.height || 200,
                scale: placeholder.scale || 1.0
              },
              type: placeholder.type || 'image',
              source: 'refresh_update'
            })
          }
        })
      }
    })
  }

  if (surfaceMap.size === 0) {
    // Fallback to basic front area
    return [{
      position: 'front',
      variant_ids: [],
      coordinates: { x: 0.5, y: 0.5, width: 200, height: 200, scale: 1.0 },
      type: 'image',
      source: 'refresh_fallback'
    }]
  }

  return Array.from(surfaceMap.values())
}

function categorizeProduct(blueprint: any): string {
  const title = (blueprint.title || '').toLowerCase()
  
  if (title.includes('shirt') || title.includes('tee')) return 'T-Shirts'
  if (title.includes('hoodie') || title.includes('sweatshirt')) return 'Hoodies'
  if (title.includes('mug') || title.includes('cup')) return 'Mugs'
  if (title.includes('phone') || title.includes('case')) return 'Phone Cases'
  if (title.includes('bag') || title.includes('tote')) return 'Bags'
  if (title.includes('poster') || title.includes('print')) return 'Posters'
  
  return 'Other'
}

function isRecentlyCached(cachedAt: string): boolean {
  const cacheTime = new Date(cachedAt).getTime()
  const now = Date.now()
  const fourHours = 4 * 60 * 60 * 1000 // 4 hours in milliseconds
  
  return (now - cacheTime) < fourHours
}

async function isUpdateNeeded(supabase: any, productId: number, newData: any): Promise<boolean> {
  // Get existing product data
  const { data: existing, error } = await supabase
    .from('printify_product_cache')
    .select('title, brand, model, base_price, is_available, variants')
    .eq('printify_id', productId)
    .single()

  if (error || !existing) {
    return true // New product or error, needs update
  }

  // Compare key fields
  if (existing.title !== newData.title) return true
  if (existing.brand !== newData.brand) return true
  if (existing.model !== newData.model) return true
  if (existing.is_available !== newData.is_available) return true
  
  // Compare pricing (allow small variations)
  const priceDiff = Math.abs((existing.base_price || 0) - (newData.base_price || 0))
  if (priceDiff > 0.01) return true

  // Compare variant count (simple check)
  const existingVariantCount = Array.isArray(existing.variants) ? existing.variants.length : 0
  const newVariantCount = Array.isArray(newData.variants) ? newData.variants.length : 0
  if (existingVariantCount !== newVariantCount) return true

  return false // No significant changes
}

async function triggerIncrementalBucketing(supabase: any, newProductIds: number[]): Promise<any> {
  if (newProductIds.length === 0) return null

  try {
    // Simple bucketing for new products based on existing bucket patterns
    const { data: existingBuckets, error } = await supabase
      .from('bucket_definitions')
      .select('bucket_id, primary_category, criteria')

    if (error || !existingBuckets) {
      return { error: 'Could not load existing buckets' }
    }

    let categorizedCount = 0

    for (const productId of newProductIds) {
      // Get the new product
      const { data: product, error: productError } = await supabase
        .from('printify_product_cache')
        .select('*')
        .eq('printify_id', productId)
        .single()

      if (productError || !product) continue

      // Find best matching bucket
      const matchingBucket = findBestMatchingBucket(product, existingBuckets)

      if (matchingBucket) {
        // Add to bucket
        const { error: bucketError } = await supabase
          .from('product_bucketing')
          .upsert({
            printify_id: productId,
            product_name: product.title,
            primary_category: matchingBucket.primary_category,
            bucket_id: matchingBucket.bucket_id,
            template_category: extractTemplateCategory(matchingBucket.bucket_id),
            confidence_score: 0.8, // Default for pattern matching
            analysis_method: 'incremental_refresh'
          }, {
            onConflict: 'printify_id'
          })

        if (!bucketError) {
          categorizedCount++
        }
      }
    }

    return {
      new_products_categorized: categorizedCount,
      total_new_products: newProductIds.length,
      categorization_rate: categorizedCount / newProductIds.length
    }

  } catch (error) {
    return { error: error.message }
  }
}

function findBestMatchingBucket(product: any, buckets: any[]): any | null {
  const title = (product.title || '').toLowerCase()
  
  // Simple pattern matching based on title
  for (const bucket of buckets) {
    const category = bucket.primary_category.toLowerCase()
    
    if (title.includes(category) || 
        (category === 'tshirt' && (title.includes('shirt') || title.includes('tee'))) ||
        (category === 'mug' && title.includes('cup')) ||
        (category === 'phone_case' && title.includes('phone'))) {
      return bucket
    }
  }
  
  return null
}

function extractTemplateCategory(bucketId: string): string {
  const firstPart = bucketId.split('_')[0]
  const templateMap: Record<string, string> = {
    'tshirt': 'tshirts',
    'hoodie': 'hoodies',
    'mug': 'mugs',
    'phone': 'phone-cases',
    'bag': 'bags',
    'poster': 'posters'
  }
  
  return templateMap[firstPart] || 'generic'
}

function calculateProcessingTime(startTime: string): string {
  const start = new Date(startTime).getTime()
  const end = Date.now()
  const diffMs = end - start
  
  const minutes = Math.floor(diffMs / 60000)
  const seconds = Math.floor((diffMs % 60000) / 1000)
  
  return `${minutes}m ${seconds}s`
}

function calculateNextRefreshTime(refreshType: string): string {
  const now = new Date()
  let nextRefresh: Date
  
  switch (refreshType) {
    case 'availability_check':
      nextRefresh = new Date(now.getTime() + 6 * 60 * 60 * 1000) // 6 hours
      break
    case 'targeted':
      nextRefresh = new Date(now.getTime() + 24 * 60 * 60 * 1000) // 24 hours
      break
    case 'incremental':
    default:
      nextRefresh = new Date(now.getTime() + 12 * 60 * 60 * 1000) // 12 hours
      break
  }
  
  return nextRefresh.toISOString()
}
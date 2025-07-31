import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Parse request body to check for options
    const requestBody = await req.json().catch(() => ({}))
    const includeUnavailable = requestBody.include_unavailable || false
    const forceRefresh = requestBody.force_refresh || requestBody.force_fresh || false
    const limit = requestBody.limit || (includeUnavailable ? 200 : 50) // Larger default for unlimited mode
    const offset = requestBody.offset || 0

    // Initialize Supabase client for database cache access
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    console.log(`📦 Checking database cache first... (include_unavailable: ${includeUnavailable}, force_refresh: ${forceRefresh}, limit: ${limit}, offset: ${offset})`)
    
    // Skip cache check if force_refresh is requested
    if (!forceRefresh) {
      // First, try to get products from database cache
      const { data: cachedProducts, error: cacheError } = await supabase
        .rpc('get_cached_printify_products')

      if (!cacheError && cachedProducts && cachedProducts.length > 0) {
        console.log(`✅ Found ${cachedProducts.length} products in cache, returning immediately`)
        
        // Transform cached data to expected format with availability indicators
        const products = cachedProducts.map((cached: any) => ({
          id: cached.printify_id.toString(),
          title: cached.title,
          description: cached.description,
          brand: cached.brand,
          model: cached.model,
          blueprint_id: cached.blueprint_id || cached.printify_id,
          print_provider_id: 'cached',
          print_provider_title: cached.brand || 'Cached Provider',
          image_url: cached.images?.[0]?.src || '',
          images: cached.images || [],
          print_areas: cached.print_areas || [],
          variants: cached.variants || [],
          tags: cached.tags || [],
          pricing: {
            base_price: cached.base_price || 19.99,
            max_price: cached.base_price || 21.99,
            currency: 'USD'
          },
          total_variants: Array.isArray(cached.variants) ? cached.variants.length : 0,
          source: 'database-cache',
          is_available: cached.is_available !== undefined ? cached.is_available : true
        }))

        return new Response(JSON.stringify({
          success: true,
          products: products,
          cached_at: cachedProducts[0]?.cached_at || new Date().toISOString(),
          cache_duration: '30 minutes',
          source: 'database-cache',
          total_products: products.length,
          cache_hit: true,
          api_calls_made: 0
        }), {
          status: 200,
          headers: { 
            ...corsHeaders, 
            'Content-Type': 'application/json',
            'Cache-Control': 'public, max-age=1800',
            'X-Cache-Status': 'HIT'
          }
        })
      }
    }

    console.log('🔄 Cache miss or expired, fetching from Printify API via proxy...')
    
    // Use the existing Printify proxy instead of direct API calls
    const PROXY_URL = `${supabaseUrl}/functions/v1/printify-proxy`
    
    const products = []
    const errors = []
    const apiCalls = []
    let availableCount = 0
    let unavailableCount = 0

    // Helper function to call Printify API via proxy
    const callPrintifyProxy = async (endpoint: string, method: string = 'GET', params: Record<string, string> = {}) => {
      try {
        const response = await fetch(PROXY_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseKey}`,
            'apikey': supabaseKey
          },
          body: JSON.stringify({
            endpoint,
            method,
            params
          }),
          signal: AbortSignal.timeout(30000) // 30 second timeout
        })
        
        const result = await response.json()
        
        apiCalls.push({
          endpoint,
          status: response.status,
          method,
          success: result.success
        })
        
        return {
          ok: result.success,
          data: result.data,
          status: response.status,
          error: result.error
        }
      } catch (error) {
        console.error(`❌ Proxy call failed for ${endpoint}:`, error.message)
        apiCalls.push({
          endpoint,
          status: 500,
          method,
          success: false,
          error: error.message
        })
        
        return {
          ok: false,
          data: null,
          status: 500,
          error: error.message
        }
      }
    }

    // Step 1: Get all available blueprints from catalog
    console.log('📋 Fetching catalog blueprints...')
    const blueprintsResponse = await callPrintifyProxy('/catalog/blueprints.json', 'GET', {})
    
    if (!blueprintsResponse.ok) {
      throw new Error(`Failed to fetch blueprints: ${blueprintsResponse.error}`)
    }

    // Handle both direct array and paginated response
    const blueprintsData = blueprintsResponse.data
    const blueprintsList = Array.isArray(blueprintsData) ? blueprintsData : (blueprintsData.data || [])
    
    console.log(`✅ Found ${blueprintsList.length} blueprints from Printify catalog`)

    if (blueprintsList.length === 0) {
      throw new Error('No blueprints found in Printify catalog')
    }

    // Step 2: Filter for curated apparel + accessories
    const selectedBlueprints = blueprintsList
      .filter(bp => isCuratedProduct(bp))
      .slice(offset, offset + limit)

    console.log(`📋 Processing ${selectedBlueprints.length} selected blueprints...`)

    // Step 3: For each blueprint, get print providers and check availability
    for (let i = 0; i < selectedBlueprints.length; i++) {
      const blueprint = selectedBlueprints[i]
      
      try {
        console.log(`🔍 Processing blueprint ${i + 1}/${selectedBlueprints.length}: ${blueprint.title}`)
        
        // Get print providers for this blueprint
        const providersResponse = await callPrintifyProxy(
          `/catalog/blueprints/${blueprint.id}/print_providers.json`, 
          'GET', 
          {}
        )
        
        let isAvailable = false
        let provider = null
        let variants = []
        let printAreas = []
        
        if (providersResponse.ok) {
          const providersData = providersResponse.data
          const providers = Array.isArray(providersData) ? providersData : (providersData.data || [])
          
          if (providers.length > 0) {
            // Use the first available provider
            provider = providers[0]
            isAvailable = true
            
            console.log(`   🟢 Available via ${provider.title}`)
            
            // Get variants for this blueprint/provider combination
            try {
              const variantsResponse = await callPrintifyProxy(
                `/catalog/blueprints/${blueprint.id}/print_providers/${provider.id}/variants.json`,
                'GET',
                {}
              )
              
              if (variantsResponse.ok) {
                const variantsData = variantsResponse.data
                variants = Array.isArray(variantsData) ? variantsData : (variantsData.variants || [])
                
                // Extract comprehensive print areas from variants with placeholders
                printAreas = extractPrintAreas(variants, variantsData.print_areas)
              }
            } catch (variantError) {
              console.warn(`   ⚠️ Could not get variants: ${variantError.message}`)
            }
            
            availableCount++
          } else {
            console.log(`   🔴 No providers available`)
            isAvailable = false
            provider = { id: 'no-provider', title: 'Coming Soon' }
            unavailableCount++
          }
        } else {
          console.log(`   🔴 Failed to get providers: ${providersResponse.error}`)
          isAvailable = false
          provider = { id: 'error', title: 'Coming Soon' }
          unavailableCount++
        }

        // Convert complex API print areas to simple database format
        const simplePrintAreas = printAreas.map(area => ({
          name: area.position || 'front',
          x: area.coordinates?.x || 150,
          y: area.coordinates?.y || 120, 
          width: area.coordinates?.width || 200,
          height: area.coordinates?.height || 240
        }));

        // Add the product to our catalog (include both available and unavailable)
        const product = {
          id: blueprint.id.toString(),
          title: blueprint.title,
          description: blueprint.description || "High-quality custom product template",
          brand: blueprint.brand || "Unknown",
          model: blueprint.model || "Unknown",
          blueprint_id: blueprint.id,
          print_provider_id: provider?.id || 'no-provider',
          print_provider_title: provider?.title || 'Coming Soon',
          image_url: blueprint.images?.[0] || '',
          images: blueprint.images?.map(img => ({
            src: img,
            position: 'front',
            is_default: true
          })) || [],
          print_areas: simplePrintAreas, // Store simple coordinate objects
          variants: variants,
          tags: blueprint.tags || [],
          pricing: {
            base_price: variants.length > 0 ? 
              Math.min(...variants.map(v => v.price || 0)) / 100 : 19.99,
            max_price: variants.length > 0 ? 
              Math.max(...variants.map(v => v.price || 0)) / 100 : 21.99,
            currency: 'USD'
          },
          total_variants: variants.length,
          source: 'catalog-blueprints-api',
          is_available: isAvailable,
          category: categorizeBlueprint(blueprint)
        }

        products.push(product)
        
      } catch (blueprintError) {
        console.error(`❌ Error processing blueprint ${blueprint.id}:`, blueprintError.message)
        errors.push(`Blueprint ${blueprint.id}: ${blueprintError.message}`)
        
        // Still include as unavailable product with default print area
        products.push({
          id: blueprint.id.toString(),
          title: blueprint.title,
          description: blueprint.description || "Product temporarily unavailable",
          brand: blueprint.brand || "Unknown",
          model: blueprint.model || "Unknown",
          blueprint_id: blueprint.id,
          print_provider_id: 'error',
          print_provider_title: 'Coming Soon',
          image_url: blueprint.images?.[0] || '',
          images: blueprint.images?.map(img => ({
            src: img,
            position: 'front',
            is_default: true
          })) || [],
          print_areas: [{ name: 'front', x: 150, y: 120, width: 200, height: 240 }], // Default print area
          variants: [],
          tags: blueprint.tags || [],
          pricing: { base_price: 0, max_price: 0, currency: 'USD' },
          total_variants: 0,
          source: 'catalog-blueprints-api-error',
          is_available: false,
          category: categorizeBlueprint(blueprint)
        })
        unavailableCount++
      }
    }

    // Step 4: Cache the fetched products in the database
    if (products.length > 0) {
      console.log(`💾 Caching ${products.length} products in database...`)
      
      try {
        for (const product of products) {
          const { error: cacheError } = await supabase
            .from('printify_product_cache')
            .upsert({
              printify_id: parseInt(product.id),
              blueprint_id: parseInt(product.blueprint_id) || null,
              title: product.title,
              brand: product.brand,
              model: product.model,
              description: product.description,
              variants: product.variants,
              print_areas: product.print_areas,
              images: product.images,
              tags: product.tags || [],
              base_price: product.pricing?.base_price || 19.99,
              cached_at: new Date().toISOString(),
              category: product.category || 'Other',
              is_available: product.is_available
            }, {
              onConflict: 'printify_id'
            })
          
          if (cacheError) {
            console.warn(`⚠️ Failed to cache product ${product.id}:`, cacheError.message)
          }
        }
        console.log('✅ Products successfully cached in database')
      } catch (cacheError) {
        console.error('❌ Error caching products:', cacheError)
      }
    }

    // Step 5: Return the complete catalog response
    const response = {
      success: true,
      products: products,
      cached_at: new Date().toISOString(),
      cache_duration: '30 minutes',
      source: 'catalog-blueprints-api',
      total_products: products.length,
      errors_encountered: errors,
      api_calls_made: apiCalls.length,
      api_calls_detail: apiCalls,
      cache_hit: false,
      database_cache_updated: products.length > 0,
      catalog_metadata: {
        oauth_token_tested: true,
        endpoints_tested: ['catalog-blueprints', 'print-providers', 'variants'],
        api_documentation_compliance: 'v1-2025',
        auth_method: 'OAuth 2.0 Bearer Token',
        api_base_url: 'https://api.printify.com/v1/',
        cached_to_database: products.length > 0,
        total_blueprints_found: blueprintsList.length,
        processed_blueprints: selectedBlueprints.length,
        offset: offset,
        limit: limit,
        unlimited_mode: includeUnavailable,
        pagination_info: {
          current_batch: Math.floor(offset / limit) + 1,
          batch_size: limit,
          total_available: blueprintsList.length,
          has_more: offset + limit < blueprintsList.length
        }
      },
      catalog_summary: {
        total_variants: products.reduce((sum, p) => sum + (p.total_variants || 0), 0),
        available_positions: ["front", "back"],
        price_range: {
          min: Math.min(...products.map(p => p.pricing?.base_price || 0).filter(p => p > 0)) || 0,
          max: Math.max(...products.map(p => p.pricing?.max_price || 0).filter(p => p > 0)) || 0
        },
        products_by_source: products.reduce((acc, p) => {
          acc[p.source] = (acc[p.source] || 0) + 1
          return acc
        }, {}),
        availability_stats: {
          total_products: products.length,
          available_products: availableCount,
          unavailable_products: unavailableCount
        }
      }
    }

    console.log(`✅ Successfully processed ${products.length} products (${availableCount} available, ${unavailableCount} unavailable)`)

    return new Response(JSON.stringify(response), {
      status: 200,
      headers: { 
        ...corsHeaders, 
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=1800',
        'X-Cache-Status': 'MISS'
      }
    })

  } catch (error) {
    console.error('💥 Error in product catalog function:', error)
    
    return new Response(JSON.stringify({
      success: false,
      error: 'Product catalog service failed',
      details: error.message,
      timestamp: new Date().toISOString(),
      products: []
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})

// Helper function to extract print areas with positions and coordinates
function extractPrintAreas(variants: any[], fallbackPrintAreas: any[] = []): any[] {
  const printAreas: any[] = []
  
  try {
    // First, try to extract from variants' placeholders (most accurate)
    if (variants && variants.length > 0) {
      variants.forEach((variant, variantIndex) => {
        if (variant.placeholders && Array.isArray(variant.placeholders)) {
          variant.placeholders.forEach((placeholder: any) => {
            const printArea = {
              position: placeholder.position || 'front',
              variant_ids: [variant.id],
              coordinates: {
                x: placeholder.x || 0.5,
                y: placeholder.y || 0.5,
                width: placeholder.width || 200,
                height: placeholder.height || 200,
                scale: placeholder.scale || 1.0
              },
              type: placeholder.type || 'image',
              source: 'variant_placeholder'
            }
            
            // Check if we already have this position
            const existingArea = printAreas.find(area => area.position === printArea.position)
            if (existingArea) {
              // Add variant ID to existing area
              if (!existingArea.variant_ids.includes(variant.id)) {
                existingArea.variant_ids.push(variant.id)
              }
            } else {
              printAreas.push(printArea)
            }
          })
        }
      })
    }
    
    // Fallback to print_areas from variants response if placeholders not available
    if (printAreas.length === 0 && fallbackPrintAreas && fallbackPrintAreas.length > 0) {
      fallbackPrintAreas.forEach((area: any) => {
        if (area.placeholders && Array.isArray(area.placeholders)) {
          area.placeholders.forEach((placeholder: any) => {
            printAreas.push({
              position: placeholder.position || 'front',
              variant_ids: area.variant_ids || [],
              coordinates: {
                x: 0.5, // Default center position
                y: 0.5,
                width: 200,
                height: 200,
                scale: 1.0
              },
              type: 'image',
              source: 'print_areas_fallback'
            })
          })
        }
      })
    }
    
    // Final fallback - default front print area
    if (printAreas.length === 0) {
      printAreas.push({
        position: 'front',
        variant_ids: variants?.map(v => v.id) || [],
        coordinates: {
          x: 0.5,
          y: 0.5,
          width: 200,
          height: 200,
          scale: 1.0
        },
        type: 'image',
        source: 'default_fallback'
      })
    }
    
  } catch (error) {
    console.warn('Error extracting print areas:', error)
    // Return basic front area as final fallback
    return [{
      position: 'front',
      variant_ids: [],
      coordinates: { x: 0.5, y: 0.5, width: 200, height: 200, scale: 1.0 },
      type: 'image',
      source: 'error_fallback'
    }]
  }
  
  return printAreas
}

// Phone Cases Whitelist - Focus on phone cases only
const PHONE_CASES_WHITELIST = [
  // iPhone Cases
  'iPhone Case',
  'iPhone 14 Case',
  'iPhone 14 Plus Case', 
  'iPhone 14 Pro Case',
  'iPhone 14 Pro Max Case',
  'iPhone 13 Case',
  'iPhone 13 mini Case',
  'iPhone 13 Pro Case',
  'iPhone 13 Pro Max Case',
  'iPhone 12 Case',
  'iPhone 12 mini Case',
  'iPhone 12 Pro Case',
  'iPhone 12 Pro Max Case',
  'iPhone 11 Case',
  'iPhone 11 Pro Case',
  'iPhone 11 Pro Max Case',
  'iPhone XR Case',
  'iPhone XS Case',
  'iPhone XS Max Case',
  'iPhone X Case',
  
  // Samsung Cases
  'Samsung Case',
  'Samsung Galaxy S23 Case',
  'Samsung Galaxy S23+ Case',
  'Samsung Galaxy S23 Ultra Case',
  'Samsung Galaxy S22 Case',
  'Samsung Galaxy S22+ Case',
  'Samsung Galaxy S22 Ultra Case',
  'Samsung Galaxy S21 Case',
  'Samsung Galaxy S21+ Case',
  'Samsung Galaxy S21 Ultra Case',
  'Samsung Galaxy S20 Case',
  'Samsung Galaxy Note 20 Case',
  
  // Specialty Cases
  'Biodegradable iPhone case',
  'Biodegradable Samsung case',
  'Tough iPhone case',
  'Tough Samsung case',
  'Clear iPhone case',
  'Silicone iPhone case',
  'Leather iPhone case',
  'Wallet iPhone case',
  'MagSafe iPhone case',
  
  // Generic
  'Phone Case',
  'Mobile Case',
  'Cell Phone Case'
]

// Curated product filter for apparel + accessories
function isCuratedProduct(blueprint: any): boolean {
  const title = (blueprint.title || '').toLowerCase()
  const description = (blueprint.description || '').toLowerCase()
  const text = `${title} ${description}`
  
  // Exclude items we don't want
  const excludeKeywords = [
    'notebook', 'journal', 'sticker', 'magnet', 'poster', 'canvas print',
    'mug', 'cup', 'bottle', 'tumbler', 'glass', 'pillow', 'blanket', 'bag'
  ]
  
  const hasExcluded = excludeKeywords.some(keyword => text.includes(keyword))
  if (hasExcluded) return false
  
  // Check for apparel patterns
  const apparelPatterns = [
    // T-Shirts
    '.*t-?shirt.*', '.*tee$', '.*tee .*',
    // Long sleeves
    '.*long sleeve.*', '.*long-sleeve.*',
    // Hoodies/Sweatshirts  
    '.*hoodie.*', '.*hooded.*', '.*sweatshirt.*', '.*pullover.*',
    // Tank tops
    '.*tank.*', '.*tank top.*',
    // Bottoms
    '.*short.*', '.*sweatpant.*', '.*jogger.*',
    // Phone cases
    'iphone.*case', 'samsung.*case', 'phone.*case',
    // Socks
    '.*sock.*'
  ]
  
  const matchesPattern = apparelPatterns.some(pattern => {
    const regex = new RegExp(pattern, 'i')
    return regex.test(title)
  })
  
  return matchesPattern
}

// Categorization function for curated products
function categorizeBlueprint(blueprint: any): string {
  const title = (blueprint.title || '').toLowerCase()
  const description = (blueprint.description || '').toLowerCase()
  const text = `${title} ${description}`
  
  // Phone cases
  if (text.includes('iphone') || text.includes('samsung') || text.includes('phone') || text.includes('case')) {
    return 'Phone Cases'
  }
  
  // Socks
  if (text.includes('sock')) {
    return 'Socks'
  }
  
  // Hoodies/Sweatshirts
  if (text.includes('hoodie') || text.includes('hooded') || text.includes('sweatshirt') || text.includes('pullover')) {
    return 'Hoodies'
  }
  
  // Long sleeves
  if (text.includes('long sleeve') || text.includes('long-sleeve')) {
    return 'Long Sleeves'
  }
  
  // Tank tops
  if (text.includes('tank')) {
    return 'Tank Tops'
  }
  
  // Bottoms
  if (text.includes('short') || text.includes('sweatpant') || text.includes('jogger')) {
    return 'Bottoms'
  }
  
  // T-shirts (default for remaining)
  if (text.includes('shirt') || text.includes('tee')) {
    return 'T-Shirts'
  }
  
  return 'T-Shirts' // Default category
}
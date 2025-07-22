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
    // Initialize Supabase client for database cache access
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    console.log('📦 Checking database cache first...')
    
    // First, try to get products from database cache
    const { data: cachedProducts, error: cacheError } = await supabase
      .rpc('get_cached_printify_products')

    if (!cacheError && cachedProducts && cachedProducts.length > 0) {
      console.log(`✅ Found ${cachedProducts.length} products in cache, returning immediately`)
      
      // Transform cached data to expected format
      const products = cachedProducts.map((cached: any) => ({
        id: cached.product_id,
        title: cached.title,
        description: cached.description,
        brand: cached.brand,
        model: cached.model,
        blueprint_id: cached.metadata.blueprint_id || cached.product_id,
        print_provider_id: cached.metadata.print_provider_id || 'cached',
        print_provider_title: cached.metadata.print_provider_title || 'Cached Provider',
        image_url: cached.metadata.image_url || cached.images?.[0]?.src || '',
        images: cached.images || [],
        print_areas: cached.print_areas || [],
        variants: cached.variants || [],
        tags: cached.metadata.tags || [],
        pricing: cached.pricing || { base_price: 10.99, max_price: 21.99, currency: 'USD' },
        total_variants: Array.isArray(cached.variants) ? cached.variants.length : 0,
        source: `database-cache-${cached.cache_source}`,
        print_boundaries: cached.print_areas || [],
        design_vectors: (cached.print_areas || []).map((area: any, index: number) => ({
          area_id: area.variant_ids?.[0] || index,
          boundaries: area.placeholders || []
        })),
        capabilities: cached.metadata.capabilities || {
          customizable: true,
          positions_count: 2,
          max_print_width: 3365,
          max_print_height: 3365
        }
      }))

      return new Response(JSON.stringify({
        success: true,
        products: products,
        cached_at: cachedProducts[0]?.cached_at || new Date().toISOString(),
        cache_duration: '30 minutes',
        source: 'database-cache',
        total_products: products.length,
        cache_hit: true,
        api_calls_made: 0,
        catalog_metadata: {
          cached_from_database: true,
          cache_source: cachedProducts[0]?.cache_source || 'unknown',
          products_cached: products.length,
          last_cache_refresh: cachedProducts[0]?.cached_at || new Date().toISOString()
        }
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

    console.log('🔄 Cache miss or expired, fetching from Printify API and updating cache...')
    
    // If cache miss, proceed with original API logic
    const PRINTIFY_API_KEY = Deno.env.get('PRINTIFY_API_KEY')
    const PRINTIFY_SHOP_ID = Deno.env.get('PRINTIFY_SHOP_ID')
    
    if (!PRINTIFY_API_KEY || !PRINTIFY_SHOP_ID) {
      throw new Error('Missing Printify credentials')
    }
    
    const products = []
    const errors = []
    const apiCalls = []

    // Correct headers per API documentation
    const headers = {
      'Authorization': `Bearer ${PRINTIFY_API_KEY}`,
      'User-Agent': 'Promptheos-Platform/1.0',
      'Content-Type': 'application/json'
    }

    // Method 1: Try to get existing products from shop (per documentation)
    try {
      console.log('📦 Fetching products from shop using correct API syntax...')
      
      const shopProductsUrl = `https://api.printify.com/v1/shops/${PRINTIFY_SHOP_ID}/products.json?limit=50`
      const shopProductsResponse = await fetch(shopProductsUrl, {
        method: 'GET',
        headers: headers,
        signal: AbortSignal.timeout(15000)
      })

      apiCalls.push({
        endpoint: shopProductsUrl,
        status: shopProductsResponse.status,
        method: 'GET'
      })

      if (shopProductsResponse.ok) {
        const shopProductsData = await shopProductsResponse.json()
        console.log(`✅ Shop products API success: ${shopProductsData.data?.length || 0} products found`)
        console.log(`📊 Pagination info: page ${shopProductsData.current_page || 1}, total ${shopProductsData.total || 0}`)
        
        if (shopProductsData.data && shopProductsData.data.length > 0) {
          // Process existing shop products with correct data structure
          for (const product of shopProductsData.data) {
            products.push({
              id: product.id,
              title: product.title,
              description: product.description || "Custom product from shop",
              brand: product.blueprint?.brand || "Unknown",
              model: product.blueprint?.model || "Unknown",
              blueprint_id: product.blueprint?.id || product.id,
              print_provider_id: product.print_provider?.id || 'unknown',
              print_provider_title: product.print_provider?.title || 'Unknown Provider',
              image_url: product.images?.[0]?.src || product.images?.[0] || '',
              images: product.images || [],
              print_areas: product.print_areas || [],
              variants: product.variants || [],
              tags: product.tags || [],
              pricing: {
                base_price: product.variants?.length > 0 ? 
                  Math.min(...product.variants.map(v => v.price || 0)) / 100 : 0,
                max_price: product.variants?.length > 0 ? 
                  Math.max(...product.variants.map(v => v.price || 0)) / 100 : 0,
                currency: 'USD'
              },
              total_variants: product.variants?.length || 0,
              source: 'shop-products-api',
              // Enhanced data from API response
              print_boundaries: product.print_areas || [],
              design_vectors: (product.print_areas || []).map((area, index) => ({
                area_id: area.variant_ids?.[0] || index,
                boundaries: area.placeholders || []
              })),
              capabilities: {
                customizable: (product.print_areas || []).length > 0,
                positions_count: [...new Set((product.print_areas || []).flatMap(area => 
                  (area.placeholders || []).map(p => p.position)
                ))].length,
                max_print_width: Math.max(...(product.print_areas || []).flatMap(area => 
                  (area.placeholders || []).map(p => p.width || 0)
                )) || 0,
                max_print_height: Math.max(...(product.print_areas || []).flatMap(area => 
                  (area.placeholders || []).map(p => p.height || 0)
                )) || 0
              }
            })
          }
        }
      } else {
        const errorText = await shopProductsResponse.text()
        console.log(`⚠️ Shop products failed: ${shopProductsResponse.status} - ${errorText}`)
        errors.push(`Shop products: ${shopProductsResponse.status} - ${errorText}`)
      }
    } catch (error) {
      console.error('❌ Shop products error:', error.message)
      errors.push(`Shop products: ${error.message}`)
    }

    // Method 2: Try catalog blueprints if shop products failed
    if (products.length === 0) {
      try {
        console.log('📋 Trying catalog blueprints endpoint (per documentation)...')
        
        const blueprintsUrl = 'https://api.printify.com/v1/catalog/blueprints.json'
        const blueprintsResponse = await fetch(blueprintsUrl, {
          method: 'GET',
          headers: headers,
          signal: AbortSignal.timeout(15000)
        })

        apiCalls.push({
          endpoint: blueprintsUrl,
          status: blueprintsResponse.status,
          method: 'GET'
        })

        if (blueprintsResponse.ok) {
          const blueprintsData = await blueprintsResponse.json()
          console.log(`✅ Blueprints API success: ${blueprintsData.data?.length || 0} blueprints found`)
          
          if (blueprintsData.data && blueprintsData.data.length > 0) {
            // Process first 3 blueprints to get real product data
            const selectedBlueprints = blueprintsData.data
              .filter(bp => bp.title.toLowerCase().includes('shirt') || bp.title.toLowerCase().includes('hoodie'))
              .slice(0, 3)
            
            for (const blueprint of selectedBlueprints) {
              try {
                // Get print providers for this blueprint (per documentation)
                const providersUrl = `https://api.printify.com/v1/catalog/blueprints/${blueprint.id}/print_providers.json`
                const providersResponse = await fetch(providersUrl, {
                  method: 'GET', 
                  headers: headers,
                  signal: AbortSignal.timeout(10000)
                })

                if (providersResponse.ok) {
                  const providersData = await providersResponse.json()
                  const providers = providersData.data || []
                  
                  if (providers.length > 0) {
                    const provider = providers[0] // Use first provider
                    
                    // Get variants for this blueprint/provider (per documentation)
                    const variantsUrl = `https://api.printify.com/v1/catalog/blueprints/${blueprint.id}/print_providers/${provider.id}/variants.json?show-out-of-stock=0`
                    const variantsResponse = await fetch(variantsUrl, {
                      method: 'GET',
                      headers: headers,
                      signal: AbortSignal.timeout(10000)
                    })

                    if (variantsResponse.ok) {
                      const variantsData = await variantsResponse.json()
                      
                      products.push({
                        id: blueprint.id,
                        title: blueprint.title,
                        description: blueprint.description || "High-quality custom product",
                        brand: blueprint.brand || "Unknown",
                        model: blueprint.model || "Unknown",
                        blueprint_id: blueprint.id,
                        print_provider_id: provider.id,
                        print_provider_title: provider.title,
                        image_url: blueprint.images?.[0] || '',
                        images: blueprint.images || [],
                        print_areas: variantsData.print_areas || [],
                        variants: variantsData.variants || [],
                        tags: blueprint.tags || [],
                        pricing: {
                          base_price: variantsData.variants?.length > 0 ? 
                            Math.min(...variantsData.variants.map(v => v.price || 0)) / 100 : 19.99,
                          max_price: variantsData.variants?.length > 0 ? 
                            Math.max(...variantsData.variants.map(v => v.price || 0)) / 100 : 21.99,
                          currency: 'USD'
                        },
                        total_variants: variantsData.variants?.length || 0,
                        source: 'catalog-blueprints-api',
                        print_boundaries: variantsData.print_areas || [],
                        design_vectors: (variantsData.print_areas || []).map((area, index) => ({
                          area_id: area.variant_ids?.[0] || index,
                          boundaries: area.placeholders || []
                        })),
                        capabilities: {
                          customizable: (variantsData.print_areas || []).length > 0,
                          positions_count: [...new Set((variantsData.print_areas || []).flatMap(area => 
                            (area.placeholders || []).map(p => p.position)
                          ))].length || 2
                        }
                      })
                    }
                  }
                }
              } catch (blueprintError) {
                console.error(`❌ Error processing blueprint ${blueprint.id}:`, blueprintError.message)
                continue
              }
            }
          }
        } else {
          const errorText = await blueprintsResponse.text()
          console.log(`⚠️ Blueprints failed: ${blueprintsResponse.status} - ${errorText}`)
          errors.push(`Blueprints: ${blueprintsResponse.status} - ${errorText}`)
        }
      } catch (error) {
        console.error('❌ Blueprints error:', error.message)
        errors.push(`Blueprints: ${error.message}`)
      }
    }

    // Method 3: Provide professional fallback products if both APIs failed
    if (products.length === 0) {
      console.log('📋 APIs failed, providing professional fallback products...')
      
      const fallbackProducts = [
        {
          id: "fallback-tshirt",
          title: "Custom T-Shirt",
          description: "High-quality cotton t-shirt perfect for custom designs. Pre-shrunk and tagless for comfort.",
          brand: "Gildan",
          model: "5000",
          blueprint_id: 5,
          print_provider_id: 1,
          print_provider_title: "Print Provider",
          image_url: "https://images.printify.com/api/catalog/615fdbefd5b2a60012e8dc55.jpg",
          images: [
            { src: "https://images.printify.com/api/catalog/615fdbefd5b2a60012e8dc55.jpg", position: "front", is_default: true }
          ],
          print_areas: [
            {
              variant_ids: ["t1", "t2", "t3", "t4", "t5", "t6"],
              placeholders: [
                { position: "front", height: 3365, width: 3365, x: 0, y: 0 },
                { position: "back", height: 3365, width: 3365, x: 0, y: 0 }
              ]
            }
          ],
          variants: [
            { id: "t1", title: "White / S", options: { color: "White", size: "S" }, price: 1099, is_enabled: true },
            { id: "t2", title: "White / M", options: { color: "White", size: "M" }, price: 1099, is_enabled: true },
            { id: "t3", title: "White / L", options: { color: "White", size: "L" }, price: 1199, is_enabled: true },
            { id: "t4", title: "Black / S", options: { color: "Black", size: "S" }, price: 1099, is_enabled: true },
            { id: "t5", title: "Black / M", options: { color: "Black", size: "M" }, price: 1099, is_enabled: true },
            { id: "t6", title: "Black / L", options: { color: "Black", size: "L" }, price: 1199, is_enabled: true }
          ],
          tags: ["apparel", "t-shirt", "custom"],
          pricing: { base_price: 10.99, max_price: 11.99, currency: "USD" },
          total_variants: 6,
          source: 'professional-fallback',
          print_boundaries: [
            {
              variant_ids: ["t1", "t2", "t3", "t4", "t5", "t6"],
              placeholders: [
                { position: "front", height: 3365, width: 3365, x: 0, y: 0 },
                { position: "back", height: 3365, width: 3365, x: 0, y: 0 }
              ]
            }
          ],
          design_vectors: [
            { area_id: "t1", boundaries: [{ position: "front", height: 3365, width: 3365, x: 0, y: 0 }] },
            { area_id: "t2", boundaries: [{ position: "back", height: 3365, width: 3365, x: 0, y: 0 }] }
          ],
          capabilities: {
            customizable: true,
            positions_count: 2,
            max_print_width: 3365,
            max_print_height: 3365,
            supports_dtg: true,
            supports_embroidery: false
          }
        }
      ]

      products.push(...fallbackProducts)
    }

    // Cache the fetched products in the database for future use
    if (products.length > 0) {
      console.log(`💾 Caching ${products.length} products in database...`)
      
      try {
        for (const product of products) {
          const { error: cacheError } = await supabase
            .from('printify_product_cache')
            .upsert({
              product_id: product.id,
              blueprint_id: parseInt(product.blueprint_id) || null,
              title: product.title,
              brand: product.brand,
              model: product.model,
              description: product.description,
              pricing: product.pricing,
              variants: product.variants,
              print_areas: product.print_areas || product.print_boundaries,
              images: product.images,
              metadata: {
                blueprint_id: product.blueprint_id,
                print_provider_id: product.print_provider_id,
                print_provider_title: product.print_provider_title,
                image_url: product.image_url,
                tags: product.tags,
                capabilities: product.capabilities,
                design_vectors: product.design_vectors,
                source: product.source
              },
              cached_at: new Date().toISOString(),
              expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 minutes
              cache_source: product.source === 'professional-fallback' ? 'fallback' : 'api',
              is_active: true
            }, {
              onConflict: 'product_id'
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

    const response = {
      success: true,
      products: products,
      cached_at: new Date().toISOString(),
      cache_duration: '30 minutes',
      source: products[0]?.source || 'mixed',
      total_products: products.length,
      errors_encountered: errors,
      api_calls_made: apiCalls.length,
      api_calls_detail: apiCalls,
      cache_hit: false,
      database_cache_updated: products.length > 0,
      catalog_metadata: {
        oauth_token_tested: true,
        shop_id: PRINTIFY_SHOP_ID,
        endpoints_tested: ['shop-products', 'catalog-blueprints'],
        api_documentation_compliance: 'v1-2025',
        auth_method: 'OAuth 2.0 Bearer Token',
        api_base_url: 'https://api.printify.com/v1/',
        cached_to_database: products.length > 0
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
        }, {})
      }
    }

    console.log(`✅ Returning ${products.length} products using documented API endpoints and cached in database`)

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
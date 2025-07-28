// Comprehensive Catalog Scraper - One-time deep analysis of all Printify products
// This is one of two consolidated catalog functions (scraper + refresh)
// Designed for thoroughness, not performance - runs infrequently but captures everything

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
}

interface ComprehensiveProductData {
  // Core Printify data
  printify_id: number
  blueprint_id: number
  title: string
  description: string
  brand: string
  model: string
  
  // Rich metadata for bucketing analysis
  tags: string[]
  category_hints: string[]
  supplier_info: any
  
  // Detailed variant information
  variants: any[]
  total_variants: number
  size_options: string[]
  color_options: string[]
  material_info: string
  
  // Comprehensive print area data
  print_areas: any[]
  surface_types: string[]
  print_dimensions: any
  coordinate_system: any
  
  // Visual data for template extraction
  images: any[]
  mockup_urls: string[]
  template_extraction_candidates: string[]
  
  // Analysis metadata
  analysis_timestamp: string
  complexity_score: number
  bucketing_hints: any
}

interface ScrapingSession {
  session_id: string
  start_time: string
  total_blueprints: number
  processed_count: number
  success_count: number
  error_count: number
  current_phase: string
  estimated_completion?: string
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const requestBody = await req.json().catch(() => ({}))
    const {
      dry_run = false,              // Just analyze, don't save
      start_offset = 0,             // Resume from specific point
      batch_size = 50,              // Products per batch
      deep_analysis = true,         // Include detailed variant analysis
      extract_templates = false,    // Attempt template extraction from mockups
      session_id = null            // Resume existing session
    } = requestBody

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    console.log(`🚀 Starting comprehensive catalog scraping...`)
    console.log(`   Mode: ${dry_run ? 'DRY RUN' : 'FULL SCRAPE'}`)
    console.log(`   Deep Analysis: ${deep_analysis}`)
    console.log(`   Template Extraction: ${extract_templates}`)

    // Create or resume scraping session
    const scrapingSession: ScrapingSession = session_id 
      ? await resumeSession(supabase, session_id)
      : await createSession(supabase, requestBody)

    console.log(`📊 Session: ${scrapingSession.session_id}`)

    // Get all blueprints from Printify catalog
    console.log('📋 Fetching complete Printify catalog...')
    const allBlueprints = await getAllBlueprints(supabase)
    
    if (!allBlueprints || allBlueprints.length === 0) {
      throw new Error('Failed to fetch Printify catalog blueprints')
    }

    console.log(`✅ Found ${allBlueprints.length} total blueprints`)
    scrapingSession.total_blueprints = allBlueprints.length

    // Process blueprints in batches for comprehensive analysis
    const comprehensiveProducts: ComprehensiveProductData[] = []
    const processingErrors: any[] = []
    const blueprintsToProcess = allBlueprints.slice(start_offset, start_offset + batch_size)

    console.log(`🔍 Processing ${blueprintsToProcess.length} blueprints (offset: ${start_offset})...`)

    for (let i = 0; i < blueprintsToProcess.length; i++) {
      const blueprint = blueprintsToProcess[i]
      scrapingSession.current_phase = `Processing blueprint ${start_offset + i + 1}/${allBlueprints.length}: ${blueprint.title}`
      
      try {
        console.log(`\n📦 [${i + 1}/${blueprintsToProcess.length}] ${blueprint.title}`)
        
        // Comprehensive analysis of this blueprint
        const productData = await analyzeBlueprint(
          supabase, 
          blueprint, 
          {
            deep_analysis,
            extract_templates,
            include_variants: true,
            include_mockups: true,
            analyze_print_areas: true
          }
        )

        if (productData) {
          comprehensiveProducts.push(productData)
          scrapingSession.success_count++
          console.log(`   ✅ Success: ${productData.total_variants} variants, ${productData.surface_types.length} surfaces`)
        } else {
          scrapingSession.error_count++
          console.log(`   ❌ Failed to analyze blueprint`)
        }

        scrapingSession.processed_count++

        // Update session progress every 10 products
        if ((i + 1) % 10 === 0) {
          await updateSessionProgress(supabase, scrapingSession)
        }

      } catch (error) {
        console.error(`❌ Error processing blueprint ${blueprint.id}:`, error.message)
        processingErrors.push({
          blueprint_id: blueprint.id,
          title: blueprint.title,
          error: error.message,
          timestamp: new Date().toISOString()
        })
        scrapingSession.error_count++
      }
    }

    // Save comprehensive data to database (unless dry run)
    if (!dry_run && comprehensiveProducts.length > 0) {
      console.log(`\n💾 Saving ${comprehensiveProducts.length} comprehensive product records...`)
      
      try {
        // Save to enhanced catalog table
        await saveComprehensiveData(supabase, comprehensiveProducts)
        console.log('✅ Comprehensive data saved successfully')
      } catch (saveError) {
        console.error('❌ Error saving comprehensive data:', saveError)
        throw saveError
      }
    }

    // Update final session status
    scrapingSession.current_phase = 'Completed'
    await updateSessionProgress(supabase, scrapingSession)

    // Generate comprehensive analysis report
    const analysisReport = generateAnalysisReport(comprehensiveProducts, processingErrors, scrapingSession)

    console.log(`\n🎉 Comprehensive scraping completed!`)
    console.log(`   Products analyzed: ${comprehensiveProducts.length}`)
    console.log(`   Errors encountered: ${processingErrors.length}`)
    console.log(`   Session: ${scrapingSession.session_id}`)

    return new Response(JSON.stringify({
      success: true,
      session: scrapingSession,
      products_analyzed: comprehensiveProducts.length,
      errors_count: processingErrors.length,
      comprehensive_data: dry_run ? comprehensiveProducts : 'saved_to_database',
      processing_errors: processingErrors,
      analysis_report: analysisReport,
      next_batch_offset: start_offset + batch_size,
      has_more_batches: start_offset + batch_size < allBlueprints.length,
      completion_status: {
        total_progress: `${start_offset + batch_size}/${allBlueprints.length}`,
        percentage: Math.round(((start_offset + batch_size) / allBlueprints.length) * 100)
      }
    }), {
      status: 200,
      headers: { 
        ...corsHeaders, 
        'Content-Type': 'application/json'
      }
    })

  } catch (error) {
    console.error('💥 Comprehensive scraping failed:', error)
    
    return new Response(JSON.stringify({
      success: false,
      error: 'Comprehensive catalog scraping failed',
      details: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})

// Get all blueprints from Printify catalog
async function getAllBlueprints(supabase: any): Promise<any[]> {
  const PROXY_URL = `${Deno.env.get('SUPABASE_URL')}/functions/v1/printify-proxy`
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

  try {
    const response = await fetch(PROXY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      },
      body: JSON.stringify({
        endpoint: '/catalog/blueprints.json',
        method: 'GET',
        params: {}
      }),
      signal: AbortSignal.timeout(60000) // 60 second timeout for full catalog
    })

    const result = await response.json()
    
    if (!result.success) {
      throw new Error(`Printify API error: ${result.error}`)
    }

    const blueprintsData = result.data
    return Array.isArray(blueprintsData) ? blueprintsData : (blueprintsData.data || [])
    
  } catch (error) {
    console.error('Failed to fetch all blueprints:', error)
    throw error
  }
}

// Comprehensive analysis of a single blueprint
async function analyzeBlueprint(
  supabase: any, 
  blueprint: any, 
  options: any
): Promise<ComprehensiveProductData | null> {
  const PROXY_URL = `${Deno.env.get('SUPABASE_URL')}/functions/v1/printify-proxy`
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

  try {
    // Get print providers
    const providersResponse = await fetch(PROXY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey
      },
      body: JSON.stringify({
        endpoint: `/catalog/blueprints/${blueprint.id}/print_providers.json`,
        method: 'GET',
        params: {}
      }),
      signal: AbortSignal.timeout(30000)
    })

    const providersResult = await providersResponse.json()
    
    if (!providersResult.success) {
      console.warn(`   ⚠️ No providers for ${blueprint.title}`)
      return null
    }

    const providers = Array.isArray(providersResult.data) ? providersResult.data : (providersResult.data.data || [])
    
    if (providers.length === 0) {
      return null
    }

    // Use first available provider for detailed analysis
    const primaryProvider = providers[0]
    
    // Get comprehensive variant data
    let variants: any[] = []
    let printAreas: any[] = []
    
    if (options.deep_analysis) {
      try {
        const variantsResponse = await fetch(PROXY_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseKey}`,
            'apikey': supabaseKey
          },
          body: JSON.stringify({
            endpoint: `/catalog/blueprints/${blueprint.id}/print_providers/${primaryProvider.id}/variants.json`,
            method: 'GET',
            params: {}
          }),
          signal: AbortSignal.timeout(30000)
        })

        const variantsResult = await variantsResponse.json()
        
        if (variantsResult.success) {
          const variantsData = variantsResult.data
          variants = Array.isArray(variantsData) ? variantsData : (variantsData.variants || [])
          printAreas = extractComprehensivePrintAreas(variants, variantsData.print_areas)
        }
      } catch (variantError) {
        console.warn(`   ⚠️ Could not get variants for ${blueprint.title}:`, variantError.message)
      }
    }

    // Extract comprehensive product data
    const comprehensiveData: ComprehensiveProductData = {
      printify_id: blueprint.id,
      blueprint_id: blueprint.id,
      title: blueprint.title,
      description: blueprint.description || '',
      brand: blueprint.brand || 'Unknown',
      model: blueprint.model || 'Unknown',
      
      // Rich metadata
      tags: blueprint.tags || [],
      category_hints: extractCategoryHints(blueprint),
      supplier_info: {
        primary_provider: primaryProvider,
        all_providers: providers,
        provider_count: providers.length
      },
      
      // Variant analysis
      variants: variants,
      total_variants: variants.length,
      size_options: extractSizeOptions(variants),
      color_options: extractColorOptions(variants),
      material_info: extractMaterialInfo(blueprint, variants),
      
      // Print area analysis
      print_areas: printAreas,
      surface_types: extractSurfaceTypes(printAreas),
      print_dimensions: analyzePrintDimensions(printAreas),
      coordinate_system: analyzeCoordinateSystem(printAreas),
      
      // Visual data
      images: blueprint.images || [],
      mockup_urls: extractMockupUrls(blueprint, variants),
      template_extraction_candidates: options.extract_templates 
        ? identifyTemplateExtractionCandidates(blueprint, variants)
        : [],
      
      // Analysis metadata
      analysis_timestamp: new Date().toISOString(),
      complexity_score: calculateComplexityScore(blueprint, variants, printAreas),
      bucketing_hints: generateBucketingHints(blueprint, variants, printAreas)
    }

    return comprehensiveData

  } catch (error) {
    console.error(`Error in comprehensive blueprint analysis:`, error)
    return null
  }
}

// Helper functions for comprehensive analysis
function extractCategoryHints(blueprint: any): string[] {
  const hints: string[] = []
  const title = (blueprint.title || '').toLowerCase()
  const description = (blueprint.description || '').toLowerCase()
  const tags = (blueprint.tags || []).join(' ').toLowerCase()
  const text = `${title} ${description} ${tags}`

  // Extract category hints from text analysis
  const categoryKeywords = {
    'apparel': ['shirt', 'tee', 'hoodie', 'sweatshirt', 'tank', 'sleeve'],
    'drinkware': ['mug', 'cup', 'tumbler', 'bottle', 'glass'],
    'accessories': ['phone', 'case', 'cover', 'bag', 'tote', 'backpack'],
    'prints': ['poster', 'print', 'canvas', 'wall', 'art'],
    'stationery': ['notebook', 'journal', 'pad', 'book'],
    'home': ['pillow', 'cushion', 'blanket', 'mat']
  }

  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some(keyword => text.includes(keyword))) {
      hints.push(category)
    }
  }

  return hints
}

function extractSizeOptions(variants: any[]): string[] {
  const sizes = new Set<string>()
  variants.forEach(variant => {
    if (variant.attributes) {
      variant.attributes.forEach((attr: any) => {
        if (attr.name?.toLowerCase().includes('size')) {
          sizes.add(attr.value)
        }
      })
    }
  })
  return Array.from(sizes)
}

function extractColorOptions(variants: any[]): string[] {
  const colors = new Set<string>()
  variants.forEach(variant => {
    if (variant.attributes) {
      variant.attributes.forEach((attr: any) => {
        if (attr.name?.toLowerCase().includes('color')) {
          colors.add(attr.value)
        }
      })
    }
  })
  return Array.from(colors)
}

function extractMaterialInfo(blueprint: any, variants: any[]): string {
  // Extract material information from blueprint or variants
  const title = blueprint.title || ''
  const description = blueprint.description || ''
  
  const materials = []
  if (title.includes('Cotton')) materials.push('Cotton')
  if (title.includes('Polyester')) materials.push('Polyester')
  if (title.includes('Blend')) materials.push('Blend')
  if (description.includes('ceramic')) materials.push('Ceramic')
  if (description.includes('canvas')) materials.push('Canvas')
  
  return materials.join(', ') || 'Unknown'
}

function extractComprehensivePrintAreas(variants: any[], fallbackPrintAreas: any[] = []): any[] {
  const printAreas: any[] = []
  const surfaceMap = new Map<string, any>()

  // Process variant placeholders comprehensively
  variants.forEach(variant => {
    if (variant.placeholders && Array.isArray(variant.placeholders)) {
      variant.placeholders.forEach(placeholder => {
        const position = placeholder.position || 'front'
        
        if (!surfaceMap.has(position)) {
          surfaceMap.set(position, {
            position,
            variant_ids: [],
            coordinates: {
              x: placeholder.x || 0.5,
              y: placeholder.y || 0.5,
              width: placeholder.width || 200,
              height: placeholder.height || 200,
              scale: placeholder.scale || 1.0,
              angle: placeholder.angle || 0
            },
            type: placeholder.type || 'image',
            source: 'comprehensive_analysis'
          })
        }
        
        const area = surfaceMap.get(position)
        if (!area.variant_ids.includes(variant.id)) {
          area.variant_ids.push(variant.id)
        }
      })
    }
  })

  return Array.from(surfaceMap.values())
}

function extractSurfaceTypes(printAreas: any[]): string[] {
  return Array.from(new Set(printAreas.map(area => area.position)))
}

function analyzePrintDimensions(printAreas: any[]): any {
  if (printAreas.length === 0) return {}

  const dimensions = printAreas.map(area => area.coordinates)
  
  return {
    width_range: {
      min: Math.min(...dimensions.map(d => d.width)),
      max: Math.max(...dimensions.map(d => d.width)),
      avg: dimensions.reduce((sum, d) => sum + d.width, 0) / dimensions.length
    },
    height_range: {
      min: Math.min(...dimensions.map(d => d.height)),
      max: Math.max(...dimensions.map(d => d.height)),
      avg: dimensions.reduce((sum, d) => sum + d.height, 0) / dimensions.length
    },
    aspect_ratios: dimensions.map(d => d.width / d.height)
  }
}

function analyzeCoordinateSystem(printAreas: any[]): any {
  return {
    coordinate_type: 'printify_normalized', // 0-1 system with 0.5,0.5 center
    origin: 'center',
    scale_factor: 'normalized',
    surfaces_analyzed: printAreas.length
  }
}

function extractMockupUrls(blueprint: any, variants: any[]): string[] {
  const urls: string[] = []
  
  // Blueprint images
  if (blueprint.images) {
    urls.push(...blueprint.images)
  }
  
  // Variant images
  variants.forEach(variant => {
    if (variant.mockup_images) {
      urls.push(...variant.mockup_images)
    }
  })
  
  return Array.from(new Set(urls))
}

function identifyTemplateExtractionCandidates(blueprint: any, variants: any[]): string[] {
  // Identify which images are good candidates for template extraction
  const candidates: string[] = []
  
  // Look for clean mockup images that could be used for template extraction
  if (blueprint.images) {
    blueprint.images.forEach((img: string) => {
      if (img.includes('mockup') || img.includes('template')) {
        candidates.push(img)
      }
    })
  }
  
  return candidates
}

function calculateComplexityScore(blueprint: any, variants: any[], printAreas: any[]): number {
  let score = 1 // Base complexity
  
  // Variant complexity
  score += Math.min(variants.length / 10, 2) // Max +2 for variants
  
  // Surface complexity
  score += printAreas.length * 0.5 // +0.5 per surface
  
  // Title complexity (longer titles often indicate more complex products)
  score += Math.min((blueprint.title?.length || 0) / 20, 1)
  
  return Math.round(score * 10) / 10 // Round to 1 decimal
}

function generateBucketingHints(blueprint: any, variants: any[], printAreas: any[]): any {
  return {
    suggested_primary_category: extractPrimaryCategory(blueprint),
    fit_indicators: extractFitIndicators(blueprint.title || ''),
    gender_indicators: extractGenderIndicators(blueprint.title || ''),
    style_indicators: extractStyleIndicators(blueprint.title || ''),
    surface_count: printAreas.length,
    variant_complexity: variants.length > 20 ? 'high' : variants.length > 5 ? 'medium' : 'low'
  }
}

function extractPrimaryCategory(blueprint: any): string {
  const title = (blueprint.title || '').toLowerCase()
  
  if (title.includes('shirt') || title.includes('tee')) return 'tshirt'
  if (title.includes('hoodie') || title.includes('sweatshirt')) return 'hoodie'
  if (title.includes('mug') || title.includes('cup')) return 'mug'
  if (title.includes('phone') || title.includes('case')) return 'phone_case'
  if (title.includes('bag') || title.includes('tote')) return 'bag'
  if (title.includes('poster') || title.includes('print')) return 'poster'
  
  return 'other'
}

function extractFitIndicators(title: string): string[] {
  const indicators: string[] = []
  const lowerTitle = title.toLowerCase()
  
  if (lowerTitle.includes('slim')) indicators.push('slim')
  if (lowerTitle.includes('regular')) indicators.push('regular')
  if (lowerTitle.includes('relaxed')) indicators.push('relaxed')
  if (lowerTitle.includes('fitted')) indicators.push('fitted')
  if (lowerTitle.includes('oversized')) indicators.push('oversized')
  
  return indicators
}

function extractGenderIndicators(title: string): string[] {
  const indicators: string[] = []
  const lowerTitle = title.toLowerCase()
  
  if (lowerTitle.includes("men's") || lowerTitle.includes('mens')) indicators.push('men')
  if (lowerTitle.includes("women's") || lowerTitle.includes('womens')) indicators.push('women')
  if (lowerTitle.includes('unisex')) indicators.push('unisex')
  if (lowerTitle.includes('kids') || lowerTitle.includes('children')) indicators.push('kids')
  
  return indicators
}

function extractStyleIndicators(title: string): string[] {
  const indicators: string[] = []
  const lowerTitle = title.toLowerCase()
  
  if (lowerTitle.includes('v-neck')) indicators.push('v-neck')
  if (lowerTitle.includes('crew')) indicators.push('crew-neck')
  if (lowerTitle.includes('tank')) indicators.push('tank')
  if (lowerTitle.includes('long sleeve')) indicators.push('long-sleeve')
  if (lowerTitle.includes('zip')) indicators.push('zip')
  
  return indicators
}

// Session management functions
async function createSession(supabase: any, params: any): Promise<ScrapingSession> {
  const sessionId = `scrape_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  return {
    session_id: sessionId,
    start_time: new Date().toISOString(),
    total_blueprints: 0,
    processed_count: 0,
    success_count: 0,
    error_count: 0,
    current_phase: 'Initializing'
  }
}

async function resumeSession(supabase: any, sessionId: string): Promise<ScrapingSession> {
  // In a real implementation, this would load session from database
  return {
    session_id: sessionId,
    start_time: new Date().toISOString(),
    total_blueprints: 0,
    processed_count: 0,
    success_count: 0,
    error_count: 0,
    current_phase: 'Resumed'
  }
}

async function updateSessionProgress(supabase: any, session: ScrapingSession): Promise<void> {
  // In a real implementation, this would save session progress to database
  console.log(`📊 Session Progress: ${session.processed_count} processed, ${session.success_count} success, ${session.error_count} errors`)
}

async function saveComprehensiveData(supabase: any, products: ComprehensiveProductData[]): Promise<void> {
  // Save to enhanced catalog table with all comprehensive data
  for (const product of products) {
    const { error } = await supabase
      .from('printify_product_cache')
      .upsert({
        printify_id: product.printify_id,
        blueprint_id: product.blueprint_id,
        title: product.title,
        brand: product.brand,
        model: product.model,
        description: product.description,
        variants: product.variants,
        print_areas: product.print_areas,
        images: product.images,
        tags: product.tags,
        base_price: product.variants.length > 0 ? 
          Math.min(...product.variants.map(v => v.price || 0)) / 100 : 19.99,
        cached_at: new Date().toISOString(),
        category: product.bucketing_hints.suggested_primary_category,
        is_available: true,
        
        // Enhanced fields for comprehensive analysis
        comprehensive_data: {
          category_hints: product.category_hints,
          supplier_info: product.supplier_info,
          size_options: product.size_options,
          color_options: product.color_options,
          material_info: product.material_info,
          surface_types: product.surface_types,
          print_dimensions: product.print_dimensions,
          mockup_urls: product.mockup_urls,
          complexity_score: product.complexity_score,
          bucketing_hints: product.bucketing_hints,
          analysis_timestamp: product.analysis_timestamp
        }
      }, {
        onConflict: 'printify_id'
      })
    
    if (error) {
      console.warn(`⚠️ Failed to save comprehensive data for product ${product.printify_id}:`, error.message)
    }
  }
}

function generateAnalysisReport(
  products: ComprehensiveProductData[], 
  errors: any[], 
  session: ScrapingSession
): any {
  const categoryCounts = products.reduce((acc, product) => {
    const category = product.bucketing_hints.suggested_primary_category
    acc[category] = (acc[category] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const surfaceCounts = products.reduce((acc, product) => {
    product.surface_types.forEach(surface => {
      acc[surface] = (acc[surface] || 0) + 1
    })
    return acc
  }, {} as Record<string, number>)

  return {
    session_summary: session,
    total_products_analyzed: products.length,
    total_errors: errors.length,
    category_distribution: categoryCounts,
    surface_type_distribution: surfaceCounts,
    complexity_stats: {
      avg_complexity: products.reduce((sum, p) => sum + p.complexity_score, 0) / products.length,
      max_complexity: Math.max(...products.map(p => p.complexity_score)),
      min_complexity: Math.min(...products.map(p => p.complexity_score))
    },
    variant_stats: {
      total_variants: products.reduce((sum, p) => sum + p.total_variants, 0),
      avg_variants_per_product: products.reduce((sum, p) => sum + p.total_variants, 0) / products.length
    },
    bucketing_readiness: {
      products_with_hints: products.filter(p => p.bucketing_hints).length,
      categories_identified: Object.keys(categoryCounts).length,
      ready_for_bucketing: products.filter(p => p.bucketing_hints.suggested_primary_category !== 'other').length
    }
  }
}
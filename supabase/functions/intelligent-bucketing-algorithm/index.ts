// Intelligent Bucketing Algorithm - One-time analysis to create product buckets
// Reads comprehensive catalog data and creates highly specific product buckets
// Designed for thoroughness and accuracy, not performance

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
}

interface ProductForBucketing {
  printify_id: number
  title: string
  brand: string
  model: string
  tags: string[]
  comprehensive_data: any
  category_hints: string[]
  bucketing_hints: any
}

interface BucketDefinition {
  bucket_id: string
  bucket_name: string
  description: string
  primary_category: string
  subcategory?: string
  fit_type?: string
  gender_target?: string
  template_category: string
  criteria: BucketingCriteria
  products: number[]
  sample_products: string[]
  confidence_scores: number[]
}

interface BucketingCriteria {
  title_patterns: string[]
  brand_patterns?: string[]
  tag_requirements?: string[]
  surface_requirements?: string[]
  size_requirements?: string[]
  material_requirements?: string[]
  exclusions?: string[]
}

interface BucketingAnalysis {
  run_id: string
  total_products: number
  buckets_created: number
  categorized_products: number
  uncategorized_products: number
  confidence_distribution: any
  manual_review_required: string[]
  bucket_definitions: BucketDefinition[]
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const requestBody = await req.json().catch(() => ({}))
    const {
      run_name = `bucketing_run_${Date.now()}`,
      min_products_per_bucket = 3,      // Minimum products to create a bucket
      max_buckets = 200,                // Maximum total buckets
      confidence_threshold = 0.7,       // Minimum confidence for auto-bucketing
      create_rare_buckets = true,       // Create buckets for rare products
      manual_review_threshold = 0.6,    // Products below this need manual review
      dry_run = false                   // Just analyze, don't save
    } = requestBody

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    console.log(`🧠 Starting intelligent bucketing analysis...`)
    console.log(`   Run: ${run_name}`)
    console.log(`   Min products per bucket: ${min_products_per_bucket}`)
    console.log(`   Max buckets: ${max_buckets}`)
    console.log(`   Confidence threshold: ${confidence_threshold}`)

    // Load comprehensive product data
    console.log('📊 Loading comprehensive product data...')
    const { data: products, error: loadError } = await supabase
      .from('printify_product_cache')
      .select('*')
      .not('comprehensive_data', 'is', null)

    if (loadError) {
      throw new Error(`Failed to load product data: ${loadError.message}`)
    }

    if (!products || products.length === 0) {
      throw new Error('No comprehensive product data found. Run comprehensive-catalog-scraper first.')
    }

    console.log(`✅ Loaded ${products.length} products with comprehensive data`)

    // Transform data for bucketing analysis
    const productsForBucketing: ProductForBucketing[] = products.map(product => ({
      printify_id: product.printify_id,
      title: product.title,
      brand: product.brand,
      model: product.model,
      tags: product.tags || [],
      comprehensive_data: product.comprehensive_data || {},
      category_hints: product.comprehensive_data?.category_hints || [],
      bucketing_hints: product.comprehensive_data?.bucketing_hints || {}
    }))

    // Perform intelligent bucketing analysis
    console.log('🔍 Performing intelligent bucketing analysis...')
    const bucketingAnalysis = await performBucketingAnalysis(
      productsForBucketing,
      {
        min_products_per_bucket,
        max_buckets,
        confidence_threshold,
        create_rare_buckets,
        manual_review_threshold
      }
    )

    console.log(`✅ Bucketing analysis complete!`)
    console.log(`   Buckets created: ${bucketingAnalysis.buckets_created}`)
    console.log(`   Products categorized: ${bucketingAnalysis.categorized_products}`)
    console.log(`   Manual review required: ${bucketingAnalysis.manual_review_required.length}`)

    // Save bucketing results to database (unless dry run)
    if (!dry_run) {
      console.log('💾 Saving bucketing results to database...')
      await saveBucketingResults(supabase, bucketingAnalysis, run_name)
      console.log('✅ Bucketing results saved successfully')
    }

    // Generate detailed report
    const detailedReport = generateDetailedReport(bucketingAnalysis)

    return new Response(JSON.stringify({
      success: true,
      analysis: bucketingAnalysis,
      detailed_report: detailedReport,
      saved_to_database: !dry_run,
      next_steps: generateNextSteps(bucketingAnalysis)
    }), {
      status: 200,
      headers: { 
        ...corsHeaders, 
        'Content-Type': 'application/json'
      }
    })

  } catch (error) {
    console.error('💥 Intelligent bucketing failed:', error)
    
    return new Response(JSON.stringify({
      success: false,
      error: 'Intelligent bucketing analysis failed',
      details: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})

async function performBucketingAnalysis(
  products: ProductForBucketing[],
  options: any
): Promise<BucketingAnalysis> {
  const runId = `run_${Date.now()}`
  const buckets: BucketDefinition[] = []
  const categorizedProducts = new Set<number>()
  const manualReviewRequired: string[] = []

  console.log('🔍 Phase 1: Primary category analysis...')
  
  // Phase 1: Group by primary categories
  const primaryCategories = groupByPrimaryCategory(products)
  
  console.log(`   Found ${Object.keys(primaryCategories).length} primary categories`)
  Object.entries(primaryCategories).forEach(([category, productList]) => {
    console.log(`   ${category}: ${productList.length} products`)
  })

  // Phase 2: Create detailed buckets for each primary category
  console.log('🔍 Phase 2: Creating detailed buckets...')
  
  for (const [primaryCategory, categoryProducts] of Object.entries(primaryCategories)) {
    console.log(`\n🗂️  Analyzing ${primaryCategory} (${categoryProducts.length} products)...`)
    
    const categoryBuckets = await createCategoryBuckets(
      primaryCategory,
      categoryProducts,
      options
    )
    
    buckets.push(...categoryBuckets)
    
    // Track categorized products
    categoryBuckets.forEach(bucket => {
      bucket.products.forEach(productId => categorizedProducts.add(productId))
    })
    
    console.log(`   Created ${categoryBuckets.length} buckets for ${primaryCategory}`)
  }

  // Phase 3: Handle uncategorized products
  console.log('🔍 Phase 3: Handling uncategorized products...')
  
  const uncategorizedProducts = products.filter(p => !categorizedProducts.has(p.printify_id))
  
  if (uncategorizedProducts.length > 0) {
    console.log(`   Found ${uncategorizedProducts.length} uncategorized products`)
    
    // Create generic buckets for uncategorized products
    const genericBuckets = createGenericBuckets(uncategorizedProducts, options)
    buckets.push(...genericBuckets)
    
    // Add low-confidence products to manual review
    uncategorizedProducts.forEach(product => {
      manualReviewRequired.push(`${product.title} (ID: ${product.printify_id}) - No clear category`)
    })
  }

  // Phase 4: Calculate confidence scores and finalize
  console.log('🔍 Phase 4: Calculating confidence scores...')
  
  const finalBuckets = buckets.filter(bucket => bucket.products.length >= options.min_products_per_bucket)
  
  // Recalculate stats after filtering
  const finalCategorizedProducts = new Set<number>()
  finalBuckets.forEach(bucket => {
    bucket.products.forEach(productId => finalCategorizedProducts.add(productId))
  })

  const confidenceDistribution = calculateConfidenceDistribution(finalBuckets)

  return {
    run_id: runId,
    total_products: products.length,
    buckets_created: finalBuckets.length,
    categorized_products: finalCategorizedProducts.size,
    uncategorized_products: products.length - finalCategorizedProducts.size,
    confidence_distribution: confidenceDistribution,
    manual_review_required: manualReviewRequired,
    bucket_definitions: finalBuckets
  }
}

function groupByPrimaryCategory(products: ProductForBucketing[]): Record<string, ProductForBucketing[]> {
  const categories: Record<string, ProductForBucketing[]> = {}

  products.forEach(product => {
    let primaryCategory = 'other'
    
    // Use bucketing hints if available
    if (product.bucketing_hints?.suggested_primary_category) {
      primaryCategory = product.bucketing_hints.suggested_primary_category
    } else {
      // Fallback to title analysis
      primaryCategory = categorizeTitleAnalysis(product.title)
    }

    if (!categories[primaryCategory]) {
      categories[primaryCategory] = []
    }
    
    categories[primaryCategory].push(product)
  })

  return categories
}

function categorizeTitleAnalysis(title: string): string {
  const lowerTitle = title.toLowerCase()
  
  if (lowerTitle.includes('shirt') || lowerTitle.includes('tee')) return 'tshirt'
  if (lowerTitle.includes('hoodie') || lowerTitle.includes('sweatshirt')) return 'hoodie'
  if (lowerTitle.includes('mug') || lowerTitle.includes('cup')) return 'mug'
  if (lowerTitle.includes('phone') || lowerTitle.includes('case')) return 'phone_case'
  if (lowerTitle.includes('bag') || lowerTitle.includes('tote')) return 'bag'
  if (lowerTitle.includes('poster') || lowerTitle.includes('print')) return 'poster'
  
  return 'other'
}

async function createCategoryBuckets(
  primaryCategory: string,
  products: ProductForBucketing[],
  options: any
): Promise<BucketDefinition[]> {
  const buckets: BucketDefinition[] = []

  switch (primaryCategory) {
    case 'tshirt':
      buckets.push(...createTShirtBuckets(products, options))
      break
    case 'hoodie':
      buckets.push(...createHoodieBuckets(products, options))
      break
    case 'mug':
      buckets.push(...createMugBuckets(products, options))
      break
    case 'phone_case':
      buckets.push(...createPhoneCaseBuckets(products, options))
      break
    case 'bag':
      buckets.push(...createBagBuckets(products, options))
      break
    case 'poster':
      buckets.push(...createPosterBuckets(products, options))
      break
    default:
      buckets.push(...createGenericBuckets(products, options))
  }

  return buckets
}

function createTShirtBuckets(products: ProductForBucketing[], options: any): BucketDefinition[] {
  const buckets: BucketDefinition[] = []
  
  // Group by style and fit
  const styleGroups = {
    'vneck_women': products.filter(p => 
      p.title.toLowerCase().includes('v-neck') && 
      (p.title.toLowerCase().includes('women') || p.title.toLowerCase().includes('ladies'))
    ),
    'vneck_men': products.filter(p => 
      p.title.toLowerCase().includes('v-neck') && 
      p.title.toLowerCase().includes('men')
    ),
    'crew_women': products.filter(p => 
      (p.title.toLowerCase().includes('crew') || (!p.title.toLowerCase().includes('v-neck'))) && 
      (p.title.toLowerCase().includes('women') || p.title.toLowerCase().includes('ladies'))
    ),
    'crew_men': products.filter(p => 
      (p.title.toLowerCase().includes('crew') || (!p.title.toLowerCase().includes('v-neck'))) && 
      p.title.toLowerCase().includes('men')
    ),
    'tank_women': products.filter(p => 
      p.title.toLowerCase().includes('tank') && 
      (p.title.toLowerCase().includes('women') || p.title.toLowerCase().includes('ladies'))
    ),
    'tank_men': products.filter(p => 
      p.title.toLowerCase().includes('tank') && 
      p.title.toLowerCase().includes('men')
    ),
    'unisex': products.filter(p => 
      p.title.toLowerCase().includes('unisex') || 
      (!p.title.toLowerCase().includes('men') && !p.title.toLowerCase().includes('women'))
    )
  }

  // Create buckets for groups with enough products
  Object.entries(styleGroups).forEach(([style, groupProducts]) => {
    if (groupProducts.length >= options.min_products_per_bucket) {
      // Further subdivide by brand if there are many products
      if (groupProducts.length > 10) {
        const brandGroups = groupByBrand(groupProducts)
        Object.entries(brandGroups).forEach(([brand, brandProducts]) => {
          if (brandProducts.length >= options.min_products_per_bucket) {
            buckets.push(createBucketDefinition(
              `tshirt_${style}_${brand.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
              `T-Shirt ${style} ${brand}`,
              `T-shirt with ${style} style from ${brand}`,
              'tshirt',
              style,
              extractFitType(brandProducts),
              extractGenderTarget(style),
              'tshirts',
              brandProducts
            ))
          }
        })
      } else {
        buckets.push(createBucketDefinition(
          `tshirt_${style}`,
          `T-Shirt ${style}`,
          `T-shirt with ${style} style`,
          'tshirt',
          style,
          extractFitType(groupProducts),
          extractGenderTarget(style),
          'tshirts',
          groupProducts
        ))
      }
    }
  })

  return buckets
}

function createHoodieBuckets(products: ProductForBucketing[], options: any): BucketDefinition[] {
  const buckets: BucketDefinition[] = []
  
  const styleGroups = {
    'pullover_unisex': products.filter(p => 
      !p.title.toLowerCase().includes('zip') && 
      (p.title.toLowerCase().includes('unisex') || 
       (!p.title.toLowerCase().includes('men') && !p.title.toLowerCase().includes('women')))
    ),
    'zip_unisex': products.filter(p => 
      p.title.toLowerCase().includes('zip') &&
      (p.title.toLowerCase().includes('unisex') || 
       (!p.title.toLowerCase().includes('men') && !p.title.toLowerCase().includes('women')))
    ),
    'pullover_men': products.filter(p => 
      !p.title.toLowerCase().includes('zip') && 
      p.title.toLowerCase().includes('men')
    ),
    'pullover_women': products.filter(p => 
      !p.title.toLowerCase().includes('zip') && 
      (p.title.toLowerCase().includes('women') || p.title.toLowerCase().includes('ladies'))
    )
  }

  Object.entries(styleGroups).forEach(([style, groupProducts]) => {
    if (groupProducts.length >= options.min_products_per_bucket) {
      buckets.push(createBucketDefinition(
        `hoodie_${style}`,
        `Hoodie ${style}`,
        `Hoodie with ${style} style`,
        'hoodie',
        style,
        'regular',
        extractGenderTarget(style),
        'hoodies',
        groupProducts
      ))
    }
  })

  return buckets
}

function createMugBuckets(products: ProductForBucketing[], options: any): BucketDefinition[] {
  const buckets: BucketDefinition[] = []
  
  const sizeGroups = {
    'standard_11oz': products.filter(p => 
      p.title.toLowerCase().includes('11') || 
      (!p.title.toLowerCase().includes('15') && !p.title.toLowerCase().includes('travel'))
    ),
    'large_15oz': products.filter(p => 
      p.title.toLowerCase().includes('15')
    ),
    'travel': products.filter(p => 
      p.title.toLowerCase().includes('travel') || 
      p.title.toLowerCase().includes('tumbler')
    ),
    'color_changing': products.filter(p => 
      p.title.toLowerCase().includes('color changing') || 
      p.title.toLowerCase().includes('magic')
    )
  }

  Object.entries(sizeGroups).forEach(([size, groupProducts]) => {
    if (groupProducts.length >= options.min_products_per_bucket) {
      buckets.push(createBucketDefinition(
        `mug_${size}`,
        `Mug ${size}`,
        `Mug ${size} style`,
        'mug',
        size,
        undefined,
        'unisex',
        'mugs',
        groupProducts
      ))
    }
  })

  return buckets
}

function createPhoneCaseBuckets(products: ProductForBucketing[], options: any): BucketDefinition[] {
  const buckets: BucketDefinition[] = []
  
  // Group by phone model
  const phoneModels = extractPhoneModels(products)
  
  Object.entries(phoneModels).forEach(([model, groupProducts]) => {
    if (groupProducts.length >= options.min_products_per_bucket) {
      buckets.push(createBucketDefinition(
        `phone_case_${model.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
        `Phone Case ${model}`,
        `Phone case for ${model}`,
        'phone_case',
        model,
        undefined,
        'unisex',
        'phone-cases',
        groupProducts
      ))
    }
  })

  return buckets
}

function createBagBuckets(products: ProductForBucketing[], options: any): BucketDefinition[] {
  const buckets: BucketDefinition[] = []
  
  const bagTypes = {
    'tote': products.filter(p => p.title.toLowerCase().includes('tote')),
    'backpack': products.filter(p => p.title.toLowerCase().includes('backpack')),
    'drawstring': products.filter(p => p.title.toLowerCase().includes('drawstring')),
    'messenger': products.filter(p => p.title.toLowerCase().includes('messenger'))
  }

  Object.entries(bagTypes).forEach(([type, groupProducts]) => {
    if (groupProducts.length >= options.min_products_per_bucket) {
      buckets.push(createBucketDefinition(
        `bag_${type}`,
        `Bag ${type}`,
        `${type} bag`,
        'bag',
        type,
        undefined,
        'unisex',
        'bags',
        groupProducts
      ))
    }
  })

  return buckets
}

function createPosterBuckets(products: ProductForBucketing[], options: any): BucketDefinition[] {
  const buckets: BucketDefinition[] = []
  
  const posterTypes = {
    'paper': products.filter(p => 
      p.title.toLowerCase().includes('paper') || 
      (!p.title.toLowerCase().includes('canvas') && !p.title.toLowerCase().includes('framed'))
    ),
    'canvas': products.filter(p => p.title.toLowerCase().includes('canvas')),
    'framed': products.filter(p => p.title.toLowerCase().includes('framed'))
  }

  Object.entries(posterTypes).forEach(([type, groupProducts]) => {
    if (groupProducts.length >= options.min_products_per_bucket) {
      buckets.push(createBucketDefinition(
        `poster_${type}`,
        `Poster ${type}`,
        `${type} poster`,
        'poster',
        type,
        undefined,
        'unisex',
        'posters',
        groupProducts
      ))
    }
  })

  return buckets
}

function createGenericBuckets(products: ProductForBucketing[], options: any): BucketDefinition[] {
  const buckets: BucketDefinition[] = []
  
  if (products.length >= options.min_products_per_bucket) {
    buckets.push(createBucketDefinition(
      'other_products',
      'Other Products',
      'Miscellaneous products that don\'t fit standard categories',
      'other',
      undefined,
      undefined,
      'unisex',
      'generic',
      products
    ))
  }

  return buckets
}

function createBucketDefinition(
  bucketId: string,
  bucketName: string,
  description: string,
  primaryCategory: string,
  subcategory: string | undefined,
  fitType: string | undefined,
  genderTarget: string | undefined,
  templateCategory: string,
  products: ProductForBucketing[]
): BucketDefinition {
  const productIds = products.map(p => p.printify_id)
  const sampleProducts = products.slice(0, 3).map(p => p.title)
  const confidenceScores = products.map(p => calculateProductConfidence(p, primaryCategory))

  return {
    bucket_id: bucketId,
    bucket_name: bucketName,
    description,
    primary_category: primaryCategory,
    subcategory,
    fit_type: fitType,
    gender_target: genderTarget,
    template_category: templateCategory,
    criteria: generateBucketingCriteria(products),
    products: productIds,
    sample_products: sampleProducts,
    confidence_scores: confidenceScores
  }
}

function generateBucketingCriteria(products: ProductForBucketing[]): BucketingCriteria {
  const titles = products.map(p => p.title.toLowerCase())
  const brands = products.map(p => p.brand.toLowerCase())
  const tags = products.flatMap(p => p.tags || [])

  return {
    title_patterns: extractCommonPatterns(titles),
    brand_patterns: Array.from(new Set(brands)),
    tag_requirements: extractCommonTags(tags),
    surface_requirements: extractSurfaceRequirements(products),
    exclusions: generateExclusions(titles)
  }
}

function extractCommonPatterns(titles: string[]): string[] {
  const patterns: string[] = []
  const words = titles.flatMap(title => title.split(' '))
  const wordCounts = words.reduce((acc, word) => {
    acc[word] = (acc[word] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  // Find words that appear in more than 50% of titles
  const threshold = Math.ceil(titles.length * 0.5)
  Object.entries(wordCounts).forEach(([word, count]) => {
    if (count >= threshold && word.length > 2) {
      patterns.push(word)
    }
  })

  return patterns
}

function extractCommonTags(tags: string[]): string[] {
  const tagCounts = tags.reduce((acc, tag) => {
    acc[tag] = (acc[tag] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const threshold = Math.ceil(tags.length * 0.3)
  return Object.entries(tagCounts)
    .filter(([_, count]) => count >= threshold)
    .map(([tag, _]) => tag)
}

function extractSurfaceRequirements(products: ProductForBucketing[]): string[] {
  const surfaces = new Set<string>()
  
  products.forEach(product => {
    const surfaceTypes = product.comprehensive_data?.surface_types || []
    surfaceTypes.forEach((surface: string) => surfaces.add(surface))
  })

  return Array.from(surfaces)
}

function generateExclusions(titles: string[]): string[] {
  // Generate exclusion patterns to prevent incorrect categorization
  const exclusions: string[] = []
  
  // Add common exclusion patterns based on the category
  if (titles.some(t => t.includes('shirt'))) {
    exclusions.push('mug', 'cup', 'phone', 'bag')
  }
  
  return exclusions
}

function groupByBrand(products: ProductForBucketing[]): Record<string, ProductForBucketing[]> {
  return products.reduce((acc, product) => {
    const brand = product.brand || 'Unknown'
    if (!acc[brand]) acc[brand] = []
    acc[brand].push(product)
    return acc
  }, {} as Record<string, ProductForBucketing[]>)
}

function extractFitType(products: ProductForBucketing[]): string | undefined {
  const fitTypes = products.map(p => {
    const title = p.title.toLowerCase()
    if (title.includes('slim')) return 'slim'
    if (title.includes('regular')) return 'regular'
    if (title.includes('relaxed')) return 'relaxed'
    if (title.includes('fitted')) return 'fitted'
    return 'regular'
  })

  // Return most common fit type
  const fitCounts = fitTypes.reduce((acc, fit) => {
    acc[fit] = (acc[fit] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return Object.entries(fitCounts)
    .sort(([_, a], [__, b]) => b - a)[0]?.[0]
}

function extractGenderTarget(style: string): string {
  if (style.includes('women') || style.includes('ladies')) return 'women'
  if (style.includes('men')) return 'men'
  return 'unisex'
}

function extractPhoneModels(products: ProductForBucketing[]): Record<string, ProductForBucketing[]> {
  const models: Record<string, ProductForBucketing[]> = {}
  
  products.forEach(product => {
    const title = product.title.toLowerCase()
    let model = 'generic'
    
    if (title.includes('iphone')) {
      if (title.includes('14')) model = 'iPhone 14'
      else if (title.includes('13')) model = 'iPhone 13'
      else if (title.includes('12')) model = 'iPhone 12'
      else if (title.includes('11')) model = 'iPhone 11'
      else model = 'iPhone'
    } else if (title.includes('samsung')) {
      if (title.includes('s23')) model = 'Samsung S23'
      else if (title.includes('s22')) model = 'Samsung S22'
      else model = 'Samsung'
    } else if (title.includes('pixel')) {
      model = 'Google Pixel'
    }
    
    if (!models[model]) models[model] = []
    models[model].push(product)
  })
  
  return models
}

function calculateProductConfidence(product: ProductForBucketing, category: string): number {
  let confidence = 0.5 // Base confidence
  
  // Title analysis
  const title = product.title.toLowerCase()
  if (title.includes(category.toLowerCase())) confidence += 0.3
  
  // Bucketing hints
  if (product.bucketing_hints?.suggested_primary_category === category) confidence += 0.2
  
  // Category hints
  if (product.category_hints?.includes(category)) confidence += 0.1
  
  // Comprehensive data quality
  if (product.comprehensive_data?.surface_types?.length > 0) confidence += 0.1
  if (product.comprehensive_data?.complexity_score > 2) confidence += 0.05
  
  return Math.min(confidence, 1.0)
}

function calculateConfidenceDistribution(buckets: BucketDefinition[]): any {
  const allScores = buckets.flatMap(bucket => bucket.confidence_scores)
  
  return {
    total_products: allScores.length,
    average_confidence: allScores.reduce((sum, score) => sum + score, 0) / allScores.length,
    high_confidence: allScores.filter(score => score > 0.8).length,
    medium_confidence: allScores.filter(score => score > 0.6 && score <= 0.8).length,
    low_confidence: allScores.filter(score => score <= 0.6).length,
    confidence_histogram: {
      '0.9-1.0': allScores.filter(s => s >= 0.9).length,
      '0.8-0.9': allScores.filter(s => s >= 0.8 && s < 0.9).length,
      '0.7-0.8': allScores.filter(s => s >= 0.7 && s < 0.8).length,
      '0.6-0.7': allScores.filter(s => s >= 0.6 && s < 0.7).length,
      '0.5-0.6': allScores.filter(s => s >= 0.5 && s < 0.6).length,
      '0.0-0.5': allScores.filter(s => s < 0.5).length
    }
  }
}

async function saveBucketingResults(
  supabase: any, 
  analysis: BucketingAnalysis, 
  runName: string
): Promise<void> {
  // Save analysis run record
  const { error: runError } = await supabase
    .from('bucketing_analysis_runs')
    .insert({
      run_name: runName,
      run_description: 'Intelligent bucketing algorithm analysis',
      total_products_analyzed: analysis.total_products,
      analysis_parameters: {
        algorithm_version: '1.0',
        timestamp: new Date().toISOString()
      },
      total_buckets_created: analysis.buckets_created,
      confidence_distribution: analysis.confidence_distribution,
      categorized_products: analysis.categorized_products,
      uncategorized_products: analysis.uncategorized_products,
      manual_review_required: analysis.manual_review_required.length
    })

  if (runError) {
    console.error('Failed to save analysis run:', runError)
    throw runError
  }

  // Save bucket definitions
  for (const bucket of analysis.bucket_definitions) {
    const { error: bucketError } = await supabase
      .from('bucket_definitions')
      .upsert({
        bucket_id: bucket.bucket_id,
        bucket_name: bucket.bucket_name,
        description: bucket.description,
        primary_category: bucket.primary_category,
        subcategory: bucket.subcategory,
        fit_type: bucket.fit_type,
        gender_target: bucket.gender_target,
        template_category: bucket.template_category,
        typical_print_areas: bucket.criteria.surface_requirements || [],
        product_count: bucket.products.length,
        sample_product_ids: bucket.products.slice(0, 5),
        priority_level: bucket.products.length > 50 ? 1 : bucket.products.length > 20 ? 2 : 3
      }, {
        onConflict: 'bucket_id'
      })

    if (bucketError) {
      console.error(`Failed to save bucket ${bucket.bucket_id}:`, bucketError)
    }
  }

  // Save product bucketing records
  for (const bucket of analysis.bucket_definitions) {
    for (let i = 0; i < bucket.products.length; i++) {
      const productId = bucket.products[i]
      const confidence = bucket.confidence_scores[i] || 0.5

      const { error: productError } = await supabase
        .from('product_bucketing')
        .upsert({
          printify_id: productId,
          product_name: bucket.sample_products[Math.min(i, bucket.sample_products.length - 1)] || 'Unknown',
          primary_category: bucket.primary_category,
          subcategory: bucket.subcategory,
          fit_type: bucket.fit_type,
          gender_target: bucket.gender_target,
          bucket_id: bucket.bucket_id,
          template_category: bucket.template_category,
          surface_types: bucket.criteria.surface_requirements || [],
          confidence_score: confidence,
          analysis_method: 'intelligent_algorithm'
        }, {
          onConflict: 'printify_id'
        })

      if (productError) {
        console.error(`Failed to save product bucketing for ${productId}:`, productError)
      }
    }
  }
}

function generateDetailedReport(analysis: BucketingAnalysis): any {
  const bucketsByCategory = analysis.bucket_definitions.reduce((acc, bucket) => {
    if (!acc[bucket.primary_category]) acc[bucket.primary_category] = []
    acc[bucket.primary_category].push(bucket)
    return acc
  }, {} as Record<string, BucketDefinition[]>)

  const priorityDistribution = analysis.bucket_definitions.reduce((acc, bucket) => {
    const priority = bucket.products.length > 50 ? 'high' : bucket.products.length > 20 ? 'medium' : 'low'
    acc[priority] = (acc[priority] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return {
    summary: {
      total_buckets: analysis.buckets_created,
      coverage_percentage: (analysis.categorized_products / analysis.total_products) * 100,
      average_products_per_bucket: analysis.categorized_products / analysis.buckets_created,
      manual_review_needed: analysis.manual_review_required.length
    },
    category_breakdown: Object.entries(bucketsByCategory).map(([category, buckets]) => ({
      category,
      bucket_count: buckets.length,
      total_products: buckets.reduce((sum, b) => sum + b.products.length, 0),
      sample_buckets: buckets.slice(0, 3).map(b => ({
        name: b.bucket_name,
        products: b.products.length,
        confidence: b.confidence_scores.reduce((sum, s) => sum + s, 0) / b.confidence_scores.length
      }))
    })),
    priority_distribution: priorityDistribution,
    confidence_analysis: analysis.confidence_distribution,
    template_requirements: Object.values(bucketsByCategory).flat().reduce((acc, bucket) => {
      if (!acc[bucket.template_category]) acc[bucket.template_category] = 0
      acc[bucket.template_category]++
      return acc
    }, {} as Record<string, number>)
  }
}

function generateNextSteps(analysis: BucketingAnalysis): string[] {
  const steps: string[] = []
  
  steps.push(`Review ${analysis.manual_review_required.length} products that need manual categorization`)
  
  const templateCategories = Array.from(new Set(analysis.bucket_definitions.map(b => b.template_category)))
  steps.push(`Create ${templateCategories.length} template categories: ${templateCategories.join(', ')}`)
  
  const highPriorityBuckets = analysis.bucket_definitions.filter(b => b.products.length > 50)
  if (highPriorityBuckets.length > 0) {
    steps.push(`Prioritize templates for ${highPriorityBuckets.length} high-volume buckets`)
  }
  
  if (analysis.uncategorized_products > 0) {
    steps.push(`Investigate ${analysis.uncategorized_products} uncategorized products`)
  }
  
  steps.push('Run template acquisition pipeline for each bucket')
  steps.push('Validate bucket definitions with sample products')
  
  return steps
}
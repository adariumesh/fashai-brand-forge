// Bucket Validation and Reporting System
// Provides human-readable reports for bucket validation and manual review
// Generates comprehensive analysis for template acquisition decisions

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
}

interface ValidationReport {
  bucket_id: string
  bucket_name: string
  validation_score: number
  issues_found: string[]
  recommendations: string[]
  products_sample: any[]
  template_acquisition_priority: number
  manual_review_required: boolean
}

interface ComprehensiveReport {
  analysis_summary: any
  bucket_validations: ValidationReport[]
  template_acquisition_plan: any
  manual_review_queue: any[]
  quality_metrics: any
  recommendations: string[]
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const requestBody = await req.json().catch(() => ({}))
    const {
      report_type = 'comprehensive',    // 'comprehensive', 'validation', 'template_plan'
      bucket_ids = [],                  // Specific buckets to validate (empty = all)
      include_product_samples = true,   // Include product samples in report
      generate_template_plan = true,    // Generate template acquisition plan
      confidence_threshold = 0.7,       // Validation confidence threshold
      export_format = 'json'            // 'json', 'html', 'csv'
    } = requestBody

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    console.log(`📊 Generating bucket validation report...`)
    console.log(`   Type: ${report_type}`)
    console.log(`   Buckets: ${bucket_ids.length > 0 ? bucket_ids.length : 'all'}`)
    console.log(`   Confidence threshold: ${confidence_threshold}`)

    // Load bucketing data
    console.log('📋 Loading bucketing data...')
    const bucketingData = await loadBucketingData(supabase, bucket_ids)
    
    if (!bucketingData.buckets || bucketingData.buckets.length === 0) {
      throw new Error('No bucket data found. Run intelligent-bucketing-algorithm first.')
    }

    console.log(`✅ Loaded ${bucketingData.buckets.length} buckets with ${bucketingData.total_products} products`)

    // Generate validation reports
    console.log('🔍 Validating buckets...')
    const validationReports: ValidationReport[] = []
    
    for (const bucket of bucketingData.buckets) {
      const validation = await validateBucket(supabase, bucket, confidence_threshold)
      validationReports.push(validation)
    }

    console.log(`✅ Validated ${validationReports.length} buckets`)

    // Generate comprehensive report
    const comprehensiveReport = await generateComprehensiveReport(
      supabase,
      bucketingData,
      validationReports,
      {
        include_product_samples,
        generate_template_plan,
        confidence_threshold
      }
    )

    // Format output based on requested format
    let formattedOutput: any
    switch (export_format) {
      case 'html':
        formattedOutput = generateHtmlReport(comprehensiveReport)
        break
      case 'csv':
        formattedOutput = generateCsvReport(comprehensiveReport)
        break
      default:
        formattedOutput = comprehensiveReport
    }

    console.log(`🎉 Bucket validation report generated successfully!`)
    console.log(`   Buckets validated: ${validationReports.length}`)
    console.log(`   Issues found: ${validationReports.reduce((sum, r) => sum + r.issues_found.length, 0)}`)
    console.log(`   Manual review required: ${validationReports.filter(r => r.manual_review_required).length}`)

    return new Response(JSON.stringify({
      success: true,
      report_type,
      export_format,
      report_data: formattedOutput,
      summary: {
        buckets_validated: validationReports.length,
        total_products: bucketingData.total_products,
        validation_score: calculateOverallValidationScore(validationReports),
        critical_issues: validationReports.filter(r => r.validation_score < 0.6).length,
        manual_review_needed: validationReports.filter(r => r.manual_review_required).length
      },
      generated_at: new Date().toISOString()
    }), {
      status: 200,
      headers: { 
        ...corsHeaders, 
        'Content-Type': export_format === 'html' ? 'text/html' : 'application/json'
      }
    })

  } catch (error) {
    console.error('💥 Bucket validation failed:', error)
    
    return new Response(JSON.stringify({
      success: false,
      error: 'Bucket validation system failed',
      details: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})

async function loadBucketingData(supabase: any, bucketIds: string[]): Promise<any> {
  // Load bucket definitions
  let bucketQuery = supabase.from('bucket_definitions').select('*')
  
  if (bucketIds.length > 0) {
    bucketQuery = bucketQuery.in('bucket_id', bucketIds)
  }
  
  const { data: buckets, error: bucketError } = await bucketQuery

  if (bucketError) {
    throw new Error(`Failed to load buckets: ${bucketError.message}`)
  }

  // Load product bucketing data
  let productQuery = supabase.from('product_bucketing').select('*')
  
  if (bucketIds.length > 0) {
    productQuery = productQuery.in('bucket_id', bucketIds)
  }
  
  const { data: products, error: productError } = await productQuery

  if (productError) {
    throw new Error(`Failed to load product bucketing: ${productError.message}`)
  }

  // Load latest analysis run
  const { data: analysisRuns, error: runError } = await supabase
    .from('bucketing_analysis_runs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1)

  return {
    buckets: buckets || [],
    products: products || [],
    latest_analysis: analysisRuns?.[0] || null,
    total_products: products?.length || 0
  }
}

async function validateBucket(
  supabase: any, 
  bucket: any, 
  confidenceThreshold: number
): Promise<ValidationReport> {
  const issues: string[] = []
  const recommendations: string[] = []
  let validationScore = 1.0

  // Load products for this bucket
  const { data: bucketProducts, error } = await supabase
    .from('product_bucketing')
    .select(`
      *,
      printify_product_cache!inner(
        title,
        brand,
        model,
        images,
        comprehensive_data
      )
    `)
    .eq('bucket_id', bucket.bucket_id)

  if (error) {
    issues.push(`Failed to load products: ${error.message}`)
    validationScore -= 0.5
  }

  const products = bucketProducts || []

  // Validation 1: Bucket size validation
  if (products.length < 3) {
    issues.push(`Too few products (${products.length}) - minimum 3 recommended`)
    validationScore -= 0.2
  } else if (products.length > 100) {
    issues.push(`Too many products (${products.length}) - consider splitting bucket`)
    recommendations.push('Consider creating sub-buckets based on brand or specific variants')
    validationScore -= 0.1
  }

  // Validation 2: Confidence score validation
  const avgConfidence = products.reduce((sum, p) => sum + (p.confidence_score || 0), 0) / products.length
  if (avgConfidence < confidenceThreshold) {
    issues.push(`Low average confidence (${avgConfidence.toFixed(2)}) - below threshold ${confidenceThreshold}`)
    validationScore -= 0.3
  }

  const lowConfidenceProducts = products.filter(p => (p.confidence_score || 0) < confidenceThreshold)
  if (lowConfidenceProducts.length > products.length * 0.3) {
    issues.push(`${lowConfidenceProducts.length} products have low confidence scores`)
    recommendations.push('Review low-confidence products for potential re-categorization')
    validationScore -= 0.2
  }

  // Validation 3: Title consistency validation
  const titleConsistency = validateTitleConsistency(products)
  if (titleConsistency.score < 0.7) {
    issues.push(`Inconsistent product titles - consistency score: ${titleConsistency.score.toFixed(2)}`)
    recommendations.push(`Common patterns: ${titleConsistency.patterns.join(', ')}`)
    validationScore -= 0.1
  }

  // Validation 4: Brand diversity validation
  const brandDiversity = validateBrandDiversity(products)
  if (brandDiversity.dominant_brand_percentage > 0.8 && products.length > 10) {
    recommendations.push(`Consider splitting by brand - ${brandDiversity.dominant_brand} dominates (${(brandDiversity.dominant_brand_percentage * 100).toFixed(1)}%)`)
  }

  // Validation 5: Template requirements validation
  const templateValidation = validateTemplateRequirements(bucket, products)
  if (templateValidation.issues.length > 0) {
    issues.push(...templateValidation.issues)
    recommendations.push(...templateValidation.recommendations)
    validationScore -= templateValidation.score_penalty
  }

  // Validation 6: Surface type consistency
  const surfaceConsistency = validateSurfaceConsistency(products)
  if (!surfaceConsistency.consistent) {
    issues.push(`Inconsistent surface types: ${surfaceConsistency.surface_types.join(', ')}`)
    recommendations.push('Verify that all products have compatible print surfaces')
    validationScore -= 0.1
  }

  // Generate product samples for review
  const productSamples = products.slice(0, 5).map(p => ({
    printify_id: p.printify_id,
    title: p.printify_product_cache?.title || 'Unknown',
    brand: p.printify_product_cache?.brand || 'Unknown',
    confidence: p.confidence_score || 0,
    surface_types: p.surface_types || [],
    image_url: p.printify_product_cache?.images?.[0]?.src || null
  }))

  // Calculate template acquisition priority
  const templatePriority = calculateTemplatePriority(bucket, products, validationScore)

  // Determine if manual review is required
  const manualReviewRequired = validationScore < 0.7 || 
                              avgConfidence < confidenceThreshold || 
                              issues.length > 3

  return {
    bucket_id: bucket.bucket_id,
    bucket_name: bucket.bucket_name,
    validation_score: Math.max(validationScore, 0),
    issues_found: issues,
    recommendations,
    products_sample: productSamples,
    template_acquisition_priority: templatePriority,
    manual_review_required: manualReviewRequired
  }
}

function validateTitleConsistency(products: any[]): { score: number; patterns: string[] } {
  const titles = products.map(p => p.printify_product_cache?.title || '').filter(t => t.length > 0)
  
  if (titles.length === 0) return { score: 0, patterns: [] }

  // Extract common words
  const allWords = titles.flatMap(title => title.toLowerCase().split(/\s+/))
  const wordCounts = allWords.reduce((acc, word) => {
    if (word.length > 2) acc[word] = (acc[word] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  // Find patterns that appear in most titles
  const threshold = Math.ceil(titles.length * 0.6)
  const commonPatterns = Object.entries(wordCounts)
    .filter(([_, count]) => count >= threshold)
    .map(([word, _]) => word)

  const consistencyScore = commonPatterns.length / Math.max(titles.length * 0.3, 1)

  return {
    score: Math.min(consistencyScore, 1.0),
    patterns: commonPatterns.slice(0, 5)
  }
}

function validateBrandDiversity(products: any[]): { dominant_brand: string; dominant_brand_percentage: number } {
  const brands = products.map(p => p.printify_product_cache?.brand || 'Unknown')
  const brandCounts = brands.reduce((acc, brand) => {
    acc[brand] = (acc[brand] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const [dominantBrand, count] = Object.entries(brandCounts)
    .sort(([_, a], [__, b]) => b - a)[0] || ['Unknown', 0]

  return {
    dominant_brand: dominantBrand,
    dominant_brand_percentage: count / products.length
  }
}

function validateTemplateRequirements(bucket: any, products: any[]): {
  issues: string[];
  recommendations: string[];
  score_penalty: number;
} {
  const issues: string[] = []
  const recommendations: string[] = []
  let scorePenalty = 0

  // Check if template category is appropriate
  const suggestedCategories = products.map(p => 
    p.printify_product_cache?.comprehensive_data?.bucketing_hints?.suggested_primary_category
  ).filter(c => c)

  const categoryConsistency = suggestedCategories.filter(c => c === bucket.primary_category).length / suggestedCategories.length

  if (categoryConsistency < 0.8) {
    issues.push(`Template category mismatch - only ${(categoryConsistency * 100).toFixed(1)}% match`)
    recommendations.push('Review template category assignment')
    scorePenalty += 0.15
  }

  // Check if bucket needs custom template vs can use generic
  if (products.length > 50 && bucket.template_category === 'generic') {
    recommendations.push('High-volume bucket should have custom template instead of generic')
  }

  // Check for unique characteristics that need special templates
  const uniqueCharacteristics = analyzeUniqueCharacteristics(products)
  if (uniqueCharacteristics.length > 0) {
    recommendations.push(`Consider custom template for: ${uniqueCharacteristics.join(', ')}`)
  }

  return { issues, recommendations, score_penalty: scorePenalty }
}

function validateSurfaceConsistency(products: any[]): { consistent: boolean; surface_types: string[] } {
  const allSurfaceTypes = new Set<string>()
  
  products.forEach(product => {
    const surfaces = product.surface_types || []
    surfaces.forEach((surface: string) => allSurfaceTypes.add(surface))
  })

  const surfaceArray = Array.from(allSurfaceTypes)
  
  // Consider consistent if <= 3 surface types (reasonable for a bucket)
  return {
    consistent: surfaceArray.length <= 3,
    surface_types: surfaceArray
  }
}

function analyzeUniqueCharacteristics(products: any[]): string[] {
  const characteristics: string[] = []
  
  // Check for size variations
  const sizeVariations = new Set<string>()
  products.forEach(p => {
    const sizeOptions = p.printify_product_cache?.comprehensive_data?.size_options || []
    sizeOptions.forEach((size: string) => sizeVariations.add(size))
  })
  
  if (sizeVariations.size > 8) {
    characteristics.push('wide size range')
  }

  // Check for material variations
  const materials = new Set<string>()
  products.forEach(p => {
    const material = p.printify_product_cache?.comprehensive_data?.material_info || ''
    if (material && material !== 'Unknown') materials.add(material)
  })
  
  if (materials.size > 1) {
    characteristics.push('multiple materials')
  }

  // Check for complex print areas
  const complexPrintAreas = products.some(p => {
    const surfaceTypes = p.surface_types || []
    return surfaceTypes.length > 2
  })
  
  if (complexPrintAreas) {
    characteristics.push('complex print surfaces')
  }

  return characteristics
}

function calculateTemplatePriority(bucket: any, products: any[], validationScore: number): number {
  let priority = 3 // Default low priority

  // High priority: large buckets with good validation
  if (products.length > 50 && validationScore > 0.8) {
    priority = 1
  }
  // Medium priority: medium buckets or large buckets with issues
  else if (products.length > 20 || (products.length > 50 && validationScore > 0.6)) {
    priority = 2
  }

  // Adjust for category importance
  const importantCategories = ['tshirt', 'mug', 'hoodie', 'phone_case']
  if (importantCategories.includes(bucket.primary_category)) {
    priority = Math.max(priority - 1, 1)
  }

  return priority
}

async function generateComprehensiveReport(
  supabase: any,
  bucketingData: any,
  validationReports: ValidationReport[],
  options: any
): Promise<ComprehensiveReport> {
  
  // Generate analysis summary
  const analysisSummary = {
    total_buckets: bucketingData.buckets.length,
    total_products: bucketingData.total_products,
    average_validation_score: calculateOverallValidationScore(validationReports),
    buckets_with_issues: validationReports.filter(r => r.issues_found.length > 0).length,
    manual_review_needed: validationReports.filter(r => r.manual_review_required).length,
    latest_analysis_date: bucketingData.latest_analysis?.created_at || null
  }

  // Generate template acquisition plan
  const templatePlan = options.generate_template_plan ? 
    generateTemplateAcquisitionPlan(validationReports) : null

  // Generate manual review queue
  const manualReviewQueue = validationReports
    .filter(r => r.manual_review_required)
    .map(r => ({
      bucket_id: r.bucket_id,
      bucket_name: r.bucket_name,
      validation_score: r.validation_score,
      primary_issues: r.issues_found.slice(0, 3),
      product_count: r.products_sample.length,
      priority: r.template_acquisition_priority
    }))
    .sort((a, b) => a.priority - b.priority)

  // Calculate quality metrics
  const qualityMetrics = calculateQualityMetrics(validationReports, bucketingData)

  // Generate recommendations
  const recommendations = generateGlobalRecommendations(validationReports, bucketingData)

  return {
    analysis_summary: analysisSummary,
    bucket_validations: validationReports,
    template_acquisition_plan: templatePlan,
    manual_review_queue: manualReviewQueue,
    quality_metrics: qualityMetrics,
    recommendations
  }
}

function generateTemplateAcquisitionPlan(validationReports: ValidationReport[]): any {
  const priorities = {
    high: validationReports.filter(r => r.template_acquisition_priority === 1),
    medium: validationReports.filter(r => r.template_acquisition_priority === 2),
    low: validationReports.filter(r => r.template_acquisition_priority === 3)
  }

  const templateCategories = Array.from(new Set(
    validationReports.map(r => r.bucket_id.split('_')[0])
  ))

  return {
    priority_distribution: {
      high_priority: priorities.high.length,
      medium_priority: priorities.medium.length,
      low_priority: priorities.low.length
    },
    template_categories_needed: templateCategories,
    recommended_order: [
      ...priorities.high.map(r => ({ bucket_id: r.bucket_id, reason: 'High volume, good validation' })),
      ...priorities.medium.map(r => ({ bucket_id: r.bucket_id, reason: 'Medium priority' })),
      ...priorities.low.map(r => ({ bucket_id: r.bucket_id, reason: 'Low priority' }))
    ].slice(0, 20), // Top 20 templates to create
    estimated_templates_needed: templateCategories.length
  }
}

function calculateQualityMetrics(validationReports: ValidationReport[], bucketingData: any): any {
  const validationScores = validationReports.map(r => r.validation_score)
  const totalIssues = validationReports.reduce((sum, r) => sum + r.issues_found.length, 0)

  return {
    overall_quality_score: calculateOverallValidationScore(validationReports),
    validation_distribution: {
      excellent: validationScores.filter(s => s >= 0.9).length,
      good: validationScores.filter(s => s >= 0.8 && s < 0.9).length,
      fair: validationScores.filter(s => s >= 0.7 && s < 0.8).length,
      poor: validationScores.filter(s => s < 0.7).length
    },
    issue_analysis: {
      total_issues: totalIssues,
      average_issues_per_bucket: totalIssues / validationReports.length,
      buckets_without_issues: validationReports.filter(r => r.issues_found.length === 0).length
    },
    coverage_metrics: {
      products_categorized: bucketingData.total_products,
      buckets_created: bucketingData.buckets.length,
      average_products_per_bucket: bucketingData.total_products / bucketingData.buckets.length
    }
  }
}

function generateGlobalRecommendations(validationReports: ValidationReport[], bucketingData: any): string[] {
  const recommendations: string[] = []
  
  const poorValidationBuckets = validationReports.filter(r => r.validation_score < 0.7)
  if (poorValidationBuckets.length > 0) {
    recommendations.push(`Review ${poorValidationBuckets.length} buckets with poor validation scores`)
  }

  const manualReviewCount = validationReports.filter(r => r.manual_review_required).length
  if (manualReviewCount > 0) {
    recommendations.push(`${manualReviewCount} buckets require manual review before template creation`)
  }

  const highPriorityTemplates = validationReports.filter(r => r.template_acquisition_priority === 1).length
  if (highPriorityTemplates > 0) {
    recommendations.push(`Start with ${highPriorityTemplates} high-priority templates for maximum impact`)
  }

  const oversizedBuckets = validationReports.filter(r => r.products_sample.length > 100)
  if (oversizedBuckets.length > 0) {
    recommendations.push(`Consider splitting ${oversizedBuckets.length} oversized buckets`)
  }

  recommendations.push('Run template acquisition pipeline after addressing validation issues')
  recommendations.push('Implement A/B testing for template effectiveness once deployed')

  return recommendations
}

function calculateOverallValidationScore(validationReports: ValidationReport[]): number {
  if (validationReports.length === 0) return 0
  
  const totalScore = validationReports.reduce((sum, r) => sum + r.validation_score, 0)
  return totalScore / validationReports.length
}

function generateHtmlReport(report: ComprehensiveReport): string {
  return `
<!DOCTYPE html>
<html>
<head>
    <title>Bucket Validation Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .summary { background: #f5f5f5; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
        .bucket { border: 1px solid #ddd; margin: 10px 0; padding: 15px; border-radius: 5px; }
        .issues { color: #d32f2f; }
        .recommendations { color: #1976d2; }
        .high-priority { background: #ffebee; }
        .medium-priority { background: #fff3e0; }
        .low-priority { background: #f3e5f5; }
    </style>
</head>
<body>
    <h1>Bucket Validation Report</h1>
    
    <div class="summary">
        <h2>Summary</h2>
        <p>Total Buckets: ${report.analysis_summary.total_buckets}</p>
        <p>Total Products: ${report.analysis_summary.total_products}</p>
        <p>Overall Quality Score: ${(report.analysis_summary.average_validation_score * 100).toFixed(1)}%</p>
        <p>Manual Review Required: ${report.analysis_summary.manual_review_needed}</p>
    </div>

    <h2>Bucket Validations</h2>
    ${report.bucket_validations.map(bucket => `
        <div class="bucket">
            <h3>${bucket.bucket_name} (Score: ${(bucket.validation_score * 100).toFixed(1)}%)</h3>
            ${bucket.issues_found.length > 0 ? `
                <div class="issues">
                    <strong>Issues:</strong>
                    <ul>${bucket.issues_found.map(issue => `<li>${issue}</li>`).join('')}</ul>
                </div>
            ` : ''}
            ${bucket.recommendations.length > 0 ? `
                <div class="recommendations">
                    <strong>Recommendations:</strong>
                    <ul>${bucket.recommendations.map(rec => `<li>${rec}</li>`).join('')}</ul>
                </div>
            ` : ''}
        </div>
    `).join('')}

    <h2>Global Recommendations</h2>
    <ul>
        ${report.recommendations.map(rec => `<li>${rec}</li>`).join('')}
    </ul>
</body>
</html>
  `
}

function generateCsvReport(report: ComprehensiveReport): string {
  const headers = ['Bucket ID', 'Bucket Name', 'Validation Score', 'Issues Count', 'Manual Review', 'Template Priority']
  const rows = report.bucket_validations.map(bucket => [
    bucket.bucket_id,
    bucket.bucket_name,
    bucket.validation_score.toFixed(3),
    bucket.issues_found.length,
    bucket.manual_review_required ? 'Yes' : 'No',
    bucket.template_acquisition_priority
  ])
  
  return [headers, ...rows].map(row => row.join(',')).join('\n')
}
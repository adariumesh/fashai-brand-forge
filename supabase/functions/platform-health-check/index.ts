import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Max-Age': '86400',
}

// Function endpoints to test
const FUNCTIONS_TO_TEST = [
  {
    name: 'Product Catalog',
    endpoint: 'get-product-catalog',
    method: 'GET',
    category: 'catalog',
    critical: true
  },
  {
    name: 'Generate Mockups',
    endpoint: 'generate-mockups',
    method: 'POST',
    category: 'design',
    critical: true,
    payload: {
      asset_url: 'https://example.com/test.png',
      product_id: 5,
      placements: ['front']
    }
  },
  {
    name: 'Enhanced Background Removal',
    endpoint: 'enhanced-background-removal',
    method: 'POST',
    category: 'ai',
    critical: true,
    payload: {
      image_url: 'https://example.com/test.jpg',
      service: 'auto'
    }
  },
  {
    name: 'Multi-Modal AI Generation',
    endpoint: 'multi-modal-generate',
    method: 'POST',
    category: 'ai',
    critical: true,
    payload: {
      prompt: 'simple test design',
      model: 'dall-e-3'
    }
  },
  {
    name: 'AI Surprise Me',
    endpoint: 'ai-surprise-me',
    method: 'POST',
    category: 'ai',
    critical: false,
    payload: {
      action: 'surprise-me',
      style: 'minimal'
    }
  },
  {
    name: 'Quick Generate',
    endpoint: 'quick-generate',
    method: 'POST',
    category: 'ai',
    critical: false,
    payload: {
      prompt: 'geometric pattern'
    }
  },
  {
    name: 'Create Order',
    endpoint: 'create-order',
    method: 'POST',
    category: 'ecommerce',
    critical: true,
    payload: {
      productId: 5,
      variantId: 1,
      designUrl: 'https://example.com/design.png',
      quantity: 1
    }
  },
  {
    name: 'Track Order',
    endpoint: 'track-order',
    method: 'GET',
    category: 'ecommerce',
    critical: true
  },
  {
    name: 'Process Creator Payouts',
    endpoint: 'process-creator-payouts',
    method: 'POST',
    category: 'economy',
    critical: false,
    payload: {
      payouts: [
        {
          recipient: 'test@example.com',
          amount: 10.00,
          currency: 'USD'
        }
      ]
    }
  },
  {
    name: 'Advanced Marketplace Search',
    endpoint: 'advanced-marketplace-search',
    method: 'POST',
    category: 'discovery',
    critical: true,
    payload: {
      action: 'advanced-search',
      filters: {
        query: 'test',
        limit: 5
      }
    }
  },
  {
    name: 'PayPal Webhook',
    endpoint: 'paypal-webhook',
    method: 'POST',
    category: 'payments',
    critical: true,
    payload: {
      event_type: 'CHECKOUT.ORDER.COMPLETED',
      resource: {
        id: 'test-order-123'
      }
    }
  }
]

// Test individual function
async function testFunction(functionTest: any): Promise<any> {
  const startTime = Date.now()
  
  try {
    const url = `https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/${functionTest.endpoint}`
    
    const options: RequestInit = {
      method: functionTest.method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}`
      }
    }
    
    if (functionTest.payload) {
      options.body = JSON.stringify(functionTest.payload)
    }
    
    const response = await fetch(url, options)
    const duration = Date.now() - startTime
    
    let responseData = null
    try {
      responseData = await response.json()
    } catch (e) {
      responseData = { error: 'Invalid JSON response' }
    }
    
    return {
      name: functionTest.name,
      endpoint: functionTest.endpoint,
      status: response.status,
      duration: duration,
      category: functionTest.category,
      critical: functionTest.critical,
      healthy: response.status >= 200 && response.status < 500,
      response: responseData
    }
  } catch (error) {
    return {
      name: functionTest.name,
      endpoint: functionTest.endpoint,
      status: 'ERROR',
      duration: Date.now() - startTime,
      category: functionTest.category,
      critical: functionTest.critical,
      healthy: false,
      error: error.message
    }
  }
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }
  
  try {
    const startTime = Date.now()
    console.log('🏥 Starting platform health check...')
    
    // Test all functions
    const results = []
    for (const functionTest of FUNCTIONS_TO_TEST) {
      console.log(`Testing ${functionTest.name}...`)
      const result = await testFunction(functionTest)
      results.push(result)
      console.log(`${functionTest.name}: ${result.healthy ? '✅' : '❌'} (${result.duration}ms)`)
    }
    
    // Calculate metrics
    const totalTime = Date.now() - startTime
    const healthy = results.filter(r => r.healthy).length
    const unhealthy = results.filter(r => !r.healthy).length
    const healthScore = ((healthy / results.length) * 100).toFixed(1)
    
    const criticalFunctions = results.filter(r => r.critical)
    const criticalHealthy = criticalFunctions.filter(r => r.healthy).length
    const criticalScore = ((criticalHealthy / criticalFunctions.length) * 100).toFixed(1)
    
    // Categorize results
    const categories = [...new Set(results.map(r => r.category))]
    const categoryStats = categories.map(category => {
      const categoryResults = results.filter(r => r.category === category)
      const categoryHealthy = categoryResults.filter(r => r.healthy).length
      return {
        category,
        healthy: categoryHealthy,
        total: categoryResults.length,
        percentage: ((categoryHealthy / categoryResults.length) * 100).toFixed(1)
      }
    })
    
    // Platform quality assessment
    let platformQuality = 'Unknown'
    let platformStatus = 'Unknown'
    
    if (parseFloat(healthScore) >= 90) {
      platformQuality = '9/10 - Excellent'
      platformStatus = 'Production Ready'
    } else if (parseFloat(healthScore) >= 75) {
      platformQuality = '8/10 - Very Good'
      platformStatus = 'Production Ready'
    } else if (parseFloat(healthScore) >= 60) {
      platformQuality = '7/10 - Good'
      platformStatus = 'Needs Minor Fixes'
    } else if (parseFloat(healthScore) >= 40) {
      platformQuality = '5/10 - Fair'
      platformStatus = 'Needs Attention'
    } else {
      platformQuality = '2/10 - Poor'
      platformStatus = 'Major Issues'
    }
    
    const healthReport = {
      timestamp: new Date().toISOString(),
      overall: {
        healthScore: parseFloat(healthScore),
        platformQuality,
        platformStatus,
        totalFunctions: results.length,
        healthy: healthy,
        unhealthy: unhealthy,
        totalTime: totalTime
      },
      critical: {
        criticalScore: parseFloat(criticalScore),
        criticalHealthy: criticalHealthy,
        criticalTotal: criticalFunctions.length
      },
      categories: categoryStats,
      functions: results.map(r => ({
        name: r.name,
        endpoint: r.endpoint,
        status: r.status,
        duration: r.duration,
        category: r.category,
        critical: r.critical,
        healthy: r.healthy,
        error: r.error || null
      })),
      summary: {
        workingFunctions: results.filter(r => r.healthy).map(r => r.name),
        failingFunctions: results.filter(r => !r.healthy).map(r => r.name),
        averageResponseTime: Math.round(results.reduce((sum, r) => sum + r.duration, 0) / results.length)
      }
    }
    
    return new Response(
      JSON.stringify(healthReport, null, 2),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )
    
  } catch (error) {
    console.error('Health check error:', error)
    
    return new Response(
      JSON.stringify({
        error: 'Health check failed',
        message: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500,
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )
  }
})
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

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
    console.log('🔍 Testing Product Catalog Configuration...')
    
    // Check environment variables
    const PRINTIFY_API_KEY = Deno.env.get('PRINTIFY_API_KEY')
    const PRINTIFY_SHOP_ID = Deno.env.get('PRINTIFY_SHOP_ID')
    
    const diagnostics = {
      timestamp: new Date().toISOString(),
      environment_check: {
        printify_api_key: PRINTIFY_API_KEY ? `SET (${PRINTIFY_API_KEY.length} chars)` : 'NOT SET ❌',
        printify_shop_id: PRINTIFY_SHOP_ID ? `SET (${PRINTIFY_SHOP_ID})` : 'NOT SET ❌'
      },
      api_tests: []
    }

    // Test 1: Basic API connectivity
    if (PRINTIFY_API_KEY) {
      try {
        console.log('🌐 Testing Printify API connectivity...')
        const testResponse = await fetch('https://api.printify.com/v1/shops.json', {
          headers: {
            'Authorization': `Bearer ${PRINTIFY_API_KEY}`,
            'Content-Type': 'application/json'
          }
        })
        
        diagnostics.api_tests.push({
          test: 'Printify API Authentication',
          status: testResponse.ok ? 'SUCCESS ✅' : `FAILED (${testResponse.status})`,
          status_code: testResponse.status,
          response: testResponse.ok ? 'API Key Valid' : await testResponse.text()
        })
      } catch (error) {
        diagnostics.api_tests.push({
          test: 'Printify API Authentication',
          status: 'ERROR ❌',
          error: error.message
        })
      }
    }

    // Test 2: Blueprints API
    if (PRINTIFY_API_KEY) {
      try {
        console.log('📦 Testing Printify Blueprints API...')
        const blueprintsResponse = await fetch('https://api.printify.com/v1/catalog/blueprints.json', {
          headers: {
            'Authorization': `Bearer ${PRINTIFY_API_KEY}`,
            'Content-Type': 'application/json'
          }
        })
        
        if (blueprintsResponse.ok) {
          const blueprintsData = await blueprintsResponse.json()
          const tshirtCount = blueprintsData.data?.filter((bp: any) => 
            bp.title.toLowerCase().includes('shirt')
          ).length || 0
          
          diagnostics.api_tests.push({
            test: 'Printify Blueprints Fetch',
            status: 'SUCCESS ✅',
            total_blueprints: blueprintsData.data?.length || 0,
            tshirt_blueprints: tshirtCount
          })
        } else {
          diagnostics.api_tests.push({
            test: 'Printify Blueprints Fetch',
            status: `FAILED (${blueprintsResponse.status})`,
            error: await blueprintsResponse.text()
          })
        }
      } catch (error) {
        diagnostics.api_tests.push({
          test: 'Printify Blueprints Fetch',
          status: 'ERROR ❌',
          error: error.message
        })
      }
    }

    // Test 3: Call the actual product catalog function
    try {
      console.log('🔗 Testing actual product catalog function...')
      const catalogResponse = await fetch('https://yxkajvynhmrfuwcsklzs.supabase.co/functions/v1/get-product-catalog', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      
      const catalogData = await catalogResponse.text()
      
      diagnostics.api_tests.push({
        test: 'Product Catalog Function',
        status: catalogResponse.ok ? 'SUCCESS ✅' : `FAILED (${catalogResponse.status})`,
        status_code: catalogResponse.status,
        response_preview: catalogData.substring(0, 300) + '...'
      })
    } catch (error) {
      diagnostics.api_tests.push({
        test: 'Product Catalog Function',
        status: 'ERROR ❌',
        error: error.message
      })
    }

    // Determine overall status
    const hasApiKey = !!PRINTIFY_API_KEY
    const hasShopId = !!PRINTIFY_SHOP_ID
    const allTestsPassed = diagnostics.api_tests.every(test => test.status.includes('SUCCESS'))

    diagnostics.overall_status = {
      ready: hasApiKey && hasShopId && allTestsPassed,
      missing_requirements: [
        ...(hasApiKey ? [] : ['PRINTIFY_API_KEY']),
        ...(hasShopId ? [] : ['PRINTIFY_SHOP_ID'])
      ],
      recommendation: hasApiKey && hasShopId 
        ? 'All credentials configured. Check API errors above.'
        : 'Configure missing environment variables in Supabase dashboard.'
    }

    console.log('✅ Product catalog diagnostics complete')
    
    return new Response(JSON.stringify(diagnostics, null, 2), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('💥 Error in test-product-catalog:', error)
    
    return new Response(JSON.stringify({
      error: 'Diagnostic test failed',
      details: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
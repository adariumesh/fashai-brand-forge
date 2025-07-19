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
    console.log('🔍 Starting Printify Authentication Test...')
    
    const PRINTIFY_API_KEY = Deno.env.get('PRINTIFY_API_KEY')
    const PRINTIFY_SHOP_ID = Deno.env.get('PRINTIFY_SHOP_ID')
    
    const diagnostics = {
      timestamp: new Date().toISOString(),
      environment_check: {
        api_key_exists: !!PRINTIFY_API_KEY,
        api_key_length: PRINTIFY_API_KEY?.length || 0,
        api_key_format: PRINTIFY_API_KEY ? `${PRINTIFY_API_KEY.substring(0, 8)}...${PRINTIFY_API_KEY.substring(PRINTIFY_API_KEY.length - 4)}` : 'NOT_SET',
        shop_id_exists: !!PRINTIFY_SHOP_ID,
        shop_id_value: PRINTIFY_SHOP_ID || 'NOT_SET'
      },
      api_tests: []
    }

    if (!PRINTIFY_API_KEY) {
      diagnostics.api_tests.push({
        test: 'Environment Check',
        status: 'FAILED ❌',
        error: 'PRINTIFY_API_KEY not found in environment variables'
      })
      
      return new Response(JSON.stringify(diagnostics, null, 2), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Test 1: Basic authentication with /shops endpoint
    console.log('🧪 Test 1: Basic authentication with /shops endpoint')
    try {
      const shopsResponse = await fetch('https://api.printify.com/v1/shops.json', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${PRINTIFY_API_KEY}`,
          'User-Agent': 'Promptheos-Auth-Test/1.0'
        }
      })
      
      const shopsData = await shopsResponse.text()
      
      diagnostics.api_tests.push({
        test: 'Shops API Authentication',
        status: shopsResponse.ok ? 'SUCCESS ✅' : 'FAILED ❌',
        status_code: shopsResponse.status,
        response_headers: Object.fromEntries(shopsResponse.headers.entries()),
        response_body: shopsData,
        diagnosis: shopsResponse.ok ? 'API Key Valid' : 'API Key Invalid or Expired'
      })
    } catch (error) {
      diagnostics.api_tests.push({
        test: 'Shops API Authentication',
        status: 'ERROR ❌',
        error: error.message
      })
    }

    // Test 2: Catalog blueprints endpoint
    console.log('🧪 Test 2: Catalog blueprints endpoint')
    try {
      const blueprintsResponse = await fetch('https://api.printify.com/v1/catalog/blueprints.json', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${PRINTIFY_API_KEY}`,
          'User-Agent': 'Promptheos-Auth-Test/1.0'
        }
      })
      
      const blueprintsData = await blueprintsResponse.text()
      
      diagnostics.api_tests.push({
        test: 'Blueprints API Access',
        status: blueprintsResponse.ok ? 'SUCCESS ✅' : 'FAILED ❌',
        status_code: blueprintsResponse.status,
        response_body: blueprintsData.substring(0, 500) + '...',
        diagnosis: blueprintsResponse.ok ? 'Catalog Access Working' : 'Catalog Access Denied'
      })
    } catch (error) {
      diagnostics.api_tests.push({
        test: 'Blueprints API Access',
        status: 'ERROR ❌',
        error: error.message
      })
    }

    // Test 3: Check token format validity
    console.log('🧪 Test 3: Token format analysis')
    const tokenAnalysis = {
      length: PRINTIFY_API_KEY.length,
      starts_with: PRINTIFY_API_KEY.substring(0, 4),
      contains_special_chars: /[^a-zA-Z0-9]/.test(PRINTIFY_API_KEY),
      is_base64_like: /^[A-Za-z0-9+/]+=*$/.test(PRINTIFY_API_KEY),
      suspected_format: PRINTIFY_API_KEY.length === 40 ? 'Personal Access Token' : 
                       PRINTIFY_API_KEY.length > 100 ? 'OAuth Token' : 'Unknown Format'
    }
    
    diagnostics.api_tests.push({
      test: 'Token Format Analysis',
      status: 'INFO ℹ️',
      token_analysis: tokenAnalysis
    })

    // Overall assessment
    const hasValidAuth = diagnostics.api_tests.some(test => 
      test.test.includes('Authentication') && test.status.includes('SUCCESS')
    )
    
    diagnostics.overall_assessment = {
      authentication_working: hasValidAuth,
      recommendation: hasValidAuth 
        ? 'API authentication is working. Check other issues in product catalog function.'
        : 'API authentication failed. Generate new Personal Access Token from Printify dashboard.',
      next_steps: hasValidAuth 
        ? ['Test product catalog function', 'Check API permissions']
        : ['Go to Printify.com → Account → Connections', 'Generate new Personal Access Token', 'Update PRINTIFY_API_KEY in Supabase environment']
    }

    console.log('✅ Printify authentication test complete')
    
    return new Response(JSON.stringify(diagnostics, null, 2), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('💥 Error in printify auth test:', error)
    
    return new Response(JSON.stringify({
      error: 'Authentication test failed',
      details: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
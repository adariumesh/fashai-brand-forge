#!/usr/bin/env node

/**
 * Direct Printify API test to verify credentials and see available products
 * This bypasses our edge function to test Printify API directly
 */

async function testPrintifyDirect() {
  console.log('🔬 Testing direct Printify API access...');
  
  // These should match your environment variables
  const PRINTIFY_API_TOKEN = process.env.PRINTIFY_API_TOKEN;
  
  if (!PRINTIFY_API_TOKEN) {
    console.error('❌ PRINTIFY_API_TOKEN environment variable not set');
    console.log('💡 Set it with: export PRINTIFY_API_TOKEN=your_token_here');
    return;
  }

  const headers = {
    'Authorization': `Bearer ${PRINTIFY_API_TOKEN}`,
    'User-Agent': 'Promptheos-Platform/1.0',
    'Content-Type': 'application/json'
  };

  try {
    // Test 1: Get blueprints directly from Printify
    console.log('\\n📋 Fetching blueprints directly from Printify API...');
    
    const blueprintsResponse = await fetch('https://api.printify.com/v1/catalog/blueprints.json?limit=20', {
      method: 'GET',
      headers: headers
    });

    if (blueprintsResponse.ok) {
      const blueprintsData = await blueprintsResponse.json();
      console.log(`✅ Printify API working! Found ${blueprintsData.data?.length || 0} blueprints`);
      
      if (blueprintsData.data && blueprintsData.data.length > 0) {
        console.log('\\n📦 Sample blueprints from Printify:');
        blueprintsData.data.slice(0, 5).forEach((bp, i) => {
          console.log(`   ${i+1}. ${bp.title} (ID: ${bp.id})`);
        });

        // Test 2: Check providers for first blueprint
        const testBlueprint = blueprintsData.data[0];
        console.log(`\\n🔍 Checking providers for: ${testBlueprint.title}`);
        
        const providersResponse = await fetch(`https://api.printify.com/v1/catalog/blueprints/${testBlueprint.id}/print_providers.json`, {
          method: 'GET',
          headers: headers
        });

        if (providersResponse.ok) {
          const providersData = await providersResponse.json();
          const providers = providersData.data || [];
          
          console.log(`   📊 Found ${providers.length} providers`);
          providers.slice(0, 3).forEach((provider, i) => {
            console.log(`      ${i+1}. ${provider.title}`);
          });

          if (providers.length > 0) {
            console.log(`   🟢 Product "${testBlueprint.title}" is AVAILABLE`);
          } else {
            console.log(`   🔴 Product "${testBlueprint.title}" is UNAVAILABLE (no providers)`);
          }
        }

        console.log('\\n🎉 Printify API is working correctly!');
        console.log('💡 The issue might be in the edge function logic or caching.');
        console.log('🔧 Your automated system should fetch ALL these products with availability indicators.');
        
      }
    } else {
      const errorText = await blueprintsResponse.text();
      console.error(`❌ Printify API failed: ${blueprintsResponse.status} - ${errorText}`);
      
      if (blueprintsResponse.status === 401) {
        console.log('🔑 API Token issue. Check your PRINTIFY_API_TOKEN in Supabase environment variables.');
      }
    }

  } catch (error) {
    console.error('❌ Error testing Printify API:', error.message);
  }
}

testPrintifyDirect();
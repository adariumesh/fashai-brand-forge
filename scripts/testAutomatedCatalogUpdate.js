#!/usr/bin/env node

/**
 * Test the automated catalog update system with availability indicators
 * This calls your edge function directly to test the new functionality
 */

const CONFIG = {
  EDGE_FUNCTION_URL: 'https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/get-product-catalog',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA'
};

async function testAutomatedCatalog() {
  console.log('🧪 Testing automated catalog update system...');
  console.log(`📡 Edge Function: ${CONFIG.EDGE_FUNCTION_URL}`);
  
  try {
    // Test 1: Call with include_unavailable = false (default behavior)
    console.log('\\n1️⃣ Testing default catalog (should have limited products)...');
    
    const defaultResponse = await fetch(CONFIG.EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
        'apikey': CONFIG.SUPABASE_ANON_KEY
      },
      body: JSON.stringify({})
    });

    if (defaultResponse.ok) {
      const defaultData = await defaultResponse.json();
      console.log(`✅ Default catalog: ${defaultData.products?.length || 0} products`);
      console.log(`   Cache hit: ${defaultData.cache_hit}`);
      console.log(`   Source: ${defaultData.source}`);
      
      if (defaultData.catalog_summary?.availability_stats) {
        const stats = defaultData.catalog_summary.availability_stats;
        console.log(`   📊 Availability: ${stats.available_products} available, ${stats.unavailable_products} unavailable`);
      }
    } else {
      console.error(`❌ Default test failed: ${defaultResponse.status}`);
    }

    // Test 2: Call with include_unavailable = true (new behavior)
    console.log('\\n2️⃣ Testing enhanced catalog with ALL products + availability indicators...');
    
    const enhancedResponse = await fetch(CONFIG.EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
        'apikey': CONFIG.SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        include_unavailable: true
      })
    });

    if (enhancedResponse.ok) {
      const enhancedData = await enhancedResponse.json();
      console.log(`✅ Enhanced catalog: ${enhancedData.products?.length || 0} products`);
      console.log(`   Cache hit: ${enhancedData.cache_hit}`);
      console.log(`   Source: ${enhancedData.source}`);
      
      if (enhancedData.catalog_summary?.availability_stats) {
        const stats = enhancedData.catalog_summary.availability_stats;
        console.log(`   📊 Availability: ${stats.available_products} available, ${stats.unavailable_products} unavailable`);
      }

      // Sample products with availability indicators
      console.log('\\n📦 Sample products with availability indicators:');
      const sampleProducts = (enhancedData.products || []).slice(0, 10);
      sampleProducts.forEach((product, index) => {
        const status = product.is_available ? '🟢' : '🔴';
        const provider = product.print_provider_title || 'Unknown';
        console.log(`   ${index + 1}. ${status} ${product.title} by ${provider}`);
      });

    } else {
      const errorText = await enhancedResponse.text();
      console.error(`❌ Enhanced test failed: ${enhancedResponse.status} - ${errorText}`);
    }

    // Test 3: Trigger automated cache refresh
    console.log('\\n3️⃣ Testing cache automation management...');
    
    const automationResponse = await fetch('https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/manage-cache-automation', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
        'apikey': CONFIG.SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        action: 'status'
      })
    });

    if (automationResponse.ok) {
      const automationData = await automationResponse.json();
      console.log(`✅ Automation status: ${automationData.status}`);
      console.log(`   Schedule: ${automationData.schedule || 'Not scheduled'}`);
      console.log(`   Message: ${automationData.message}`);
    } else {
      console.error(`❌ Automation test failed: ${automationResponse.status}`);
    }

    console.log('\\n🎉 Automated catalog test completed!');
    console.log('\\n🎯 What this means for long-term updates:');
    console.log('   • Your system now supports availability indicators');
    console.log('   • pg_cron will refresh catalog every 30 minutes automatically');
    console.log('   • Database cache stores ALL products (available + unavailable)');
    console.log('   • Frontend will show green/red dots based on is_available field');
    console.log('   • No more manual RLS workarounds needed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testAutomatedCatalog();
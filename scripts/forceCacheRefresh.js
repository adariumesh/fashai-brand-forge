#!/usr/bin/env node

/**
 * Force a cache refresh to populate with ALL products including availability indicators
 */

const CONFIG = {
  EDGE_FUNCTION_URL: 'https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/get-product-catalog',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA'
};

async function forceCacheRefresh() {
  console.log('🔄 Forcing cache refresh to populate complete catalog...');
  
  try {
    // Call the edge function with include_unavailable to trigger fresh fetch
    const response = await fetch(CONFIG.EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
        'apikey': CONFIG.SUPABASE_ANON_KEY,
        'Cache-Control': 'no-cache' // Force fresh fetch
      },
      body: JSON.stringify({
        include_unavailable: true,
        force_refresh: true
      })
    });

    if (response.ok) {
      const data = await response.json();
      console.log(`✅ Cache refresh successful!`);
      console.log(`📊 Total products: ${data.products?.length || 0}`);
      console.log(`   Cache hit: ${data.cache_hit}`);
      console.log(`   Source: ${data.source}`);
      
      if (data.catalog_summary?.availability_stats) {
        const stats = data.catalog_summary.availability_stats;
        console.log(`   📈 Available: ${stats.available_products} products (🟢)`);
        console.log(`   📈 Unavailable: ${stats.unavailable_products} products (🔴)`);
      }

      // Show sample of products with availability
      if (data.products && data.products.length > 0) {
        console.log('\\n📦 Sample products with availability indicators:');
        const sample = data.products.slice(0, 15);
        sample.forEach((product, index) => {
          const status = product.is_available ? '🟢' : '🔴';
          const provider = product.print_provider_title || product.brand || 'Unknown';
          console.log(`   ${index + 1}. ${status} ${product.title} by ${provider}`);
        });

        console.log('\\n🎉 Success! Your catalog now has availability indicators!');
        console.log('🔄 The system will automatically refresh every 30 minutes.');
        console.log('💡 In your UI, you should now see green and red dots next to provider names.');
      }

    } else {
      const errorText = await response.text();
      console.error(`❌ Cache refresh failed: ${response.status} - ${errorText}`);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

forceCacheRefresh();
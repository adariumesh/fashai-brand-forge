#!/usr/bin/env node

/**
 * Clear cache and force fresh fetch from Printify API
 */

import { createClient } from '@supabase/supabase-js';

const CONFIG = {
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA',
  EDGE_FUNCTION_URL: 'https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/get-product-catalog'
};

async function clearCacheAndRefresh() {
  console.log('🧹 Clearing cache and forcing fresh Printify API fetch...');
  
  const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  
  try {
    // Step 1: Check current cache
    console.log('\\n📊 Current cache status:');
    const { data: currentCache, error } = await supabase
      .from('printify_product_cache')
      .select('printify_id, title, is_available, cached_at')
      .limit(5);
    
    if (currentCache) {
      console.log(`   📦 ${currentCache.length} products in cache`);
      currentCache.forEach((product, i) => {
        const status = product.is_available ? '🟢' : '🔴';
        console.log(`      ${i+1}. ${status} ${product.title} (cached: ${new Date(product.cached_at).toLocaleTimeString()})`);
      });
    }

    // Step 2: Delete old cache to force fresh fetch
    console.log('\\n🗑️  Clearing old cache...');
    const { error: deleteError } = await supabase
      .from('printify_product_cache')
      .delete()
      .neq('printify_id', 0); // Delete all records
    
    if (deleteError) {
      console.log('⚠️  Could not clear cache (might need RLS permissions):', deleteError.message);
      console.log('💡 That is okay - we will force a fresh fetch anyway');
    } else {
      console.log('✅ Cache cleared successfully');
    }

    // Step 3: Force fresh fetch by calling edge function
    console.log('\\n🔄 Calling edge function to fetch fresh data from Printify...');
    
    const response = await fetch(CONFIG.EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
        'apikey': CONFIG.SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        include_unavailable: true,
        force_fresh: true
      })
    });

    if (response.ok) {
      const data = await response.json();
      console.log(`\\n✅ Fresh fetch completed!`);
      console.log(`📊 Products retrieved: ${data.products?.length || 0}`);
      console.log(`   Cache hit: ${data.cache_hit} (should be false for fresh fetch)`);
      console.log(`   Source: ${data.source}`);
      
      if (data.catalog_summary?.availability_stats) {
        const stats = data.catalog_summary.availability_stats;
        console.log(`\\n📈 Availability Statistics:`);
        console.log(`   🟢 Available products: ${stats.available_products}`);
        console.log(`   🔴 Unavailable products: ${stats.unavailable_products}`);
        console.log(`   📦 Total products: ${stats.total_products}`);
      }

      // Show variety of products
      if (data.products && data.products.length > 2) {
        console.log('\\n🎉 SUCCESS! Now showing expanded catalog:');
        const sample = data.products.slice(0, 10);
        sample.forEach((product, index) => {
          const status = product.is_available ? '🟢' : '🔴';
          const provider = product.print_provider_title || product.brand || 'Unknown';
          console.log(`   ${index + 1}. ${status} ${product.title} by ${provider}`);
        });

        console.log('\\n🚀 Your catalog is now ready with availability indicators!');
        console.log('💡 Refresh your browser to see the green/red dots in the UI');
      } else {
        console.log('\\n⚠️  Still getting limited products. Let us check what is happening...');
        console.log('API Response details:', {
          total: data.products?.length,
          cache_hit: data.cache_hit,
          source: data.source,
          errors: data.errors_encountered
        });
      }

    } else {
      const errorText = await response.text();
      console.error(`❌ Fresh fetch failed: ${response.status} - ${errorText}`);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

clearCacheAndRefresh();
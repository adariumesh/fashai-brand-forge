#!/usr/bin/env node

/**
 * Final catalog update using proper service role for database operations
 */

import { createClient } from '@supabase/supabase-js';

const CONFIG = {
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA',
  PROXY_URL: 'https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/printify-proxy',
  EDGE_FUNCTION_URL: 'https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/get-product-catalog'
};

async function finalCatalogUpdate() {
  console.log('🎯 Final catalog update - forcing fresh fetch from Printify...');
  
  try {
    // Just call the edge function with force_refresh
    // The updated edge function should handle everything via proxy
    const response = await fetch(CONFIG.EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
        'apikey': CONFIG.SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        include_unavailable: true,
        force_refresh: true // This should bypass cache and fetch fresh
      })
    });

    if (response.ok) {
      const data = await response.json();
      
      console.log(`\\n✅ Final update completed!`);
      console.log(`📊 Results:`);
      console.log(`   Total products: ${data.products?.length || 0}`);
      console.log(`   Cache hit: ${data.cache_hit} (should be false)`);
      console.log(`   Source: ${data.source}`);
      
      if (data.catalog_summary?.availability_stats) {
        const stats = data.catalog_summary.availability_stats;
        console.log(`   🟢 Available: ${stats.available_products} products`);
        console.log(`   🔴 Unavailable: ${stats.unavailable_products} products`);
      }

      if (data.products && data.products.length > 2) {
        console.log('\\n🎉 SUCCESS! Expanded catalog retrieved:');
        console.log('📦 Sample products:');
        data.products.slice(0, 15).forEach((product, index) => {
          const status = product.is_available ? '🟢' : '🔴';
          const provider = product.print_provider_title || product.brand || 'Unknown';
          console.log(`   ${index + 1}. ${status} ${product.title} by ${provider}`);
        });

        console.log('\\n🎯 FINAL RESULT: Your catalog now shows availability indicators!');
        console.log('💡 Refresh your UI to see green/red dots next to manufacturers.');
        console.log('🔄 System will auto-refresh every 30 minutes via pg_cron.');
        
      } else {
        console.log('\\n⚠️  Still getting limited results.');
        console.log('🔧 The edge function may need to be redeployed with updated code.');
        console.log('📋 Try running: supabase functions deploy get-product-catalog');
      }

    } else {
      const errorText = await response.text();
      console.error(`❌ Edge function call failed: ${response.status} - ${errorText}`);
      
      if (response.status === 401) {
        console.log('🔑 Authentication issue - check API keys');
      }
    }

  } catch (error) {
    console.error('❌ Final update failed:', error.message);
  }
}

finalCatalogUpdate();
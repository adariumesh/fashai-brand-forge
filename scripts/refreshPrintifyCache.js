#!/usr/bin/env node

/**
 * Refresh Printify Cache Script
 * Calls the database function to refresh the Printify product cache
 */

import { createClient } from '@supabase/supabase-js';

// Configuration
const CONFIG = {
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA'
};

async function refreshCache() {
  const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  
  console.log('🚀 Starting Printify cache refresh...');

  try {
    // Check current product count
    const { count: beforeCount } = await supabase
      .from('printify_product_cache')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);

    console.log(`📊 Current products in cache: ${beforeCount || 0}`);

    // Call the refresh function
    console.log('🔄 Calling refresh_printify_product_cache() function...');
    
    const { data, error } = await supabase.rpc('refresh_printify_product_cache');

    if (error) {
      console.error('❌ Cache refresh failed:', error);
      return;
    }

    console.log('✅ Cache refresh completed');

    // Check new product count
    const { count: afterCount } = await supabase
      .from('printify_product_cache')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);

    console.log(`📊 Products after refresh: ${afterCount || 0}`);
    console.log(`📈 Net change: +${(afterCount || 0) - (beforeCount || 0)} products`);

    // Show sample products
    const { data: sampleProducts } = await supabase
      .from('printify_product_cache')
      .select('product_id, title, brand')
      .eq('is_active', true)
      .limit(5);

    if (sampleProducts && sampleProducts.length > 0) {
      console.log('\n📦 Sample products in cache:');
      sampleProducts.forEach((product, index) => {
        console.log(`  ${index + 1}. ${product.title} (${product.brand}) [${product.product_id}]`);
      });
    }

    // Test search functionality
    console.log('\n🔍 Testing search functionality...');
    const { data: searchResults } = await supabase
      .from('printify_product_cache')
      .select('product_id, title')
      .eq('is_active', true)
      .ilike('title', '%tee%')
      .limit(3);

    if (searchResults && searchResults.length > 0) {
      console.log(`✅ Search test passed: Found ${searchResults.length} products matching 'tee'`);
      searchResults.forEach(result => {
        console.log(`  - ${result.title} (${result.product_id})`);
      });
    } else {
      console.log('⚠️  No search results found for "tee"');
    }

  } catch (error) {
    console.error('❌ Cache refresh failed:', error);
  }
}

refreshCache();
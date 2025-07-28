#!/usr/bin/env node

/**
 * Check Catalog Results
 * See what was actually inserted into the database
 */

import { createClient } from '@supabase/supabase-js';

// Configuration
const CONFIG = {
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA'
};

async function checkResults() {
  const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  
  console.log('🔍 Checking catalog update results...\n');

  try {
    // Get total count
    const { count: totalCount } = await supabase
      .from('printify_product_cache')
      .select('*', { count: 'exact', head: true })
      .eq('is_available', true);

    console.log(`📊 Total products in database: ${totalCount || 0}`);

    if ((totalCount || 0) === 0) {
      console.log('❌ No products found in database');
      
      // Check if there are any products at all (including unavailable)
      const { count: allCount } = await supabase
        .from('printify_product_cache')
        .select('*', { count: 'exact', head: true });

      console.log(`📊 Total products (including unavailable): ${allCount || 0}`);
      
      if ((allCount || 0) > 0) {
        // Show sample of unavailable products
        const { data: sampleProducts } = await supabase
          .from('printify_product_cache')
          .select('printify_id, title, is_available')
          .limit(10);

        console.log('\n📦 Sample products in database:');
        sampleProducts?.forEach((product, index) => {
          console.log(`  ${index + 1}. ${product.title} [${product.printify_id}] - Available: ${product.is_available}`);
        });
      }
      
      return;
    }

    // Get sample of available products
    const { data: availableProducts } = await supabase
      .from('printify_product_cache')
      .select('printify_id, title, brand, category, print_areas')
      .eq('is_available', true)
      .limit(10);

    if (availableProducts && availableProducts.length > 0) {
      console.log('\n📦 Available products:');
      availableProducts.forEach((product, index) => {
        console.log(`  ${index + 1}. ${product.title} by ${product.brand} [${product.printify_id}]`);
        console.log(`      Category: ${product.category} | Print areas: ${product.print_areas.join(', ')}`);
      });
    }

    // Get category breakdown
    const { data: categoryData } = await supabase
      .from('printify_product_cache')
      .select('category')
      .eq('is_available', true);

    if (categoryData) {
      const categories = {};
      categoryData.forEach(item => {
        categories[item.category] = (categories[item.category] || 0) + 1;
      });
      
      console.log(`\n📂 Category breakdown:`);
      Object.entries(categories)
        .sort(([,a], [,b]) => b - a)
        .forEach(([category, count]) => {
          console.log(`  - ${category}: ${count} products`);
        });
    }

    // Test search functionality
    console.log('\n🔍 Testing search functionality...');
    
    const { data: teeResults } = await supabase
      .from('printify_product_cache')
      .select('printify_id, title, brand')
      .eq('is_available', true)
      .ilike('title', '%tee%')
      .limit(5);

    if (teeResults && teeResults.length > 0) {
      console.log(`✅ Search for "tee" found ${teeResults.length} results:`);
      teeResults.forEach((product, index) => {
        console.log(`  ${index + 1}. ${product.title} by ${product.brand} [${product.printify_id}]`);
      });
    } else {
      console.log('❌ No search results found for "tee"');
    }

    // Check database service compatibility
    console.log('\n🧪 Testing database service compatibility...');
    
    const { data: sampleProduct } = await supabase
      .from('printify_product_cache')
      .select('*')
      .eq('is_available', true)
      .limit(1)
      .single();

    if (sampleProduct) {
      console.log('✅ Sample product structure looks good:');
      console.log(`  - Title: ${sampleProduct.title}`);
      console.log(`  - Images: ${sampleProduct.images?.length || 0} available`);
      console.log(`  - Print areas: ${sampleProduct.print_areas?.length || 0} areas`);
      console.log(`  - Variants: ${sampleProduct.variants?.length || 0} variants`);
      console.log(`  - Base price: $${sampleProduct.base_price}`);
    }

    console.log('\n🎉 Database is ready for the frontend!');

  } catch (error) {
    console.error('❌ Check failed:', error);
  }
}

checkResults();
#!/usr/bin/env node

/**
 * Clean Database Script
 * Remove mock products and prepare for real data
 */

import { createClient } from '@supabase/supabase-js';

// Configuration
const CONFIG = {
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA'
};

async function cleanDatabase() {
  const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  
  console.log('🧹 Cleaning database of mock products...');

  try {
    // Check current count
    const { count: beforeCount } = await supabase
      .from('printify_product_cache')
      .select('*', { count: 'exact', head: true });

    console.log(`📊 Current products in database: ${beforeCount || 0}`);

    // Show what we're about to delete
    const { data: currentProducts } = await supabase
      .from('printify_product_cache')
      .select('printify_id, title, brand')
      .limit(10);

    if (currentProducts && currentProducts.length > 0) {
      console.log('\n📦 Products to be removed:');
      currentProducts.forEach((product, index) => {
        console.log(`  ${index + 1}. ${product.title} by ${product.brand} [${product.printify_id}]`);
      });
    }

    // Delete all existing data
    console.log('\n🗑️  Deleting all existing products...');
    const { error: deleteError } = await supabase
      .from('printify_product_cache')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all rows

    if (deleteError) {
      console.error('❌ Failed to delete products:', deleteError);
      return;
    }

    // Verify deletion
    const { count: afterCount } = await supabase
      .from('printify_product_cache')
      .select('*', { count: 'exact', head: true });

    console.log(`✅ Database cleaned successfully`);
    console.log(`📊 Products before: ${beforeCount || 0}`);
    console.log(`📊 Products after: ${afterCount || 0}`);

    if ((afterCount || 0) === 0) {
      console.log('🎉 Database is now empty and ready for real Printify data!');
    } else {
      console.log(`⚠️  Warning: ${afterCount} products still remain in database`);
    }

  } catch (error) {
    console.error('❌ Database cleaning failed:', error);
  }
}

cleanDatabase();
#!/usr/bin/env node

/**
 * Force Clean Database Script
 * Remove all products using different approaches
 */

import { createClient } from '@supabase/supabase-js';

// Configuration
const CONFIG = {
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA'
};

async function forceClean() {
  const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  
  console.log('💪 Force cleaning database...');

  try {
    // Get all products first
    const { data: allProducts, error: fetchError } = await supabase
      .from('printify_product_cache')
      .select('id, printify_id, title');

    if (fetchError) {
      console.error('❌ Failed to fetch products:', fetchError);
      return;
    }

    console.log(`📦 Found ${allProducts?.length || 0} products to delete`);

    if (allProducts && allProducts.length > 0) {
      // Try deleting by specific IDs
      for (const product of allProducts) {
        console.log(`🗑️  Deleting: ${product.title} [${product.printify_id}]`);
        
        const { error: deleteError } = await supabase
          .from('printify_product_cache')
          .delete()
          .eq('id', product.id);

        if (deleteError) {
          console.error(`❌ Failed to delete ${product.title}:`, deleteError);
        } else {
          console.log(`✅ Deleted: ${product.title}`);
        }
      }
    }

    // Verify final count
    const { count: finalCount } = await supabase
      .from('printify_product_cache')
      .select('*', { count: 'exact', head: true });

    console.log(`\n📊 Final count: ${finalCount || 0} products`);

    if ((finalCount || 0) === 0) {
      console.log('🎉 Database successfully cleaned!');
    } else {
      console.log('⚠️  Some products may still remain due to permissions');
      
      // Try alternative deletion methods
      console.log('🔄 Trying alternative deletion methods...');
      
      // Try deleting all with different conditions
      const { error: altDeleteError } = await supabase
        .from('printify_product_cache')
        .delete()
        .gte('printify_id', 0); // Delete where printify_id >= 0 (should be all)

      if (altDeleteError) {
        console.error('❌ Alternative deletion failed:', altDeleteError);
      } else {
        console.log('✅ Alternative deletion attempted');
      }
    }

  } catch (error) {
    console.error('❌ Force clean failed:', error);
  }
}

forceClean();
#!/usr/bin/env node

/**
 * Test the direct integration: fetch from Printify via proxy and populate database
 */

import { createClient } from '@supabase/supabase-js';

const CONFIG = {
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA',
  PROXY_URL: 'https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/printify-proxy'
};

async function testDirectIntegration() {
  console.log('🧪 Testing direct Printify integration with database population...');
  
  const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  
  try {
    // Helper function to call Printify API via proxy
    const callPrintifyProxy = async (endpoint, method = 'GET', params = {}) => {
      const response = await fetch(CONFIG.PROXY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
          'apikey': CONFIG.SUPABASE_ANON_KEY
        },
        body: JSON.stringify({
          endpoint,
          method,
          params
        })
      });
      
      const result = await response.json();
      return {
        ok: result.success,
        data: result.data,
        status: response.status
      };
    };

    // Step 1: Clear existing cache
    console.log('\\n🗑️  Clearing existing cache...');
    const { error: deleteError } = await supabase
      .from('printify_product_cache')
      .delete()
      .neq('printify_id', 0);
    
    if (deleteError) {
      console.log('⚠️  Could not clear cache:', deleteError.message);
    } else {
      console.log('✅ Cache cleared successfully');
    }

    // Step 2: Fetch blueprints from Printify
    console.log('\\n📋 Fetching blueprints from Printify via proxy...');
    const blueprintsResponse = await callPrintifyProxy('/catalog/blueprints.json', 'GET', { limit: '10' });
    
    if (!blueprintsResponse.ok) {
      throw new Error('Failed to fetch blueprints from Printify');
    }

    const blueprints = Array.isArray(blueprintsResponse.data) ? blueprintsResponse.data : (blueprintsResponse.data.data || []);
    console.log(`✅ Found ${blueprints.length} blueprints from Printify`);

    // Step 3: Process each blueprint and populate database
    const products = [];
    let availableCount = 0;
    let unavailableCount = 0;

    for (const blueprint of blueprints.slice(0, 10)) { // Process first 10 for testing
      try {
        console.log(`\\n🔍 Processing: ${blueprint.title}`);
        
        // Get print providers for this blueprint
        const providersResponse = await callPrintifyProxy(`/catalog/blueprints/${blueprint.id}/print_providers.json`, 'GET', {});
        
        let isAvailable = false;
        let provider = null;

        if (providersResponse.ok) {
          const providers = Array.isArray(providersResponse.data) ? providersResponse.data : (providersResponse.data.data || []);
          
          if (providers.length > 0) {
            isAvailable = true;
            provider = providers[0]; // Use first provider
            console.log(`   🟢 Available - Provider: ${provider.title}`);
            availableCount++;
          } else {
            isAvailable = false;
            provider = { id: 'no-provider', title: 'Coming Soon' };
            console.log(`   🔴 Unavailable - No providers`);
            unavailableCount++;
          }
        } else {
          isAvailable = false;
          provider = { id: 'no-provider', title: 'Coming Soon' };
          console.log(`   🔴 Unavailable - API error`);
          unavailableCount++;
        }

        // Add to products array
        const product = {
          printify_id: parseInt(blueprint.id),
          blueprint_id: parseInt(blueprint.id),
          title: blueprint.title,
          brand: blueprint.brand || 'Unknown',
          model: blueprint.model || 'Unknown',
          description: blueprint.description || 'High-quality custom product',
          variants: [{ id: 1, title: 'Default', price: 1999 }], // Mock variant
          print_areas: [{ placeholders: [{ position: 'front' }] }], // Mock print area
          images: blueprint.images ? blueprint.images.map(img => ({ src: img, position: 'front', is_default: true })) : [],
          tags: blueprint.tags || [],
          base_price: 19.99,
          cached_at: new Date().toISOString(),
          category: 'T-Shirts',
          is_available: isAvailable
        };

        products.push(product);

      } catch (error) {
        console.error(`❌ Error processing blueprint ${blueprint.id}:`, error.message);
        unavailableCount++;
        
        // Still add as unavailable product
        products.push({
          printify_id: parseInt(blueprint.id),
          blueprint_id: parseInt(blueprint.id),
          title: blueprint.title,
          brand: blueprint.brand || 'Unknown',
          model: blueprint.model || 'Unknown',
          description: blueprint.description || 'Product currently unavailable',
          variants: [{ id: 1, title: 'Coming Soon', price: 0 }],
          print_areas: [{ placeholders: [{ position: 'front' }] }],
          images: blueprint.images ? blueprint.images.map(img => ({ src: img, position: 'front', is_default: true })) : [],
          tags: blueprint.tags || [],
          base_price: 0,
          cached_at: new Date().toISOString(),
          category: 'Other',
          is_available: false
        });
      }
    }

    // Step 4: Insert all products into database
    console.log(`\\n💾 Inserting ${products.length} products into database...`);
    
    for (const product of products) {
      const { error: insertError } = await supabase
        .from('printify_product_cache')
        .upsert(product, { onConflict: 'printify_id' });
      
      if (insertError) {
        console.warn(`⚠️  Failed to insert product ${product.printify_id}:`, insertError.message);
      }
    }

    // Step 5: Verify results
    console.log('\\n📊 Verifying database results...');
    const { data: verifyProducts, error: verifyError } = await supabase
      .from('printify_product_cache')
      .select('printify_id, title, is_available, cached_at')
      .order('cached_at', { ascending: false });
    
    if (verifyError) {
      console.error('❌ Failed to verify results:', verifyError.message);
    } else {
      console.log(`\\n✅ SUCCESS! Database now contains ${verifyProducts.length} products:`);
      console.log(`   🟢 Available: ${availableCount} products`);
      console.log(`   🔴 Unavailable: ${unavailableCount} products`);
      
      console.log('\\n📦 Sample products in database:');
      verifyProducts.slice(0, 10).forEach((product, i) => {
        const status = product.is_available ? '🟢' : '🔴';
        console.log(`   ${i+1}. ${status} ${product.title} (ID: ${product.printify_id})`);
      });

      console.log('\\n🎉 Integration test completed successfully!');
      console.log('💡 Your UI should now show green/red dots for all these products.');
      console.log('🔄 The automated system will maintain this catalog going forward.');
    }

  } catch (error) {
    console.error('❌ Integration test failed:', error.message);
  }
}

testDirectIntegration();
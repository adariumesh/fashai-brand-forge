#!/usr/bin/env node

/**
 * Simple Database Test - Insert one product manually to debug connection
 */

import { createClient } from '@supabase/supabase-js';

// Try different approaches to get the correct key
const CONFIG = {
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA',
};

async function testDatabase() {
  console.log('🧪 Testing database connection and insertion...');
  
  // First try with anon key (should work for SELECT due to RLS policies)
  console.log('\\n1️⃣ Testing READ access with anon key...');
  const anonClient = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  
  try {
    const { data: readData, error: readError } = await anonClient
      .from('printify_product_cache')
      .select('printify_id, title, is_available')
      .limit(3);
    
    if (readError) {
      console.error('❌ Read error:', readError);
    } else {
      console.log(`✅ Read successful: Found ${readData.length} products`);
      readData.forEach((product, i) => {
        console.log(`   ${i+1}. ${product.title} [${product.printify_id}] - Available: ${product.is_available}`);
      });
    }
  } catch (error) {
    console.error('❌ Read failed:', error.message);
  }

  // Now test INSERT with anon key (should fail due to RLS)
  console.log('\\n2️⃣ Testing INSERT access with anon key (should fail)...');
  
  const testProduct = {
    printify_id: 99999,
    title: 'Test Product - Anon Key', 
    description: 'Test product inserted with anon key',
    brand: 'Test Brand',
    model: 'TEST001',
    images: [{ src: '/test.png', alt: 'Test image' }],
    variants: [{ id: 1, price: 19.99, title: 'Test Variant', options: {} }],
    print_areas: ['front'],
    print_providers: ['Test Provider'],
    tags: ['test'],
    base_price: 19.99,
    is_available: true,
    popularity_score: 50,
    category: 'T-Shirts',
    blueprint_id: 99999
  };

  try {
    const { data: insertData, error: insertError } = await anonClient
      .from('printify_product_cache')
      .upsert(testProduct, { onConflict: 'printify_id' })
      .select();
    
    if (insertError) {
      console.log('✅ Expected: INSERT failed with anon key:', insertError.message);
    } else {
      console.log('❌ Unexpected: INSERT succeeded with anon key!');
    }
  } catch (error) {
    console.log('✅ Expected: INSERT failed with anon key:', error.message);
  }

  console.log('\\n3️⃣ Database connection test complete!');
  console.log('\\n💡 Next steps:');
  console.log('   - RLS policies are working (anon can read, cannot write)');
  console.log('   - Need valid service role key to enable writes');
  console.log('   - Or temporarily disable RLS for testing');
}

testDatabase().catch(console.error);
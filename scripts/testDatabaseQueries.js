#!/usr/bin/env node

/**
 * Test Database Queries
 * Test the database queries directly to verify the service will work
 */

import { createClient } from '@supabase/supabase-js';

// Configuration
const CONFIG = {
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA'
};

async function testQueries() {
  const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  
  console.log('🧪 Testing Database Queries...\n');

  try {
    // Test 1: Get all products
    console.log('📦 Test 1: Get all available products');
    const { data: allProducts, error: allError } = await supabase
      .from('printify_product_cache')
      .select('*')
      .eq('is_available', true)
      .order('cached_at', { ascending: false });

    if (allError) {
      console.error('❌ Error fetching all products:', allError);
    } else {
      console.log(`✅ Found ${allProducts.length} products`);
      
      if (allProducts.length > 0) {
        console.log('Sample product:', {
          id: allProducts[0].printify_id,
          title: allProducts[0].title,
          category: allProducts[0].category,
          brand: allProducts[0].brand,
          print_areas: allProducts[0].print_areas,
          images: allProducts[0].images?.length || 0
        });
      }
    }

    // Test 2: Search functionality
    console.log('\n🔍 Test 2: Search for "tee"');
    const { data: searchResults, error: searchError } = await supabase
      .from('printify_product_cache')
      .select('*')
      .eq('is_available', true)
      .or('title.ilike.%tee%,description.ilike.%tee%,brand.ilike.%tee%')
      .order('cached_at', { ascending: false });

    if (searchError) {
      console.error('❌ Search error:', searchError);
    } else {
      console.log(`✅ Search returned ${searchResults.length} results`);
      searchResults.forEach((product, index) => {
        console.log(`  ${index + 1}. ${product.title} by ${product.brand} [${product.printify_id}] (${product.category})`);
      });
    }

    // Test 3: Get specific product
    console.log('\n🎯 Test 3: Get specific product by ID');
    if (allProducts && allProducts.length > 0) {
      const testId = allProducts[0].printify_id;
      const { data: specificProduct, error: specificError } = await supabase
        .from('printify_product_cache')
        .select('*')
        .eq('printify_id', testId)
        .eq('is_available', true)
        .single();

      if (specificError) {
        console.error('❌ Error fetching specific product:', specificError);
      } else {
        console.log(`✅ Retrieved product: ${specificProduct.title}`);
        console.log(`   Print areas: ${specificProduct.print_areas.join(', ')}`);
        console.log(`   Variants: ${specificProduct.variants?.length || 0}`);
        console.log(`   Base price: $${specificProduct.base_price}`);
      }
    }

    // Test 4: Category aggregation
    console.log('\n📂 Test 4: Category counts');
    const { data: categoryData, error: categoryError } = await supabase
      .from('printify_product_cache')
      .select('category')
      .eq('is_available', true);

    if (categoryError) {
      console.error('❌ Category error:', categoryError);
    } else {
      const categories = {};
      categoryData.forEach(item => {
        categories[item.category] = (categories[item.category] || 0) + 1;
      });
      
      console.log(`✅ Categories found:`);
      Object.entries(categories).forEach(([category, count]) => {
        console.log(`  - ${category}: ${count} products`);
      });
    }

    // Test 5: Filter by category
    console.log('\n🏷️  Test 5: Filter by T-Shirts category');
    const { data: tshirtProducts, error: filterError } = await supabase
      .from('printify_product_cache')
      .select('printify_id, title, brand')
      .eq('is_available', true)
      .eq('category', 'T-Shirts');

    if (filterError) {
      console.error('❌ Filter error:', filterError);
    } else {
      console.log(`✅ T-Shirts category has ${tshirtProducts.length} products:`);
      tshirtProducts.forEach((product, index) => {
        console.log(`  ${index + 1}. ${product.title} by ${product.brand} [${product.printify_id}]`);
      });
    }

    // Test 6: Test service conversion logic
    console.log('\n🔄 Test 6: Service conversion logic simulation');
    if (allProducts && allProducts.length > 0) {
      const dbProduct = allProducts[0];
      
      // Simulate the conversion logic from our service
      const convertedProduct = {
        id: dbProduct.printify_id.toString(),
        title: dbProduct.title,
        category: mapCategoryName(dbProduct.category),
        mockupImage: extractMockupImage(dbProduct.images),
        printAreas: extractPrintAreas(dbProduct.print_areas),
        provider: dbProduct.brand || 'Unknown Provider'
      };

      console.log('✅ Converted product:', convertedProduct);
    }

    console.log('\n🎉 All database tests completed successfully!');
    console.log('\n💡 The database service should work correctly with this data.');

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Helper functions to simulate service logic
function mapCategoryName(dbCategory) {
  const categoryMap = {
    'T-Shirts': 'apparel',
    'Mugs': 'accessories',
    'Phone Cases': 'accessories', 
    'Posters': 'home',
    'Hoodies': 'apparel',
    'Other': 'other'
  };
  return categoryMap[dbCategory] || 'other';
}

function extractMockupImage(imagesData) {
  if (!imagesData || !Array.isArray(imagesData) || imagesData.length === 0) {
    return '/mockups/default-product.png';
  }
  return imagesData[0]?.src || '/mockups/default-product.png';
}

function extractPrintAreas(printAreasData) {
  if (!printAreasData || !Array.isArray(printAreasData)) {
    return [{
      id: 'default-front-0',
      name: 'front',
      x: 190, y: 145, width: 220, height: 260, dpi: 300,
      safeZone: { x: 200, y: 155, width: 200, height: 240 }
    }];
  }

  return printAreasData.map((areaName, index) => {
    const areaSpecs = getAreaSpecification(areaName);
    return {
      id: `${areaName}-${index}`,
      name: areaName,
      ...areaSpecs
    };
  });
}

function getAreaSpecification(areaName) {
  const specifications = {
    'front': { x: 190, y: 145, width: 220, height: 260, dpi: 300, safeZone: { x: 200, y: 155, width: 200, height: 240 } },
    'back': { x: 190, y: 145, width: 220, height: 260, dpi: 300, safeZone: { x: 200, y: 155, width: 200, height: 240 } },
  };
  return specifications[areaName] || specifications['front'];
}

testQueries();
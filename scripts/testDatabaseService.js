#!/usr/bin/env node

/**
 * Test Database Service
 * Test all the methods of the database service
 */

// Import the database service - but we need to convert to CommonJS style
import { printifyCache } from '../src/lib/printifyDatabaseCache.js';

async function testDatabaseService() {
  console.log('🧪 Testing Database Service...\n');

  try {
    // Test 1: Get all products
    console.log('📦 Test 1: Get all products');
    const allProducts = await printifyCache.getAllProducts();
    console.log(`✅ Found ${allProducts.length} products`);
    
    if (allProducts.length > 0) {
      console.log('Sample product:', {
        id: allProducts[0].id,
        title: allProducts[0].title,
        category: allProducts[0].category,
        provider: allProducts[0].provider
      });
    }

    // Test 2: Search functionality
    console.log('\n🔍 Test 2: Search functionality');
    const searchResults = await printifyCache.searchProducts('tee');
    console.log(`✅ Search for "tee" returned ${searchResults.length} results`);
    
    if (searchResults.length > 0) {
      searchResults.forEach((product, index) => {
        console.log(`  ${index + 1}. ${product.title} (${product.id}) - ${product.category}`);
      });
    }

    // Test 3: Get specific product
    console.log('\n🎯 Test 3: Get specific product');
    if (allProducts.length > 0) {
      const firstProduct = await printifyCache.getProduct(allProducts[0].id);
      if (firstProduct) {
        console.log(`✅ Retrieved product: ${firstProduct.title}`);
        console.log(`   Print areas: ${firstProduct.printAreas.map(area => area.name).join(', ')}`);
      } else {
        console.log('❌ Failed to retrieve specific product');
      }
    }

    // Test 4: Get categories
    console.log('\n📂 Test 4: Get categories');
    const categories = await printifyCache.getCategories();
    console.log(`✅ Found ${categories.length} categories:`);
    categories.forEach(cat => {
      console.log(`  - ${cat.displayName}: ${cat.count} products`);
    });

    // Test 5: Get products by category
    console.log('\n🏷️  Test 5: Get products by category');
    if (categories.length > 0) {
      const categoryProducts = await printifyCache.getProductsByCategory(categories[0].name);
      console.log(`✅ Category "${categories[0].displayName}" has ${categoryProducts.length} products`);
    }

    // Test 6: Get cache stats
    console.log('\n📊 Test 6: Get cache stats');
    const stats = await printifyCache.getStats();
    console.log(`✅ Cache stats:`, {
      totalProducts: stats.totalProducts,
      version: stats.version
    });

    // Test 7: Print areas and surfaces
    console.log('\n📐 Test 7: Print areas and surfaces');
    if (allProducts.length > 0) {
      const productId = allProducts[0].id;
      const printAreas = await printifyCache.getPrintAreas(productId);
      const surfaces = await printifyCache.getPrintSurfaces(productId);
      const hasMultiple = await printifyCache.hasMultipleSurfaces(productId);
      
      console.log(`✅ Product ${productId}:`);
      console.log(`   Print areas: ${printAreas.length} (${printAreas.map(a => a.name).join(', ')})`);
      console.log(`   Surfaces: ${surfaces.join(', ')}`);
      console.log(`   Multiple surfaces: ${hasMultiple}`);
    }

    // Test 8: Canvas compatibility
    console.log('\n🎨 Test 8: Canvas compatibility');
    if (allProducts.length > 0) {
      const canvasProduct = await printifyCache.getProductForCanvas(allProducts[0].id);
      if (canvasProduct) {
        console.log(`✅ Canvas product:`, {
          name: canvasProduct.name,
          colors: canvasProduct.colors.length,
          sizes: canvasProduct.sizes.length,
          price: canvasProduct.price,
          frontPrintArea: `${canvasProduct.frontPrintArea.width}x${canvasProduct.frontPrintArea.height}`
        });
      }
    }

    console.log('\n🎉 All tests completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testDatabaseService();
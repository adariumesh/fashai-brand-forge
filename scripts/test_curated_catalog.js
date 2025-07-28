// Test Script for Curated Apparel Catalog
// Run this to verify the new filtering logic works correctly

const SUPABASE_URL = 'https://nfqvhexieeqbrounrswl.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA';

async function testCuratedCatalog() {
  console.log('🧪 Testing Curated Apparel & Accessories Catalog');
  console.log('='.repeat(60));
  
  console.log(`🎯 Testing URL: ${SUPABASE_URL}`);
  console.log(`🔑 Using API Key: ${SUPABASE_KEY.substring(0, 20)}...`);
  
  try {
    // Test the updated catalog API
    console.log('📦 Calling curated catalog API...');
    
    const response = await fetch(`${SUPABASE_URL}/functions/v1/get-product-catalog`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'apikey': SUPABASE_KEY
      },
      body: JSON.stringify({
        force_refresh: true,
        limit: 50
      })
    });
    
    const result = await response.json();
    
    if (!result.success) {
      console.error('❌ API call failed:', result.error);
      return;
    }
    
    console.log('✅ API call successful!');
    console.log(`📊 Total products returned: ${result.products.length}`);
    
    // Analyze the categories
    const categoryStats = {};
    const genderStats = { mens: 0, womens: 0, unisex: 0 };
    
    result.products.forEach(product => {
      const category = product.category || 'Other';
      categoryStats[category] = (categoryStats[category] || 0) + 1;
      
      // Analyze gender distribution
      const title = product.title.toLowerCase();
      if (title.includes("men's") || title.includes('men')) {
        genderStats.mens++;
      } else if (title.includes("women's") || title.includes('women') || title.includes('ladies')) {
        genderStats.womens++;
      } else {
        genderStats.unisex++;
      }
    });
    
    console.log('\n📈 Category Breakdown:');
    console.log('-'.repeat(40));
    Object.entries(categoryStats)
      .sort(([,a], [,b]) => b - a)
      .forEach(([category, count]) => {
        console.log(`${category.padEnd(25)} ${count} products`);
      });
    
    console.log('\n👫 Gender Distribution:');
    console.log('-'.repeat(40));
    console.log(`Men's products:     ${genderStats.mens}`);
    console.log(`Women's products:   ${genderStats.womens}`);
    console.log(`Unisex products:    ${genderStats.unisex}`);
    
    console.log('\n🏷️  Sample Products:');
    console.log('-'.repeat(40));
    result.products.slice(0, 10).forEach((product, index) => {
      console.log(`${index + 1}. ${product.title}`);
      console.log(`   Category: ${product.category}`);
      console.log(`   Provider: ${product.print_provider_title}`);
      console.log(`   Available: ${product.is_available ? '✅' : '❌'}`);
      console.log('');
    });
    
    // Check quality of curation
    console.log('\n🔍 Curation Quality Check:');
    console.log('-'.repeat(40));
    
    const qualityProviders = ['bella', 'canvas', 'gildan', 'hanes', 'american apparel', 'next level'];
    const qualityCount = result.products.filter(product => {
      const text = `${product.title} ${product.print_provider_title}`.toLowerCase();
      return qualityProviders.some(provider => text.includes(provider));
    }).length;
    
    const apparelCount = result.products.filter(product => {
      const apparelCategories = ['T-Shirts', 'Hoodies', 'Sweatshirts', 'Long Sleeves', 'Tank Tops', 'Bottoms'];
      return apparelCategories.some(cat => product.category.includes(cat));
    }).length;
    
    const accessoryCount = result.products.filter(product => {
      return product.category.includes('Phone Cases') || product.category.includes('Socks');
    }).length;
    
    console.log(`Quality providers: ${qualityCount}/${result.products.length} (${(qualityCount/result.products.length*100).toFixed(1)}%)`);
    console.log(`Apparel products: ${apparelCount}/${result.products.length} (${(apparelCount/result.products.length*100).toFixed(1)}%)`);
    console.log(`Accessory products: ${accessoryCount}/${result.products.length} (${(accessoryCount/result.products.length*100).toFixed(1)}%)`);
    
    // Check for unwanted categories
    const unwantedCategories = result.products.filter(product => {
      const unwanted = ['Mugs', 'Posters', 'Other'];
      return unwanted.includes(product.category);
    });
    
    if (unwantedCategories.length > 0) {
      console.log(`\n⚠️  Found ${unwantedCategories.length} products in unwanted categories:`);
      unwantedCategories.slice(0, 5).forEach(product => {
        console.log(`   - ${product.title} (${product.category})`);
      });
    } else {
      console.log('\n✅ No unwanted categories found - filtering is working!');
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('🎯 CURATION SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total curated products: ${result.products.length}`);
    console.log(`Target range: 50-75 products`);
    console.log(`Status: ${result.products.length >= 50 && result.products.length <= 75 ? '✅ Perfect range' : result.products.length < 50 ? '⚠️  Could use more products' : '⚠️  Might be too many products'}`);
    console.log(`Quality score: ${(qualityCount/result.products.length*100).toFixed(1)}% from quality providers`);
    console.log(`Apparel focus: ${(apparelCount/result.products.length*100).toFixed(1)}% apparel products`);
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\nPossible issues:');
    console.log('- Check Supabase URL and API key');
    console.log('- Ensure edge functions are deployed');
    console.log('- Verify API endpoints are accessible');
  }
}

// Instructions for running the test
console.log(`
🔧 SETUP INSTRUCTIONS
====================

1. Update SUPABASE_URL and SUPABASE_KEY variables above
2. Run: node test_curated_catalog.js
3. Review the results to verify curation is working

Expected results:
- 50-75 total products
- 80%+ from quality providers (Bella+Canvas, Gildan, etc.)
- 90%+ apparel and accessories (no mugs, posters, etc.)
- Balanced men's/women's categories
`);

// Run the test immediately (ES module style)
testCuratedCatalog();
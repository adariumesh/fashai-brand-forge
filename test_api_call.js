// Quick API test for curated catalog
const fetch = require('node-fetch');

async function testAPI() {
  const url = 'https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/get-product-catalog';
  const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA';
  
  console.log('🧪 Testing Curated Catalog API...');
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`,
        'apikey': key
      },
      body: JSON.stringify({
        force_refresh: true,
        limit: 30
      })
    });
    
    const result = await response.json();
    
    console.log('📊 Response Status:', response.status);
    console.log('✅ Success:', result.success);
    console.log('📦 Products Found:', result.products?.length || 0);
    
    if (result.products && result.products.length > 0) {
      console.log('\n🏷️ Sample Products:');
      result.products.slice(0, 5).forEach((product, i) => {
        console.log(`${i+1}. ${product.title} (${product.category})`);
      });
      
      // Check curation quality
      const categories = {};
      result.products.forEach(p => {
        categories[p.category] = (categories[p.category] || 0) + 1;
      });
      
      console.log('\n📈 Categories:');
      Object.entries(categories).forEach(([cat, count]) => {
        console.log(`  ${cat}: ${count} products`);
      });
      
      // Check for unwanted categories
      const unwanted = ['Mugs', 'Posters', 'Other'];
      const foundUnwanted = result.products.filter(p => unwanted.includes(p.category));
      
      if (foundUnwanted.length === 0) {
        console.log('\n✅ CURATION SUCCESS: No unwanted categories found!');
      } else {
        console.log('\n⚠️ Found unwanted products:', foundUnwanted.length);
      }
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testAPI();
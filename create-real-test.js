// Create real test JSON with your actual Supabase asset
// Run with: node create-real-test.js

import fs from 'fs';

async function createRealTest() {
  const imageUrl = 'https://nfqvhexieeqbrounrswl.supabase.co/storage/v1/object/public/generated-images/435d0601-a678-4e57-868e-752206d82c7e/i-want-to-create-a-simple-cart-1753543605187-w9j7o6.png';
  
  try {
    console.log('📥 Fetching your real cart design image...');
    
    // Fetch the actual image from your Supabase Storage
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`);
    }
    
    // Convert to buffer then base64
    const buffer = await response.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    
    console.log(`✅ Image fetched successfully (${Math.round(buffer.byteLength / 1024)}KB)`);
    
    // Create test JSON matching the EXACT format your Library sends
    const testJson = {
      base64Image: `data:image/png;base64,${base64}`,  // With data URL prefix (your format)
      fileName: 'i-want-to-create-a-simple-cart.png'
    };
    
    // Also create the corrected format for manual testing
    const printifyDirectTest = {
      file_name: 'i-want-to-create-a-simple-cart.png',
      contents: base64  // Raw base64 (Printify's expected format)
    };
    
    // Write both formats
    fs.writeFileSync('library-format-test.json', JSON.stringify(testJson, null, 2));
    fs.writeFileSync('printify-direct-test.json', JSON.stringify(printifyDirectTest, null, 2));
    
    console.log('✅ Test files created:');
    console.log('  - library-format-test.json (for testing your Edge Function)');
    console.log('  - printify-direct-test.json (for direct Printify API testing)');
    
    console.log('\n🧪 Test your Edge Function with:');
    console.log('curl -X POST "http://localhost:54321/functions/v1/printify-image-upload" \\');
    console.log('  -H "Content-Type: application/json" \\');
    console.log('  -d @library-format-test.json');
    
    console.log('\n📊 Real image info:');
    console.log(`- Size: ${Math.round(buffer.byteLength / 1024)}KB`);
    console.log(`- Base64 length: ${base64.length} characters`);
    console.log(`- Source: ${imageUrl}`);
    console.log(`- Filename: i-want-to-create-a-simple-cart.png`);
    
  } catch (error) {
    console.error('❌ Error creating real test:', error);
  }
}

createRealTest();
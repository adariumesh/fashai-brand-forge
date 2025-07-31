// Generate test JSON for Printify upload with real image data
// Run with: node generate-test-json.js

const fs = require('fs');

async function generateTestJson() {
  const imageUrl = 'https://nfqvhexieeqbrounrswl.supabase.co/storage/v1/object/public/generated-images/435d0601-a678-4e57-868e-752206d82c7e/i-want-to-create-a-simple-cart-1753543605187-w9j7o6.png';
  
  try {
    console.log('📥 Fetching image from Supabase Storage...');
    
    // Fetch the image
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`);
    }
    
    // Convert to buffer then base64
    const buffer = await response.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const dataUrl = `data:image/png;base64,${base64}`;
    
    console.log(`✅ Image fetched successfully (${Math.round(buffer.byteLength / 1024)}KB)`);
    
    // Create test JSON
    const testJson = {
      base64Image: dataUrl,
      fileName: 'simple-cart-design.png'
    };
    
    // Write to file
    fs.writeFileSync('printify-test-payload.json', JSON.stringify(testJson, null, 2));
    
    console.log('✅ Test JSON generated: printify-test-payload.json');
    console.log('\n🧪 Test the function with:');
    console.log('curl -X POST "http://localhost:54321/functions/v1/printify-image-upload" \\');
    console.log('  -H "Content-Type: application/json" \\');
    console.log('  -d @printify-test-payload.json');
    
    console.log('\n📊 Image info:');
    console.log(`- Size: ${Math.round(buffer.byteLength / 1024)}KB`);
    console.log(`- Base64 length: ${base64.length} characters`);
    console.log(`- Source: ${imageUrl}`);
    
  } catch (error) {
    console.error('❌ Error generating test JSON:', error);
  }
}

generateTestJson();
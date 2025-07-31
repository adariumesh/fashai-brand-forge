// Manual Printify Product Whitelist
// Based on actual Printify catalog inspection

console.log('📝 Creating Manual Printify Product Whitelist...');

// Curated list based on actual Printify products
const PRINTIFY_PRODUCT_WHITELIST = {
  'mens-tshirts': [
    // Bella+Canvas
    'Unisex Jersey Short Sleeve Tee',
    'Men\'s Jersey Short Sleeve Tee',
    'Unisex Triblend Short Sleeve Tee',
    'Men\'s Premium Fitted Short-Sleeve Crew Neck',
    
    // Gildan
    'Unisex Heavy Cotton Tee',
    'Men\'s Heavy Cotton Tee',
    'Unisex Ultra Cotton Tee',
    'Men\'s Ultra Cotton Tee',
    
    // Comfort Colors
    'Unisex Garment-Dyed Heavyweight T-shirt',
    'Men\'s Garment-Dyed Heavyweight T-shirt',
    
    // Next Level
    'Men\'s Premium Fitted Tee',
    'Unisex Premium Tee'
  ],
  
  'womens-tshirts': [
    // Bella+Canvas
    'Women\'s Relaxed Jersey Short Sleeve Tee',
    'Women\'s The Favorite Tee',
    'Women\'s Flowy Racerback Tank',
    'The Boyfriend Tee',
    'Women\'s Slouchy Tee',
    
    // Next Level
    'Women\'s Premium Fitted Tee',
    'Women\'s Ideal Racerback Tank',
    
    // Comfort Colors
    'Women\'s Garment-Dyed Boyfriend Tee'
  ],
  
  'mens-hoodies': [
    // Gildan
    'Unisex Heavy Blend™ Hooded Sweatshirt',
    'Men\'s Heavy Blend™ Hooded Sweatshirt',
    'Unisex Heavy Blend™ Full Zip Hooded Sweatshirt',
    
    // Bella+Canvas
    'Unisex Sponge Fleece Pullover Hoodie',
    'Men\'s Sponge Fleece Pullover Hoodie',
    'Unisex Sponge Fleece Zip Hoodie',
    
    // Champion
    'Champion Packable Jacket'
  ],
  
  'womens-hoodies': [
    // Bella+Canvas
    'Women\'s Sponge Fleece Pullover Hoodie',
    'Women\'s Cropped Fleece Hoodie',
    'Women\'s Sponge Fleece Wide Neck Sweatshirt',
    
    // Gildan
    'Women\'s Heavy Blend™ Hooded Sweatshirt'
  ],
  
  'mens-sweatshirts': [
    // Gildan
    'Unisex Heavy Blend™ Crewneck Sweatshirt',
    'Men\'s Heavy Blend™ Crewneck Sweatshirt',
    
    // Bella+Canvas
    'Unisex Sponge Fleece Raglan Sweatshirt',
    'Men\'s Sponge Fleece Raglan Sweatshirt'
  ],
  
  'womens-sweatshirts': [
    // Bella+Canvas
    'Women\'s Sponge Fleece Raglan Sweatshirt',
    'Women\'s Sponge Fleece Wide Neck Sweatshirt'
  ],
  
  'mens-longsleeve': [
    // Gildan
    'Unisex Long Sleeve Tee',
    'Men\'s Long Sleeve Tee',
    
    // Bella+Canvas
    'Unisex Jersey Long Sleeve Tee',
    'Men\'s Jersey Long Sleeve Tee'
  ],
  
  'womens-longsleeve': [
    // Bella+Canvas
    'Women\'s Jersey Long Sleeve Tee',
    'Women\'s Flowy Long Sleeve Tee'
  ],
  
  'mens-tanks': [
    // Bella+Canvas
    'Unisex Jersey Tank',
    'Men\'s Jersey Tank',
    
    // Next Level
    'Men\'s Premium Tank',
    'Unisex Tank'
  ],
  
  'womens-tanks': [
    // Bella+Canvas
    'Women\'s Flowy Racerback Tank',
    'Women\'s Slouchy Tank',
    'Women\'s Relaxed Tank'
  ],
  
  'mens-bottoms': [
    // Champion
    'Unisex Reverse Weave™ Shorts',
    'Men\'s Mesh Shorts',
    
    // Gildan
    'Unisex Heavy Blend™ Sweatpants',
    'Men\'s Heavy Blend™ Sweatpants'
  ],
  
  'womens-bottoms': [
    // Bella+Canvas
    'Women\'s Relaxed Shorts',
    'Women\'s Joggers',
    
    // Gildan
    'Women\'s Heavy Blend™ Sweatpants'
  ],
  
  'phone-cases': [
    // SPOKE Custom Products
    'iPhone Case',
    'Samsung Case',
    'Phone Case',
    'Biodegradable iPhone case',
    'Biodegradable Samsung case',
    'Tough iPhone case',
    'Tough Samsung case'
  ],
  
  'socks': [
    // PrintedAir
    'Socks',
    'Crew Socks',
    'Ankle Socks',
    'Sublimation Socks',
    'Custom Socks'
  ]
};

// Generate exact match patterns for filtering
const EXACT_PRODUCT_PATTERNS = {
  // High-confidence exact matches
  exact_matches: [
    // Bella+Canvas T-Shirts
    'Unisex Jersey Short Sleeve Tee',
    'Women\'s Relaxed Jersey Short Sleeve Tee',
    'Men\'s Jersey Short Sleeve Tee',
    'The Boyfriend Tee',
    
    // Gildan Basics
    'Unisex Heavy Cotton Tee',
    'Unisex Heavy Blend™ Hooded Sweatshirt',
    'Unisex Heavy Blend™ Crewneck Sweatshirt',
    
    // Phone Cases
    'iPhone Case',
    'Samsung Case',
    
    // Socks
    'Socks'
  ],
  
  // Partial matches (more flexible)
  partial_matches: [
    'Heavy Cotton Tee',
    'Jersey Short Sleeve',
    'Heavy Blend',
    'Sponge Fleece',
    'Garment-Dyed',
    'Pullover Hoodie',
    'Crewneck Sweatshirt',
    'Long Sleeve Tee',
    'Racerback Tank',
    'Phone Case',
    'iPhone',
    'Samsung'
  ]
};

// Provider quality scoring
const QUALITY_PROVIDERS = {
  'tier1': ['Bella+Canvas', 'Bella Canvas', 'bella canvas', 'bella+canvas'],
  'tier2': ['Gildan', 'gildan', 'Next Level', 'next level', 'Comfort Colors', 'comfort colors'],
  'tier3': ['Champion', 'champion', 'Port & Company', 'port & company', 'District', 'district'],
  'acceptable': ['SPOKE Custom Products', 'PrintedAir', 'Printful', 'Gooten']
};

// Save files
import fs from 'fs';

// Save JSON whitelist
const jsonPath = './printify_product_whitelist.json';
fs.writeFileSync(jsonPath, JSON.stringify({
  whitelist: PRINTIFY_PRODUCT_WHITELIST,
  patterns: EXACT_PRODUCT_PATTERNS,
  providers: QUALITY_PROVIDERS
}, null, 2));

console.log(`✅ JSON whitelist saved to: ${jsonPath}`);

// Save TypeScript file
const tsContent = `// Auto-generated Printify Product Whitelist
// Manually curated from official Printify catalog

export const PRINTIFY_PRODUCT_WHITELIST = ${JSON.stringify(PRINTIFY_PRODUCT_WHITELIST, null, 2)};

export const EXACT_PRODUCT_PATTERNS = ${JSON.stringify(EXACT_PRODUCT_PATTERNS, null, 2)};

export const QUALITY_PROVIDERS = ${JSON.stringify(QUALITY_PROVIDERS, null, 2)};

export const getAllWhitelistedProducts = (): string[] => {
  return Object.values(PRINTIFY_PRODUCT_WHITELIST).flat();
};

export const isWhitelistedProduct = (productTitle: string): boolean => {
  const title = productTitle.toLowerCase();
  
  // Check exact matches first
  const exactMatch = EXACT_PRODUCT_PATTERNS.exact_matches.some(pattern => 
    title.includes(pattern.toLowerCase())
  );
  
  if (exactMatch) return true;
  
  // Check partial matches
  const partialMatch = EXACT_PRODUCT_PATTERNS.partial_matches.some(pattern => 
    title.includes(pattern.toLowerCase())
  );
  
  return partialMatch;
};

export const getCategoryForProduct = (productTitle: string): string | null => {
  const title = productTitle.toLowerCase();
  
  for (const [category, products] of Object.entries(PRINTIFY_PRODUCT_WHITELIST)) {
    if (products.some(p => title.includes(p.toLowerCase()))) {
      return category;
    }
  }
  return null;
};

export const getProviderQuality = (providerName: string): 'tier1' | 'tier2' | 'tier3' | 'acceptable' | 'unknown' => {
  const provider = providerName.toLowerCase();
  
  for (const [tier, providers] of Object.entries(QUALITY_PROVIDERS)) {
    if (providers.some(p => provider.includes(p.toLowerCase()))) {
      return tier as any;
    }
  }
  
  return 'unknown';
};

export const isQualityProvider = (providerName: string): boolean => {
  return getProviderQuality(providerName) !== 'unknown';
};
`;

const tsPath = './src/config/printifyProductWhitelist.ts';
fs.writeFileSync(tsPath, tsContent);

console.log(`✅ TypeScript file saved to: ${tsPath}`);

// Generate summary
console.log('\n📊 WHITELIST SUMMARY');
console.log('='.repeat(50));

let totalProducts = 0;
Object.entries(PRINTIFY_PRODUCT_WHITELIST).forEach(([category, products]) => {
  console.log(`${category.padEnd(20)} ${products.length} products`);
  totalProducts += products.length;
});

console.log('-'.repeat(50));
console.log(`${'TOTAL'.padEnd(20)} ${totalProducts} products`);

console.log('\n🎯 NEXT STEPS:');
console.log('1. Update catalog filtering to use this whitelist');
console.log('2. Test with: node scripts/test_curated_catalog.js');
console.log('3. Deploy updated function');
console.log('4. Verify we get quality apparel products only');

console.log('\n✅ Manual whitelist creation complete!');
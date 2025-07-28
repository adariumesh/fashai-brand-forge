// Manually Curated Printify Product Whitelist
// Based on actual Printify catalog inspection

export const PRINTIFY_PRODUCT_WHITELIST = {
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
  
  'phone-cases': [
    'iPhone Case',
    'Samsung Case',
    'Phone Case',
    'Biodegradable iPhone case',
    'Biodegradable Samsung case',
    'Tough iPhone case',
    'Tough Samsung case'
  ],
  
  'socks': [
    'Socks',
    'Crew Socks',
    'Ankle Socks',
    'Sublimation Socks',
    'Custom Socks'
  ]
};

export const EXACT_PRODUCT_PATTERNS = {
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

export const QUALITY_PROVIDERS = {
  'tier1': ['Bella+Canvas', 'Bella Canvas', 'bella canvas', 'bella+canvas'],
  'tier2': ['Gildan', 'gildan', 'Next Level', 'next level', 'Comfort Colors', 'comfort colors'],
  'tier3': ['Champion', 'champion', 'Port & Company', 'port & company', 'District', 'district'],
  'acceptable': ['SPOKE Custom Products', 'PrintedAir', 'Printful', 'Gooten']
};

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
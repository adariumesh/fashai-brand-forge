// Curated Catalog Configuration
// Defines the focused apparel and accessories approach

export interface CuratedCategory {
  id: string;
  name: string;
  displayName: string;
  description: string;
  keywords: string[];
  genderSpecific: boolean;
  priority: number; // 1 = highest priority
}

export interface QualityFilter {
  preferredProviders: string[];
  excludeKeywords: string[];
  minimumQualityScore: number;
}

// Curated Apparel Categories
export const APPAREL_CATEGORIES: CuratedCategory[] = [
  {
    id: 'mens-tshirts',
    name: "Men's T-Shirts",
    displayName: "Men's Tees",
    description: 'Classic and fitted t-shirts for men',
    keywords: ['shirt', 'tee', 't-shirt', 'men', 'male', 'guys'],
    genderSpecific: true,
    priority: 1
  },
  {
    id: 'womens-tshirts',
    name: "Women's T-Shirts",
    displayName: "Women's Tees",
    description: 'Stylish t-shirts and fitted tops for women',
    keywords: ['shirt', 'tee', 't-shirt', 'women', 'ladies', 'female'],
    genderSpecific: true,
    priority: 1
  },
  {
    id: 'mens-hoodies',
    name: "Men's Hoodies",
    displayName: "Men's Hoodies",
    description: 'Comfortable hoodies and zip-ups for men',
    keywords: ['hoodie', 'zip-up', 'pullover', 'men', 'male'],
    genderSpecific: true,
    priority: 2
  },
  {
    id: 'womens-hoodies',
    name: "Women's Hoodies",
    displayName: "Women's Hoodies",
    description: 'Cozy hoodies and sweatshirts for women',
    keywords: ['hoodie', 'zip-up', 'pullover', 'women', 'ladies'],
    genderSpecific: true,
    priority: 2
  },
  {
    id: 'mens-sweatshirts',
    name: "Men's Sweatshirts",
    displayName: "Men's Sweatshirts",
    description: 'Classic crew neck sweatshirts for men',
    keywords: ['sweatshirt', 'crew neck', 'men', 'male'],
    genderSpecific: true,
    priority: 3
  },
  {
    id: 'womens-sweatshirts',
    name: "Women's Sweatshirts",
    displayName: "Women's Sweatshirts",
    description: 'Comfortable sweatshirts for women',
    keywords: ['sweatshirt', 'crew neck', 'women', 'ladies'],
    genderSpecific: true,
    priority: 3
  },
  {
    id: 'mens-longsleeves',
    name: "Men's Long Sleeves",
    displayName: "Men's Long Sleeves",
    description: 'Long sleeve shirts for men',
    keywords: ['long sleeve', 'longsleeve', 'long-sleeve', 'men', 'male'],
    genderSpecific: true,
    priority: 4
  },
  {
    id: 'womens-longsleeves',
    name: "Women's Long Sleeves",
    displayName: "Women's Long Sleeves",
    description: 'Long sleeve tops for women',
    keywords: ['long sleeve', 'longsleeve', 'long-sleeve', 'women', 'ladies'],
    genderSpecific: true,
    priority: 4
  },
  {
    id: 'mens-tanks',
    name: "Men's Tank Tops",
    displayName: "Men's Tanks",
    description: 'Tank tops and sleeveless shirts for men',
    keywords: ['tank', 'tank top', 'sleeveless', 'muscle', 'men', 'male'],
    genderSpecific: true,
    priority: 5
  },
  {
    id: 'womens-tanks',
    name: "Women's Tank Tops",
    displayName: "Women's Tanks",
    description: 'Tank tops and sleeveless tops for women',
    keywords: ['tank', 'tank top', 'sleeveless', 'women', 'ladies'],
    genderSpecific: true,
    priority: 5
  },
  {
    id: 'mens-bottoms',
    name: "Men's Bottoms",
    displayName: "Men's Bottoms",
    description: 'Shorts, sweatpants, and joggers for men',
    keywords: ['shorts', 'sweatpants', 'joggers', 'pants', 'men', 'male'],
    genderSpecific: true,
    priority: 6
  },
  {
    id: 'womens-bottoms',
    name: "Women's Bottoms",
    displayName: "Women's Bottoms",
    description: 'Shorts, leggings, and comfortable bottoms for women',
    keywords: ['shorts', 'sweatpants', 'joggers', 'leggings', 'women', 'ladies'],
    genderSpecific: true,
    priority: 6
  }
];

// Accessory Categories
export const ACCESSORY_CATEGORIES: CuratedCategory[] = [
  {
    id: 'phone-cases',
    name: 'Phone Cases',
    displayName: 'Phone Cases',
    description: 'Protective cases for iPhone and Android phones',
    keywords: ['phone case', 'case', 'cover', 'iphone', 'samsung', 'android'],
    genderSpecific: false,
    priority: 1
  },
  {
    id: 'socks',
    name: 'Socks',
    displayName: 'Socks',
    description: 'Comfortable socks in various styles',
    keywords: ['socks', 'sock', 'crew sock', 'ankle sock', 'no-show'],
    genderSpecific: false,
    priority: 2
  }
];

// Combined categories list
export const ALL_CURATED_CATEGORIES = [
  ...APPAREL_CATEGORIES,
  ...ACCESSORY_CATEGORIES
].sort((a, b) => a.priority - b.priority);

// Quality filters for product curation
export const QUALITY_FILTERS: QualityFilter = {
  preferredProviders: [
    'bella+canvas',
    'bella canvas',
    'gildan',
    'hanes',
    'american apparel',
    'next level',
    'port & company',
    'district',
    'anvil'
  ],
  excludeKeywords: [
    'baby', 'toddler', 'infant', 'kids', 'youth', 'child',
    'vintage', 'distressed', 'tie-dye', 'bleached',
    'custom cut', 'oversized', 'cropped', 'fitted',
    'plus size', 'big & tall', 'maternity',
    'costume', 'halloween', 'christmas'
  ],
  minimumQualityScore: 0.7
};

// Target catalog size
export const CATALOG_TARGETS = {
  totalProducts: 75,           // Target total curated products
  maxPerCategory: 8,           // Maximum products per category
  minPerCategory: 2,           // Minimum products per category
  priorityCategories: [        // Categories to prioritize
    'mens-tshirts',
    'womens-tshirts', 
    'mens-hoodies',
    'womens-hoodies',
    'phone-cases'
  ]
};

// Helper functions for curation
export const getCategoryByKeywords = (text: string): CuratedCategory | null => {
  const lowerText = text.toLowerCase();
  
  for (const category of ALL_CURATED_CATEGORIES) {
    const matchesKeywords = category.keywords.every(keyword => 
      lowerText.includes(keyword.toLowerCase())
    );
    
    if (matchesKeywords) {
      return category;
    }
  }
  
  return null;
};

export const isQualityProduct = (title: string, provider: string, description: string = ''): boolean => {
  const text = `${title} ${provider} ${description}`.toLowerCase();
  
  // Check for preferred providers
  const hasPreferredProvider = QUALITY_FILTERS.preferredProviders.some(
    provider => text.includes(provider.toLowerCase())
  );
  
  // Check for excluded keywords
  const hasExcludedKeywords = QUALITY_FILTERS.excludeKeywords.some(
    keyword => text.includes(keyword.toLowerCase())
  );
  
  return hasPreferredProvider && !hasExcludedKeywords;
};

export const getDisplayCategories = (): Array<{name: string, displayName: string, count: number}> => {
  return ALL_CURATED_CATEGORIES.map(category => ({
    name: category.id,
    displayName: category.displayName,
    count: 0 // Will be populated by actual product counts
  }));
};

// Configuration for canvas templates per category
export const CANVAS_TEMPLATES = {
  'mens-tshirts': {
    templateId: 'men-tshirt-standard',
    printAreas: ['front', 'back'],
    recommendedSize: { width: 280, height: 320 },
    safeZone: { margin: 20 }
  },
  'womens-tshirts': {
    templateId: 'women-tshirt-fitted',
    printAreas: ['front', 'back'],
    recommendedSize: { width: 260, height: 300 },
    safeZone: { margin: 18 }
  },
  'mens-hoodies': {
    templateId: 'men-hoodie-standard',
    printAreas: ['front', 'back'],
    recommendedSize: { width: 300, height: 350 },
    safeZone: { margin: 25 }
  },
  'phone-cases': {
    templateId: 'phone-case-standard',
    printAreas: ['back'],
    recommendedSize: { width: 180, height: 320 },
    safeZone: { margin: 15 }
  }
  // Add more templates as needed
};

export default {
  APPAREL_CATEGORIES,
  ACCESSORY_CATEGORIES,
  ALL_CURATED_CATEGORIES,
  QUALITY_FILTERS,
  CATALOG_TARGETS,
  CANVAS_TEMPLATES,
  getCategoryByKeywords,
  isQualityProduct,
  getDisplayCategories
};
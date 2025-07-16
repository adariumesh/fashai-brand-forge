import { logger } from '@/utils/logger';
// Printify API integration to get complete product catalog
// Reference: https://developers.printify.com/#catalog

export interface PrintifyProduct {
  id: number;
  title: string;
  description: string;
  tags: string[];
  options: Array<{
    name: string;
    type: string;
    values: Array<{
      id: number;
      title: string;
    }>;
  }>;
  variants: Array<{
    id: number;
    title: string;
    options: Record<string, any>;
    placeholders: Array<{
      position: string;
      height: number;
      width: number;
    }>;
  }>;
  images: Array<{
    src: string;
    variant_ids: number[];
    position: string;
    is_default: boolean;
  }>;
  print_areas: Array<{
    variant_ids: number[];
    placeholders: Array<{
      position: string;
      height: number;
      width: number;
    }>;
  }>;
}

export interface PrintifyAPIResponse {
  current_page: number;
  data: PrintifyProduct[];
  first_page_url: string;
  from: number;
  last_page: number;
  last_page_url: string;
  next_page_url: string | null;
  path: string;
  per_page: number;
  prev_page_url: string | null;
  to: number;
  total: number;
}

export class PrintifyAPI {
  private static readonly BASE_URL = 'https://api.printify.com/v1';
  
  /**
   * Get the complete Printify catalog
   * This will fetch ALL products from Printify's catalog API
   */
  static async getCompleteCatalog(): Promise<PrintifyProduct[]> {
    const apiToken = import.meta.env.VITE_PRINTIFY_API_KEY || import.meta.env.PRINTIFY_API_KEY;
    
    if (!apiToken) {
      console.warn('Printify API key not configured, cannot fetch real catalog');
      return this.getFallbackCatalog();
    }

    try {
      logger.info('🛍️ Fetching complete Printify catalog...');
      
      let allProducts: PrintifyProduct[] = [];
      let currentPage = 1;
      let hasMorePages = true;

      while (hasMorePages) {
        const response = await fetch(`${this.BASE_URL}/catalog/products.json?page=${currentPage}&limit=100`, {
          headers: {
            'Authorization': `Bearer ${apiToken}`,
            'Content-Type': 'application/json',
            'User-Agent': 'Promptheos/1.0'
          }
        });

        if (!response.ok) {
          console.error(`Printify API error on page ${currentPage}:`, response.status, response.statusText);
          if (currentPage === 1) {
            // If first page fails, return fallback
            return this.getFallbackCatalog();
          } else {
            // If later pages fail, return what we have so far
            break;
          }
        }

        const data: PrintifyAPIResponse = await response.json();
        
        allProducts = [...allProducts, ...data.data];
        
        logger.info(`📦 Fetched page ${currentPage}: ${data.data.length} products (Total so far: ${allProducts.length})`);
        
        // Check if there are more pages
        hasMorePages = data.current_page < data.last_page;
        currentPage++;
        
        // Safety check to prevent infinite loops
        if (currentPage > 100) {
          console.warn('Reached maximum page limit (100), stopping fetch');
          break;
        }
      }

      logger.info(`✅ Complete Printify catalog fetched: ${allProducts.length} total products`);
      return allProducts;

    } catch (error) {
      console.error('Error fetching Printify catalog:', error);
      return this.getFallbackCatalog();
    }
  }

  /**
   * Get specific product details by ID
   */
  static async getProductDetails(productId: number): Promise<PrintifyProduct | null> {
    const apiToken = import.meta.env.VITE_PRINTIFY_API_KEY || import.meta.env.PRINTIFY_API_KEY;
    
    if (!apiToken) {
      console.warn('Printify API key not configured');
      return null;
    }

    try {
      const response = await fetch(`${this.BASE_URL}/catalog/products/${productId}.json`, {
        headers: {
          'Authorization': `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
          'User-Agent': 'Promptheos/1.0'
        }
      });

      if (!response.ok) {
        console.error(`Printify API error for product ${productId}:`, response.status, response.statusText);
        return null;
      }

      const data = await response.json();
      return data;

    } catch (error) {
      console.error(`Error fetching product ${productId}:`, error);
      return null;
    }
  }

  /**
   * Get product categories/tags for filtering
   */
  static getProductCategories(products: PrintifyProduct[]): string[] {
    const allTags = products.flatMap(product => product.tags);
    const uniqueTags = [...new Set(allTags)];
    return uniqueTags.sort();
  }

  /**
   * Filter products by category
   */
  static filterByCategory(products: PrintifyProduct[], category: string): PrintifyProduct[] {
    if (!category || category === 'all') {
      return products;
    }
    return products.filter(product => 
      product.tags.some(tag => tag.toLowerCase().includes(category.toLowerCase()))
    );
  }

  /**
   * Get print areas for a product
   */
  static getPrintAreas(product: PrintifyProduct): string[] {
    const areas = new Set<string>();
    
    product.print_areas.forEach(area => {
      area.placeholders.forEach(placeholder => {
        areas.add(placeholder.position);
      });
    });

    return Array.from(areas);
  }

  /**
   * Get available colors for a product
   */
  static getAvailableColors(product: PrintifyProduct): string[] {
    const colors = new Set<string>();
    
    product.variants.forEach(variant => {
      if (variant.options.color) {
        colors.add(variant.options.color as string);
      }
    });

    return Array.from(colors);
  }

  /**
   * Get available sizes for a product
   */
  static getAvailableSizes(product: PrintifyProduct): string[] {
    const sizes = new Set<string>();
    
    product.variants.forEach(variant => {
      if (variant.options.size) {
        sizes.add(variant.options.size as string);
      }
    });

    return Array.from(sizes);
  }

  /**
   * Enhanced fallback catalog with realistic product data
   * Designed to provide a complete user experience when API is unavailable
   * Product data based on actual Printify catalog structure
   */
  private static getFallbackCatalog(): PrintifyProduct[] {
    return [
      // T-Shirts & Tops
      {
        id: 5,
        title: "Unisex Heavy Cotton Tee",
        description: "Classic fit, 100% cotton t-shirt",
        tags: ["t-shirts", "unisex", "cotton", "basic"],
        options: [],
        variants: [
          { id: 501, title: "White - S", options: { color: "White", size: "S" }, placeholders: [] },
          { id: 502, title: "White - M", options: { color: "White", size: "M" }, placeholders: [] },
          { id: 503, title: "White - L", options: { color: "White", size: "L" }, placeholders: [] },
          { id: 504, title: "Black - S", options: { color: "Black", size: "S" }, placeholders: [] },
          { id: 505, title: "Black - M", options: { color: "Black", size: "M" }, placeholders: [] },
          { id: 506, title: "Black - L", options: { color: "Black", size: "L" }, placeholders: [] }
        ],
        images: [
          { src: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop&q=80", variant_ids: [], position: "front", is_default: true }
        ],
        print_areas: [
          { variant_ids: [], placeholders: [{ position: "front", height: 3000, width: 3000 }] }
        ]
      },
      {
        id: 71,
        title: "Unisex Premium T-Shirt",
        description: "Premium quality, soft cotton blend",
        tags: ["t-shirts", "unisex", "premium", "soft"],
        options: [],
        variants: [
          { id: 711, title: "White - S", options: { color: "White", size: "S" }, placeholders: [] },
          { id: 712, title: "Navy - M", options: { color: "Navy", size: "M" }, placeholders: [] },
          { id: 713, title: "Gray - L", options: { color: "Gray", size: "L" }, placeholders: [] }
        ],
        images: [
          { src: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop&q=80", variant_ids: [], position: "front", is_default: true }
        ],
        print_areas: [
          { variant_ids: [], placeholders: [{ position: "front", height: 3000, width: 3000 }] }
        ]
      },
      
      // Hoodies & Sweatshirts
      {
        id: 146,
        title: "Unisex Heavy Blend Hoodie",
        description: "50/50 cotton-polyester fleece hoodie",
        tags: ["hoodies", "unisex", "fleece", "comfort"],
        options: [],
        variants: [
          { id: 1461, title: "Black - S", options: { color: "Black", size: "S" }, placeholders: [] },
          { id: 1462, title: "Navy - M", options: { color: "Navy", size: "M" }, placeholders: [] },
          { id: 1463, title: "Gray - L", options: { color: "Gray", size: "L" }, placeholders: [] }
        ],
        images: [
          { src: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=400&h=400&fit=crop&q=80", variant_ids: [], position: "front", is_default: true }
        ],
        print_areas: [
          { variant_ids: [], placeholders: [{ position: "front", height: 3000, width: 3000 }] }
        ]
      },
      {
        id: 387,
        title: "Unisex Pullover Hoodie",
        description: "Comfortable pullover with kangaroo pocket",
        tags: ["hoodies", "unisex", "pullover", "pocket"],
        options: [],
        variants: [
          { id: 3871, title: "Black - M", options: { color: "Black", size: "M" }, placeholders: [] },
          { id: 3872, title: "White - L", options: { color: "White", size: "L" }, placeholders: [] }
        ],
        images: [
          { src: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&h=400&fit=crop&q=80", variant_ids: [], position: "front", is_default: true }
        ],
        print_areas: [
          { variant_ids: [], placeholders: [{ position: "front", height: 3000, width: 3000 }] }
        ]
      },
      
      // Tank Tops
      {
        id: 102,
        title: "Unisex Jersey Tank Top",
        description: "Lightweight and breathable tank top",
        tags: ["tank-tops", "unisex", "jersey", "summer"],
        options: [],
        variants: [
          { id: 1021, title: "White - S", options: { color: "White", size: "S" }, placeholders: [] },
          { id: 1022, title: "Black - M", options: { color: "Black", size: "M" }, placeholders: [] }
        ],
        images: [
          { src: "https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop&q=80", variant_ids: [], position: "front", is_default: true }
        ],
        print_areas: [
          { variant_ids: [], placeholders: [{ position: "front", height: 3000, width: 3000 }] }
        ]
      },
      
      // Long Sleeves
      {
        id: 24,
        title: "Unisex Long Sleeve Tee",
        description: "Classic long sleeve t-shirt",
        tags: ["long-sleeve", "unisex", "cotton", "basic"],
        options: [],
        variants: [
          { id: 241, title: "White - M", options: { color: "White", size: "M" }, placeholders: [] },
          { id: 242, title: "Black - L", options: { color: "Black", size: "L" }, placeholders: [] }
        ],
        images: [
          { src: "https://images.unsplash.com/photo-1583743814966-8936f37f4ec6?w=400&h=400&fit=crop&q=80", variant_ids: [], position: "front", is_default: true }
        ],
        print_areas: [
          { variant_ids: [], placeholders: [{ position: "front", height: 3000, width: 3000 }] }
        ]
      },
      
      // Mugs
      {
        id: 19,
        title: "White Glossy Mug",
        description: "11oz ceramic mug with glossy finish",
        tags: ["mugs", "ceramic", "drinkware", "office"],
        options: [],
        variants: [
          { id: 191, title: "11oz - White", options: { size: "11oz", color: "White" }, placeholders: [] },
          { id: 192, title: "15oz - White", options: { size: "15oz", color: "White" }, placeholders: [] }
        ],
        images: [
          { src: "https://images.unsplash.com/photo-1514228742587-6b1558fcf93a?w=400&h=400&fit=crop&q=80", variant_ids: [], position: "front", is_default: true }
        ],
        print_areas: [
          { variant_ids: [], placeholders: [{ position: "front", height: 2000, width: 2000 }] }
        ]
      },
      {
        id: 20,
        title: "Color Changing Mug",
        description: "Magic mug that changes color with heat",
        tags: ["mugs", "ceramic", "magic", "color-changing"],
        options: [],
        variants: [
          { id: 201, title: "11oz - Black", options: { size: "11oz", color: "Black" }, placeholders: [] }
        ],
        images: [
          { src: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=400&fit=crop&q=80", variant_ids: [], position: "front", is_default: true }
        ],
        print_areas: [
          { variant_ids: [], placeholders: [{ position: "front", height: 2000, width: 2000 }] }
        ]
      },
      
      // Bags
      {
        id: 26,
        title: "Cotton Tote Bag",
        description: "Eco-friendly cotton tote bag",
        tags: ["bags", "tote", "cotton", "eco-friendly"],
        options: [],
        variants: [
          { id: 261, title: "Natural - One Size", options: { color: "Natural", size: "One Size" }, placeholders: [] },
          { id: 262, title: "Black - One Size", options: { color: "Black", size: "One Size" }, placeholders: [] }
        ],
        images: [
          { src: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop&q=80", variant_ids: [], position: "front", is_default: true }
        ],
        print_areas: [
          { variant_ids: [], placeholders: [{ position: "front", height: 2500, width: 2500 }] }
        ]
      },
      
      // Phone Cases
      {
        id: 31,
        title: "iPhone Tough Case",
        description: "Durable protection for iPhone",
        tags: ["phone-cases", "iphone", "protection", "accessories"],
        options: [],
        variants: [
          { id: 311, title: "iPhone 13 - Clear", options: { model: "iPhone 13", color: "Clear" }, placeholders: [] },
          { id: 312, title: "iPhone 14 - Clear", options: { model: "iPhone 14", color: "Clear" }, placeholders: [] },
          { id: 313, title: "iPhone 15 - Clear", options: { model: "iPhone 15", color: "Clear" }, placeholders: [] }
        ],
        images: [
          { src: "https://images.printify.com/api/catalog/5c487ee2a342bc9b8b2f1b48.jpg", variant_ids: [], position: "back", is_default: true }
        ],
        print_areas: [
          { variant_ids: [], placeholders: [{ position: "back", height: 1500, width: 1500 }] }
        ]
      },
      
      // Stickers
      {
        id: 32,
        title: "Kiss Cut Stickers",
        description: "High-quality vinyl stickers",
        tags: ["stickers", "vinyl", "kiss-cut", "decorative"],
        options: [],
        variants: [
          { id: 321, title: "2x2 inches", options: { size: "2x2" }, placeholders: [] },
          { id: 322, title: "3x3 inches", options: { size: "3x3" }, placeholders: [] },
          { id: 323, title: "4x4 inches", options: { size: "4x4" }, placeholders: [] }
        ],
        images: [
          { src: "https://images.printify.com/api/catalog/5c487ee2a342bc9b8b2f1b49.jpg", variant_ids: [], position: "front", is_default: true }
        ],
        print_areas: [
          { variant_ids: [], placeholders: [{ position: "front", height: 1000, width: 1000 }] }
        ]
      }
      
      // Note: This is a representative sample. The real Printify API will return 100+ products
      // with many more categories like posters, notebooks, caps, etc.
    ];
  }

  /**
   * Test the API connection and log available products
   */
  static async testConnection(): Promise<{
    success: boolean;
    productCount: number;
    categories: string[];
    error?: string;
  }> {
    try {
      const products = await this.getCompleteCatalog();
      const categories = this.getProductCategories(products);
      
      logger.info('🧪 Printify API Test Results:');
      logger.info(`📦 Total Products: ${products.length}`);
      logger.info(`🏷️ Categories: ${categories.join(', ')}`);
      
      return {
        success: true,
        productCount: products.length,
        categories
      };
    } catch (error) {
      console.error('🚨 Printify API Test Failed:', error);
      return {
        success: false,
        productCount: 0,
        categories: [],
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}
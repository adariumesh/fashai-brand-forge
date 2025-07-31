// Database-Backed Printify Cache Service
// Uses Supabase database instead of JSON file for scalable product storage

import { supabase } from '@/integrations/supabase/client';

export interface PrintArea {
  id: string;
  name: string; // 'front', 'back', 'sleeve_left', etc.
  x: number;
  y: number;
  width: number;
  height: number;
  dpi: number;
  safeZone?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface ProductTemplate {
  id: string;
  blueprintId: string;
  printProviderId: string;
  title: string;
  category: 'apparel' | 'accessories' | 'home' | 'other';
  templatePath?: string;
  mockupPath?: string;
  printAreas: PrintArea[];
  provider: {
    id: string;
    title: string;
  };
  lastUpdated: string;
}

export interface CachedBlueprint {
  id: string;
  title: string;
  category: string;
  templates: {
    [printProviderId: string]: ProductTemplate;
  };
}

export interface ProductSummary {
  id: string;
  title: string;
  category: string;
  mockupImage: string;
  printAreas: PrintArea[];
  provider: string;
  isAvailable: boolean; // True if manufacturers available, false if coming soon
}

// Database row type (using actual schema from existing database)
interface DatabaseProduct {
  id: string;
  printify_id: number;
  title: string;
  description: string;
  brand: string;
  model: string;
  images: Array<{src: string; alt: string}>;
  variants: Array<{id: number; price: number; title: string; options: any}>;
  print_areas: Array<{name: string; x: number; y: number; width: number; height: number}>; // Now stores actual coordinates
  print_providers: string[];
  tags: string[];
  base_price: number;
  is_available: boolean;
  popularity_score: number;
  category: string;
  blueprint_id: number;
  created_at: string;
  updated_at: string;
  cached_at: string;
}

class PrintifyDatabaseCacheService {
  /**
   * Convert database row to ProductSummary
   */
  private convertToProductSummary(dbProduct: DatabaseProduct): ProductSummary {
    const printAreas = this.extractPrintAreas(dbProduct.print_areas);
    const mockupImage = this.extractMockupImage(dbProduct.images);

    // Debug: Log the raw database category
    if (Math.random() < 0.01) { // Log 1% of products to avoid spam
      console.log(`📦 Product "${dbProduct.title}" has category: "${dbProduct.category}"`);
    }

    return {
      id: dbProduct.printify_id.toString(),
      title: dbProduct.title,
      category: dbProduct.category, // Use raw database category (Phone Cases, Men's T-Shirts, etc.)
      mockupImage,
      printAreas,
      provider: dbProduct.brand || 'Unknown Provider',
      isAvailable: dbProduct.is_available
    };
  }

  /**
   * Extract print areas from database - expects new coordinate format only
   */
  private extractPrintAreas(printAreasData: Array<{name: string; x: number; y: number; width: number; height: number}>): PrintArea[] {
    if (!printAreasData || !Array.isArray(printAreasData)) {
      console.error('❌ No valid print areas data - database needs refresh');
      return [];
    }

    return printAreasData.map((area, index: number) => {
      // Expect new format (coordinate objects) only
      if (typeof area === 'object' && area.name && typeof area.x === 'number') {
        return {
          id: `${area.name}-${index}`,
          name: area.name,
          x: area.x,
          y: area.y,
          width: area.width,
          height: area.height,
          dpi: 300,
          safeZone: {
            x: area.x + 10,
            y: area.y + 10,
            width: area.width - 20,
            height: area.height - 20
          }
        };
      }
      
      console.error('❌ Invalid print area format:', area, '- database needs refresh');
      return null;
    }).filter(Boolean) as PrintArea[];
  }


  /**
   * Extract mockup image from database images field
   */
  private extractMockupImage(imagesData: Array<{src: string; alt: string}>): string {
    if (!imagesData || !Array.isArray(imagesData) || imagesData.length === 0) {
      return '/mockups/default-product.png';
    }

    // Return first available image src
    return imagesData[0]?.src || '/mockups/default-product.png';
  }


  /**
   * Get all products for display in catalog
   */
  async getAllProducts(): Promise<ProductSummary[]> {
    try {
      const { data, error } = await supabase
        .from('printify_product_cache')
        .select('*')
        .order('is_available', { ascending: false })
        .order('cached_at', { ascending: false });

      if (error) {
        console.error('Database error:', error);
        return [];
      }

      if (!data || data.length === 0) {
        console.warn('No products in database cache. Database needs manual refresh.');
        return []; // Return empty array instead of auto-refresh
      }

      return data.map(product => this.convertToProductSummary(product));
    } catch (error) {
      console.error('Failed to fetch products:', error);
      return [];
    }
  }

  /**
   * Get products by category
   */
  async getProductsByCategory(category: string): Promise<ProductSummary[]> {
    if (category === 'all') {
      return this.getAllProducts();
    }

    try {
      const products = await this.getAllProducts();
      return products.filter(product => product.category === category);
    } catch (error) {
      console.error('Failed to fetch products by category:', error);
      return [];
    }
  }

  /**
   * Get specific product by ID
   */
  async getProduct(productId: string): Promise<ProductSummary | null> {
    try {
      const { data, error } = await supabase
        .from('printify_product_cache')
        .select('*')
        .eq('printify_id', parseInt(productId))
        .single();

      if (error || !data) {
        console.warn(`Product ${productId} not found in cache`);
        return null;
      }

      return this.convertToProductSummary(data);
    } catch (error) {
      console.error('Failed to fetch product:', error);
      return null;
    }
  }

  /**
   * Search products by title or category
   */
  async searchProducts(query: string): Promise<ProductSummary[]> {
    if (!query.trim()) {
      return this.getAllProducts();
    }

    try {
      const { data, error } = await supabase
        .from('printify_product_cache')
        .select('*')
        .or(`title.ilike.%${query}%,description.ilike.%${query}%,brand.ilike.%${query}%`)
        .order('is_available', { ascending: false })
        .order('cached_at', { ascending: false });

      if (error) {
        console.error('Search error:', error);
        return [];
      }

      return (data || []).map(product => this.convertToProductSummary(product));
    } catch (error) {
      console.error('Failed to search products:', error);
      return [];
    }
  }

  /**
   * Get available categories with counts
   */
  async getCategories(): Promise<Array<{ name: string; count: number; displayName: string }>> {
    try {
      console.log('🏷️ Getting categories from database...');
      const products = await this.getAllProducts();
      const categoryCounts: Record<string, number> = {};

      products.forEach(product => {
        categoryCounts[product.category] = (categoryCounts[product.category] || 0) + 1;
      });

      console.log('📊 Raw category counts:', categoryCounts);

      // Updated display names for new curated categories
      const displayNames: Record<string, string> = {
        // Phone Cases & Socks
        'Phone Cases': 'Phone Cases',
        'Socks': 'Socks',
        
        // Men's Apparel
        "Men's T-Shirts": "Men's T-Shirts",
        "Men's Long Sleeves": "Men's Long Sleeves", 
        "Men's Hoodies": "Men's Hoodies",
        "Men's Sweatshirts": "Men's Sweatshirts",
        "Men's Tank Tops": "Men's Tank Tops",
        "Men's Bottoms": "Men's Bottoms",
        
        // Women's Apparel
        "Women's T-Shirts": "Women's T-Shirts",
        "Women's Long Sleeves": "Women's Long Sleeves",
        "Women's Hoodies": "Women's Hoodies", 
        "Women's Sweatshirts": "Women's Sweatshirts",
        "Women's Tank Tops": "Women's Tank Tops",
        "Women's Bottoms": "Women's Bottoms",
        
        // Generic Apparel
        'T-Shirts': 'T-Shirts',
        'Long Sleeves': 'Long Sleeves',
        'Hoodies': 'Hoodies',
        'Sweatshirts': 'Sweatshirts', 
        'Tank Tops': 'Tank Tops',
        'Bottoms': 'Bottoms',
        
        // Legacy/Other
        'apparel': 'Apparel',
        'accessories': 'Accessories', 
        'home': 'Home & Living',
        'other': 'Other Products',
        'Others': 'Others'
      };

      const result = Object.entries(categoryCounts)
        .map(([name, count]) => ({
          name,
          count,
          displayName: displayNames[name] || name
        }))
        .sort((a, b) => b.count - a.count); // Sort by count descending
      
      console.log('✅ Final categories result:', result);
      return result;
    } catch (error) {
      console.error('Failed to get categories:', error);
      return [];
    }
  }

  /**
   * Get print areas for a product
   */
  async getPrintAreas(productId: string): Promise<PrintArea[]> {
    const product = await this.getProduct(productId);
    return product?.printAreas || [];
  }

  /**
   * Get print area by name
   */
  async getPrintArea(productId: string, areaName: string): Promise<PrintArea | null> {
    const printAreas = await this.getPrintAreas(productId);
    return printAreas.find(area => area.name === areaName) || null;
  }

  /**
   * Get cache stats
   */
  async getStats() {
    try {
      const { count, error } = await supabase
        .from('printify_product_cache')
        .select('*', { count: 'exact', head: true });

      if (error) {
        console.error('Stats error:', error);
        return {
          totalProducts: 0,
          totalBlueprints: 0,
          categories: [],
          lastUpdated: new Date().toISOString(),
          version: '3.0.0-database'
        };
      }

      const categories = await this.getCategories();
      const totalProducts = count || 0;

      return {
        totalProducts,
        totalBlueprints: totalProducts, // In database version, these are the same
        categories,
        lastUpdated: new Date().toISOString(),
        version: '3.0.0-database'
      };
    } catch (error) {
      console.error('Failed to get stats:', error);
      return {
        totalProducts: 0,
        totalBlueprints: 0,
        categories: [],
        lastUpdated: new Date().toISOString(),
        version: '3.0.0-database'
      };
    }
  }

  /**
   * Check if cache is stale (always false since DB auto-refreshes)
   */
  isCacheStale(): boolean {
    return false; // Database auto-refreshes every 30 minutes
  }

  /**
   * Get legacy format for compatibility with existing canvas editor
   */
  async getProductForCanvas(productId: string) {
    const product = await this.getProduct(productId);
    if (!product) return null;

    const frontArea = product.printAreas.find(area => area.name === 'front');
    const backArea = product.printAreas.find(area => area.name === 'back');

    return {
      id: product.id,
      name: product.title,
      frontPrintArea: frontArea ? {
        x: frontArea.x,
        y: frontArea.y,
        width: frontArea.width,
        height: frontArea.height
      } : { x: 150, y: 120, width: 200, height: 240 },
      backPrintArea: backArea ? {
        x: backArea.x,
        y: backArea.y,
        width: backArea.width,
        height: backArea.height
      } : { x: 150, y: 120, width: 200, height: 240 },
      colors: [
        { name: 'White', hex: '#FFFFFF' },
        { name: 'Black', hex: '#000000' },
        { name: 'Navy', hex: '#1F2937' },
        { name: 'Red', hex: '#EF4444' }
      ],
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      price: 22.99,
      material: '100% Cotton',
      mockupImage: product.mockupImage,
      category: product.category,
      provider: product.provider
    };
  }

  /**
   * Get all available print surface names for a product
   */
  async getPrintSurfaces(productId: string): Promise<string[]> {
    const printAreas = await this.getPrintAreas(productId);
    return printAreas.map(area => area.name);
  }

  /**
   * Check if product supports multiple print surfaces
   */
  async hasMultipleSurfaces(productId: string): Promise<boolean> {
    const printAreas = await this.getPrintAreas(productId);
    return printAreas.length > 1;
  }

  /**
   * Check what's currently in the database
   */
  async checkDatabaseContents(): Promise<void> {
    try {
      const { data, error } = await supabase
        .from('printify_product_cache')
        .select('id, title, print_areas')
        .limit(5);
      
      if (error) {
        console.error('Failed to check database:', error);
        return;
      }
      
      console.log('📋 Current database contents:');
      console.log(`Total rows: ${data?.length || 0}`);
      data?.forEach((row, index) => {
        console.log(`${index + 1}. ${row.title}`);
        console.log(`   Print areas:`, row.print_areas);
        console.log(`   Format:`, typeof row.print_areas, Array.isArray(row.print_areas) ? 'array' : 'not array');
      });
    } catch (error) {
      console.error('Failed to check database:', error);
    }
  }

  /**
   * Clear old database data and refresh with new format
   */
  async refreshCache(): Promise<void> {
    try {
      console.log('🧹 Clearing old database data...');
      
      // Delete all old rows with wrong format
      const { error: deleteError } = await supabase
        .from('printify_product_cache')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all rows
      
      if (deleteError) {
        console.error('Failed to clear database:', deleteError);
        return;
      }
      
      console.log('✅ Old data cleared, triggering catalog refresh...');
      
      // Trigger fresh catalog refresh with new format
      const { data, error } = await supabase.functions.invoke('get-product-catalog', {
        body: { 
          force_refresh: true,
          include_unavailable: true,
          limit: 50 
        }
      });
      
      if (error) {
        console.error('Failed to refresh catalog:', error);
      } else {
        console.log('✅ Catalog refreshed with new coordinate format');
      }
      
    } catch (error) {
      console.error('Failed to refresh cache:', error);
    }
  }
}

// Export singleton instance
export const printifyCache = new PrintifyDatabaseCacheService();

// Export utilities (keeping same interface)
export const cacheUtils = {
  /**
   * Format category name for display
   */
  formatCategoryName(category: string): string {
    const displayNames: Record<string, string> = {
      'apparel': 'Apparel',
      'accessories': 'Accessories',
      'home': 'Home & Living',
      'other': 'Other Products'
    };
    
    return displayNames[category] || category.charAt(0).toUpperCase() + category.slice(1);
  },

  /**
   * Get category icon
   */
  getCategoryIcon(category: string): string {
    const icons: Record<string, string> = {
      'apparel': '👕',
      'accessories': '🎒',
      'home': '🏠',
      'other': '📦'
    };
    
    return icons[category] || '📦';
  },

  /**
   * Sort products by various criteria
   */
  sortProducts(products: ProductSummary[], sortBy: 'name' | 'category' | 'provider'): ProductSummary[] {
    return [...products].sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.title.localeCompare(b.title);
        case 'category':
          return a.category.localeCompare(b.category);
        case 'provider':
          return a.provider.localeCompare(b.provider);
        default:
          return 0;
      }
    });
  }
};
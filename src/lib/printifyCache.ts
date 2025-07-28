// Simple Printify Cache Reader
// Reads cached blueprint data and provides easy access

import cacheData from '@/data/printifyTemplateCache.json';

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

export interface PrintifyCache {
  lastUpdated: string;
  version: string;
  blueprints: {
    [blueprintId: string]: CachedBlueprint;
  };
}

export interface ProductSummary {
  id: string;
  title: string;
  category: string;
  mockupImage: string;
  printAreas: PrintArea[];
  provider: string;
}

class PrintifyCacheService {
  private cache: PrintifyCache;

  constructor() {
    this.cache = cacheData as PrintifyCache;
  }

  /**
   * Get all products for display in catalog
   */
  getAllProducts(): ProductSummary[] {
    const products: ProductSummary[] = [];

    Object.values(this.cache.blueprints).forEach(blueprint => {
      Object.values(blueprint.templates).forEach(template => {
        products.push({
          id: blueprint.id,
          title: blueprint.title,
          category: blueprint.category,
          mockupImage: template.mockupPath || '/mockups/default-product.png',
          printAreas: template.printAreas,
          provider: template.provider.title
        });
      });
    });

    return products;
  }

  /**
   * Get products by category
   */
  getProductsByCategory(category: string): ProductSummary[] {
    if (category === 'all') {
      return this.getAllProducts();
    }

    return this.getAllProducts().filter(product => product.category === category);
  }

  /**
   * Get specific product by ID
   */
  getProduct(blueprintId: string): ProductSummary | null {
    const blueprint = this.cache.blueprints[blueprintId];
    if (!blueprint) return null;

    // Get first available template
    const templateKey = Object.keys(blueprint.templates)[0];
    if (!templateKey) return null;

    const template = blueprint.templates[templateKey];
    
    return {
      id: blueprint.id,
      title: blueprint.title,
      category: blueprint.category,
      mockupImage: template.mockupPath || '/mockups/default-product.png',
      printAreas: template.printAreas,
      provider: template.provider.title
    };
  }

  /**
   * Search products by title or category
   */
  searchProducts(query: string): ProductSummary[] {
    const lowerQuery = query.toLowerCase();
    
    return this.getAllProducts().filter(product => 
      product.title.toLowerCase().includes(lowerQuery) ||
      product.category.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Get available categories with counts
   */
  getCategories(): Array<{ name: string; count: number; displayName: string }> {
    const categoryCounts: Record<string, number> = {};

    Object.values(this.cache.blueprints).forEach(blueprint => {
      categoryCounts[blueprint.category] = (categoryCounts[blueprint.category] || 0) + 1;
    });

    const displayNames: Record<string, string> = {
      'apparel': 'Apparel',
      'accessories': 'Accessories', 
      'home': 'Home & Living',
      'other': 'Other Products'
    };

    return Object.entries(categoryCounts).map(([name, count]) => ({
      name,
      count,
      displayName: displayNames[name] || name.charAt(0).toUpperCase() + name.slice(1)
    }));
  }

  /**
   * Get print areas for a product
   */
  getPrintAreas(blueprintId: string): PrintArea[] {
    const product = this.getProduct(blueprintId);
    return product?.printAreas || [];
  }

  /**
   * Get print area by name
   */
  getPrintArea(blueprintId: string, areaName: string): PrintArea | null {
    const printAreas = this.getPrintAreas(blueprintId);
    return printAreas.find(area => area.name === areaName) || null;
  }

  /**
   * Get cache stats
   */
  getStats() {
    const products = this.getAllProducts();
    const categories = this.getCategories();

    return {
      totalProducts: products.length,
      totalBlueprints: Object.keys(this.cache.blueprints).length,
      categories: categories,
      lastUpdated: this.cache.lastUpdated,
      version: this.cache.version
    };
  }

  /**
   * Check if cache is stale (older than 7 days)
   */
  isCacheStale(): boolean {
    const lastUpdated = new Date(this.cache.lastUpdated);
    const now = new Date();
    const daysDiff = (now.getTime() - lastUpdated.getTime()) / (1000 * 60 * 60 * 24);
    
    return daysDiff > 7;
  }

  /**
   * Get legacy format for compatibility with existing canvas editor
   */
  getProductForCanvas(blueprintId: string) {
    const product = this.getProduct(blueprintId);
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
  getPrintSurfaces(blueprintId: string): string[] {
    const printAreas = this.getPrintAreas(blueprintId);
    return printAreas.map(area => area.name);
  }

  /**
   * Check if product supports multiple print surfaces
   */
  hasMultipleSurfaces(blueprintId: string): boolean {
    return this.getPrintAreas(blueprintId).length > 1;
  }
}

// Export singleton instance
export const printifyCache = new PrintifyCacheService();

// Export utilities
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
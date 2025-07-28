// Printify v2 API Integration
// Real API service for accessing Printify's product catalog and templates

export interface PrintifyTemplate {
  id: string;
  blueprintId: string;
  printProviderId: string;
  templateUrl?: string;
  mockupUrl?: string;
  printAreas: PrintifyPrintArea[];
  downloadUrl?: string;
}

export interface PrintifyPrintArea {
  id: string;
  name: string; // 'front', 'back', 'sleeve_left', 'sleeve_right', etc.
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

export interface PrintifyBlueprint {
  id: string;
  title: string;
  brand: string;
  model: string;
  description: string;
  images: Array<{
    src: string;
    variant_ids: number[];
    position: string;
    is_default: boolean;
  }>;
  tags: string[];
  category: string;
  hasTemplates?: boolean;
}

export interface PrintifyVariant {
  id: number;
  title: string;
  options: {
    color?: string;
    size?: string;
    [key: string]: any;
  };
  placeholders: Array<{
    position: string;
    height: number;
    width: number;
    x: number;
    y: number;
    z?: number;
  }>;
  grams: number;
  is_enabled: boolean;
  price: number;
}

export interface PrintifyPrintProvider {
  id: number;
  title: string;
  location: {
    address1: string;
    address2?: string;
    city: string;
    country: string;
    region: string;
    zip: string;
  };
}

class PrintifyAPIService {
  private baseUrl = 'https://api.printify.com/v1';
  private proxyUrl = '/functions/v1/printify-proxy';
  private apiToken: string | null = null;
  private headers: HeadersInit = {};
  private useProxy: boolean = true;

  constructor() {
    // Use Vite's environment variable system for browser compatibility
    // Environment variables for the client must be prefixed with VITE_
    this.apiToken = import.meta.env.VITE_PRINTIFY_API_TOKEN || null;
    
    // Check if we should use local development or proxy
    this.useProxy = import.meta.env.VITE_USE_PRINTIFY_PROXY !== 'false';
    
    if (this.apiToken) {
      this.headers = {
        'Authorization': `Bearer ${this.apiToken}`,
        'Content-Type': 'application/json',
        'User-Agent': 'Promptheos/1.0'
      };
    }
  }

  /**
   * Check if API is configured
   */
  isConfigured(): boolean {
    return this.apiToken !== null;
  }

  /**
   * Set API token (for runtime configuration)
   */
  setApiToken(token: string): void {
    this.apiToken = token;
    this.headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'Promptheos/1.0'
    };
  }

  /**
   * Get all available blueprints
   */
  async getBlueprints(page = 1, limit = 100): Promise<{
    current_page: number;
    data: PrintifyBlueprint[];
    last_page: number;
    total: number;
  }> {
    try {
      if (this.useProxy) {
        // Use Supabase Edge Function proxy
        const proxyRequest = {
          endpoint: '/catalog/blueprints.json',
          method: 'GET',
          params: { page: page.toString(), limit: limit.toString() }
        };

        const response = await fetch(`${window.location.origin}${this.proxyUrl}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(proxyRequest)
        });

        if (!response.ok) {
          throw new Error(`Proxy request failed: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        if (result.success) {
          return result.data;
        } else {
          console.warn('Proxy returned error, using fallback data:', result.error);
          return result.data || this.getMockBlueprints();
        }
      } else {
        // Direct API call (for development with proper CORS setup)
        const response = await fetch(
          `${this.baseUrl}/catalog/blueprints.json?page=${page}&limit=${limit}`,
          { headers: this.headers }
        );
        
        if (!response.ok) {
          throw new Error(`API request failed: ${response.status} ${response.statusText}`);
        }
        
        return await response.json();
      }
    } catch (error) {
      console.error('Error fetching blueprints:', error);
      return this.getMockBlueprints();
    }
  }

  /**
   * Get specific blueprint details
   */
  async getBlueprint(blueprintId: string): Promise<PrintifyBlueprint | null> {
    try {
      if (this.useProxy) {
        // Use Supabase Edge Function proxy
        const proxyRequest = {
          endpoint: `/catalog/blueprints/${blueprintId}.json`,
          method: 'GET'
        };

        const response = await fetch(`${window.location.origin}${this.proxyUrl}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(proxyRequest)
        });

        if (!response.ok) {
          throw new Error(`Proxy request failed: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        if (result.success) {
          return result.data;
        } else {
          console.warn('Proxy returned error, using fallback data:', result.error);
          return result.data || this.getMockBlueprint(blueprintId);
        }
      } else {
        // Direct API call (for development with proper CORS setup)
        const response = await fetch(
          `${this.baseUrl}/catalog/blueprints/${blueprintId}.json`,
          { headers: this.headers }
        );
        
        if (!response.ok) {
          throw new Error(`API request failed: ${response.status} ${response.statusText}`);
        }
        
        return await response.json();
      }
    } catch (error) {
      console.error(`Error fetching blueprint ${blueprintId}:`, error);
      return this.getMockBlueprint(blueprintId);
    }
  }

  /**
   * Get print providers for a blueprint
   */
  async getPrintProviders(blueprintId: string): Promise<PrintifyPrintProvider[]> {
    try {
      if (this.useProxy) {
        // Use Supabase Edge Function proxy
        const proxyRequest = {
          endpoint: `/catalog/blueprints/${blueprintId}/print_providers.json`,
          method: 'GET'
        };

        const response = await fetch(`${window.location.origin}${this.proxyUrl}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(proxyRequest)
        });

        if (!response.ok) {
          throw new Error(`Proxy request failed: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        if (result.success) {
          return result.data;
        } else {
          console.warn('Proxy returned error, using fallback data:', result.error);
          return result.data || this.getMockPrintProviders();
        }
      } else {
        // Direct API call (for development with proper CORS setup)
        const response = await fetch(
          `${this.baseUrl}/catalog/blueprints/${blueprintId}/print_providers.json`,
          { headers: this.headers }
        );
        
        if (!response.ok) {
          throw new Error(`API request failed: ${response.status} ${response.statusText}`);
        }
        
        return await response.json();
      }
    } catch (error) {
      console.error(`Error fetching print providers for ${blueprintId}:`, error);
      return this.getMockPrintProviders();
    }
  }

  /**
   * Get variants for a blueprint and print provider
   */
  async getVariants(blueprintId: string, printProviderId: string): Promise<{
    title: string;
    variants: PrintifyVariant[];
  }> {
    try {
      if (this.useProxy) {
        // Use Supabase Edge Function proxy
        const proxyRequest = {
          endpoint: `/catalog/blueprints/${blueprintId}/print_providers/${printProviderId}/variants.json`,
          method: 'GET'
        };

        const response = await fetch(`${window.location.origin}${this.proxyUrl}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(proxyRequest)
        });

        if (!response.ok) {
          throw new Error(`Proxy request failed: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        if (result.success) {
          return result.data;
        } else {
          console.warn('Proxy returned error, using fallback data:', result.error);
          return result.data || this.getMockVariants();
        }
      } else {
        // Direct API call (for development with proper CORS setup)
        const response = await fetch(
          `${this.baseUrl}/catalog/blueprints/${blueprintId}/print_providers/${printProviderId}/variants.json`,
          { headers: this.headers }
        );
        
        if (!response.ok) {
          throw new Error(`API request failed: ${response.status} ${response.statusText}`);
        }
        
        return await response.json();
      }
    } catch (error) {
      console.error(`Error fetching variants for ${blueprintId}/${printProviderId}:`, error);
      return this.getMockVariants();
    }
  }

  /**
   * Extract print areas from variant placeholders
   */
  extractPrintAreas(variant: PrintifyVariant): PrintifyPrintArea[] {
    return variant.placeholders.map((placeholder, index) => ({
      id: `${variant.id}-${placeholder.position}-${index}`,
      name: placeholder.position,
      x: placeholder.x,
      y: placeholder.y,
      width: placeholder.width,
      height: placeholder.height,
      dpi: 300, // Standard for print
      safeZone: {
        x: placeholder.x + 10,
        y: placeholder.y + 10,
        width: placeholder.width - 20,
        height: placeholder.height - 20
      }
    }));
  }

  /**
   * Mock data for when API is not configured
   */
  private getMockBlueprints() {
    return {
      current_page: 1,
      data: [
        {
          id: 'mock-tshirt-1',
          title: 'Unisex Jersey Short Sleeve Tee',
          brand: 'Bella + Canvas',
          model: '3001',
          description: 'A comfortable, soft, and lightweight t-shirt perfect for everyday wear.',
          images: [
            { src: '/mockups/tshirt-white-front.png', variant_ids: [1], position: 'front', is_default: true }
          ],
          tags: ['t-shirt', 'unisex', 'cotton', 'basic'],
          category: 'apparel',
          hasTemplates: true
        },
        {
          id: 'mock-hoodie-1',
          title: 'Unisex Heavy Blend Crewneck Sweatshirt',
          brand: 'Gildan',
          model: '18000',
          description: 'A classic crewneck sweatshirt with a comfortable fit and soft fleece interior.',
          images: [
            { src: '/mockups/sweatshirt-white-front.png', variant_ids: [1], position: 'front', is_default: true }
          ],
          tags: ['sweatshirt', 'unisex', 'cotton-blend', 'casual'],
          category: 'apparel',
          hasTemplates: true
        }
      ],
      last_page: 1,
      total: 2
    };
  }

  private getMockBlueprint(blueprintId: string): PrintifyBlueprint | null {
    const mockData = this.getMockBlueprints();
    return mockData.data.find(b => b.id === blueprintId) || null;
  }

  private getMockPrintProviders(): PrintifyPrintProvider[] {
    return [
      {
        id: 1,
        title: 'SWIFTPOD',
        location: {
          address1: '19749 Dearborn St',
          city: 'Chatsworth',
          country: 'US',
          region: 'CA',
          zip: '91311'
        }
      }
    ];
  }

  private getMockVariants() {
    return {
      title: 'Mock Product',
      variants: [
        {
          id: 1,
          title: 'White / M',
          options: { color: 'White', size: 'M' },
          placeholders: [
            { position: 'front', height: 240, width: 200, x: 150, y: 120 },
            { position: 'back', height: 240, width: 200, x: 150, y: 120 }
          ],
          grams: 170,
          is_enabled: true,
          price: 1999
        }
      ]
    };
  }
}

export const printifyAPI = new PrintifyAPIService();

// Utility functions for working with Printify data
export const printifyUtils = {
  /**
   * Check if a blueprint supports templates
   */
  hasTemplates(blueprint: PrintifyBlueprint): boolean {
    return blueprint.hasTemplates === true || 
           blueprint.category === 'apparel' ||
           blueprint.tags.includes('template-available');
  },

  /**
   * Get primary image for a blueprint
   */
  getPrimaryImage(blueprint: PrintifyBlueprint): string {
    const defaultImage = blueprint.images.find(img => img.is_default);
    return defaultImage?.src || blueprint.images[0]?.src || '/placeholder-product.png';
  },

  /**
   * Categorize blueprint by type
   */
  getProductCategory(blueprint: PrintifyBlueprint): 'apparel' | 'accessories' | 'home' | 'other' {
    const tags = blueprint.tags.join(' ').toLowerCase();
    const title = blueprint.title.toLowerCase();
    
    if (tags.includes('shirt') || tags.includes('hoodie') || tags.includes('tank') || 
        title.includes('tee') || title.includes('sweatshirt')) {
      return 'apparel';
    }
    
    if (tags.includes('mug') || tags.includes('phone') || tags.includes('bag') ||
        title.includes('case') || title.includes('bottle')) {
      return 'accessories';
    }
    
    if (tags.includes('poster') || tags.includes('canvas') || tags.includes('pillow') ||
        title.includes('print') || title.includes('wall')) {
      return 'home';
    }
    
    return 'other';
  },

  /**
   * Generate template cache key
   */
  getTemplateCacheKey(blueprintId: string, printProviderId: string): string {
    return `template_${blueprintId}_${printProviderId}`;
  }
};
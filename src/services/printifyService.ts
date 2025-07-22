
// Mock Printify service for Phase 1 implementation
// In Phase 2+, this would connect to actual Printify API

export interface PrintifyProduct {
  id: string;
  title: string;
  description: string;
  images: string[];
  variants: PrintifyVariant[];
  tags: string[];
}

export interface PrintifyVariant {
  id: string;
  title: string;
  price: number;
  sku: string;
  grams: number;
}

export interface CreateProductRequest {
  title: string;
  description: string;
  tags: string[];
  images: string[];
  variants: Omit<PrintifyVariant, 'id'>[];
}

class PrintifyService {
  private baseUrl = 'https://api.printify.com/v1';
  private shopId = 'mock-shop-id';

  // Phase 1: Mock implementation
  async createProduct(productData: CreateProductRequest): Promise<PrintifyProduct> {
    console.log('📦 Mock Printify: Creating product', { productData });
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const mockProduct: PrintifyProduct = {
      id: `mock-product-${Date.now()}`,
      title: productData.title,
      description: productData.description,
      images: productData.images,
      tags: productData.tags,
      variants: productData.variants.map((variant, index) => ({
        ...variant,
        id: `variant-${index}`
      }))
    };

    console.log('✅ Mock Printify: Product created', { product: mockProduct });
    return mockProduct;
  }

  async getProducts(): Promise<PrintifyProduct[]> {
    console.log('📦 Mock Printify: Getting products');
    
    // Return mock products
    return [
      {
        id: 'mock-1',
        title: 'Classic T-Shirt',
        description: 'Comfortable cotton t-shirt',
        images: ['/api/placeholder/300/300'],
        tags: ['apparel', 't-shirt'],
        variants: [
          {
            id: 'variant-1',
            title: 'White - Medium',
            price: 2499,
            sku: 'TSHIRT-WHITE-M',
            grams: 150
          }
        ]
      }
    ];
  }

  async getProduct(productId: string): Promise<PrintifyProduct | null> {
    console.log('📦 Mock Printify: Getting product', { productId });
    
    const products = await this.getProducts();
    return products.find(p => p.id === productId) || null;
  }

  async uploadImage(imageUrl: string): Promise<{ id: string; src: string }> {
    console.log('📦 Mock Printify: Uploading image', { imageUrl });
    
    // Simulate upload delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    return {
      id: `img-${Date.now()}`,
      src: imageUrl
    };
  }

  async publishProduct(productId: string): Promise<boolean> {
    console.log('📦 Mock Printify: Publishing product', { productId });
    
    // Simulate publish delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return true;
  }

  // Phase 1: Health check
  async isConnected(): Promise<boolean> {
    console.log('📦 Mock Printify: Health check');
    return true; // Always connected in mock mode
  }

  // Phase 2+: Real API implementation would go here
  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const url = `${this.baseUrl}${endpoint}`;
    
    return fetch(url, {
      ...options,
      headers: {
        'Authorization': `Bearer ${process.env.PRINTIFY_API_TOKEN}`,
        'Content-Type': 'application/json',
        ...options.headers
      }
    });
  }
}

export const printifyService = new PrintifyService();

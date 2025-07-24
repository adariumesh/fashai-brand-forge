// Printify Product Service - Real product catalog integration
interface PrintifyColor {
  id: number;
  title: string;
  colors: string[];
}

interface PrintifySize {
  id: number;
  title: string;
}

interface PrintifyPrintArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PrintifyProduct {
  id: string;
  title: string;
  description: string;
  tags: string[];
  options: Array<{
    name: string;
    type: string;
    values: Array<{
      id: number;
      title: string;
      colors?: string[];
    }>;
  }>;
  variants: Array<{
    id: number;
    sku: string;
    cost: number;
    price: number;
    title: string;
    grams: number;
    is_enabled: boolean;
    is_default: boolean;
    is_available: boolean;
    options: number[];
  }>;
  images: Array<{
    src: string;
    variant_ids: number[];
    position: string;
    is_default: boolean;
  }>;
  printAreas: {
    front: PrintifyPrintArea;
    back: PrintifyPrintArea;
  };
}

// Popular Printify products with realistic data
export const PRINTIFY_PRODUCTS: PrintifyProduct[] = [
  {
    id: 'bella-canvas-3001',
    title: 'Bella + Canvas 3001 Unisex Jersey Short Sleeve Tee',
    description: 'A comfortable, soft, and lightweight t-shirt perfect for everyday wear.',
    tags: ['t-shirt', 'unisex', 'cotton', 'basic'],
    options: [
      {
        name: 'Size',
        type: 'size',
        values: [
          { id: 1, title: 'XS' },
          { id: 2, title: 'S' },
          { id: 3, title: 'M' },
          { id: 4, title: 'L' },
          { id: 5, title: 'XL' },
          { id: 6, title: 'XXL' },
          { id: 7, title: '3XL' }
        ]
      },
      {
        name: 'Color',
        type: 'color',
        values: [
          { id: 1, title: 'White', colors: ['#FFFFFF'] },
          { id: 2, title: 'Black', colors: ['#000000'] },
          { id: 3, title: 'Navy', colors: ['#1F2937'] },
          { id: 4, title: 'Red', colors: ['#EF4444'] },
          { id: 5, title: 'Royal Blue', colors: ['#2563EB'] },
          { id: 6, title: 'Forest Green', colors: ['#059669'] },
          { id: 7, title: 'Heather Grey', colors: ['#9CA3AF'] },
          { id: 8, title: 'Pink', colors: ['#EC4899'] }
        ]
      }
    ],
    variants: [
      { id: 1, sku: 'BC3001-WHT-XS', cost: 4.50, price: 19.99, title: 'White / XS', grams: 150, is_enabled: true, is_default: false, is_available: true, options: [1, 1] },
      { id: 2, sku: 'BC3001-WHT-S', cost: 4.50, price: 19.99, title: 'White / S', grams: 160, is_enabled: true, is_default: false, is_available: true, options: [2, 1] },
      { id: 3, sku: 'BC3001-WHT-M', cost: 4.50, price: 19.99, title: 'White / M', grams: 170, is_enabled: true, is_default: true, is_available: true, options: [3, 1] },
      { id: 4, sku: 'BC3001-BLK-M', cost: 4.50, price: 19.99, title: 'Black / M', grams: 170, is_enabled: true, is_default: false, is_available: true, options: [3, 2] },
      { id: 5, sku: 'BC3001-NAV-M', cost: 4.50, price: 19.99, title: 'Navy / M', grams: 170, is_enabled: true, is_default: false, is_available: true, options: [3, 3] },
    ],
    images: [
      { src: '/mockups/tshirt-white-front.png', variant_ids: [1, 2, 3], position: 'front', is_default: true },
      { src: '/mockups/tshirt-white-back.png', variant_ids: [1, 2, 3], position: 'back', is_default: false },
      { src: '/mockups/tshirt-black-front.png', variant_ids: [4], position: 'front', is_default: true },
      { src: '/mockups/tshirt-black-back.png', variant_ids: [4], position: 'back', is_default: false },
    ],
    printAreas: {
      front: { x: 150, y: 120, width: 200, height: 240 },
      back: { x: 150, y: 120, width: 200, height: 240 }
    }
  },
  {
    id: 'gildan-18000',
    title: 'Gildan 18000 Unisex Heavy Blend Crewneck Sweatshirt',
    description: 'A classic crewneck sweatshirt with a comfortable fit and soft fleece interior.',
    tags: ['sweatshirt', 'unisex', 'cotton-blend', 'casual'],
    options: [
      {
        name: 'Size',
        type: 'size',
        values: [
          { id: 1, title: 'S' },
          { id: 2, title: 'M' },
          { id: 3, title: 'L' },
          { id: 4, title: 'XL' },
          { id: 5, title: 'XXL' }
        ]
      },
      {
        name: 'Color',
        type: 'color',
        values: [
          { id: 1, title: 'White', colors: ['#FFFFFF'] },
          { id: 2, title: 'Black', colors: ['#000000'] },
          { id: 3, title: 'Navy', colors: ['#1F2937'] },
          { id: 4, title: 'Grey', colors: ['#6B7280'] },
          { id: 5, title: 'Red', colors: ['#EF4444'] }
        ]
      }
    ],
    variants: [
      { id: 6, sku: 'G18000-WHT-M', cost: 8.50, price: 34.99, title: 'White / M', grams: 280, is_enabled: true, is_default: true, is_available: true, options: [2, 1] },
      { id: 7, sku: 'G18000-BLK-M', cost: 8.50, price: 34.99, title: 'Black / M', grams: 280, is_enabled: true, is_default: false, is_available: true, options: [2, 2] },
    ],
    images: [
      { src: '/mockups/sweatshirt-white-front.png', variant_ids: [6], position: 'front', is_default: true },
      { src: '/mockups/sweatshirt-black-front.png', variant_ids: [7], position: 'front', is_default: true },
    ],
    printAreas: {
      front: { x: 140, y: 140, width: 220, height: 200 },
      back: { x: 140, y: 140, width: 220, height: 200 }
    }
  }
];

class PrintifyProductService {
  private products: PrintifyProduct[] = PRINTIFY_PRODUCTS;

  /**
   * Get all available products
   */
  async getProducts(): Promise<PrintifyProduct[]> {
    // In a real implementation, this would fetch from Printify API
    return this.products;
  }

  /**
   * Get a specific product by ID
   */
  async getProduct(id: string): Promise<PrintifyProduct | null> {
    return this.products.find(p => p.id === id) || null;
  }

  /**
   * Get available colors for a product
   */
  getProductColors(product: PrintifyProduct): Array<{ id: number; name: string; hex: string }> {
    const colorOption = product.options.find(opt => opt.type === 'color');
    if (!colorOption) return [];

    return colorOption.values.map(value => ({
      id: value.id,
      name: value.title,
      hex: value.colors?.[0] || '#000000'
    }));
  }

  /**
   * Get available sizes for a product
   */
  getProductSizes(product: PrintifyProduct): Array<{ id: number; name: string }> {
    const sizeOption = product.options.find(opt => opt.type === 'size');
    if (!sizeOption) return [];

    return sizeOption.values.map(value => ({
      id: value.id,
      name: value.title
    }));
  }

  /**
   * Get variant by options
   */
  getVariant(product: PrintifyProduct, sizeId: number, colorId: number) {
    return product.variants.find(variant => 
      variant.options.includes(sizeId) && variant.options.includes(colorId)
    );
  }

  /**
   * Get print areas for a product
   */
  getPrintAreas(product: PrintifyProduct) {
    return product.printAreas;
  }

  /**
   * Search products by tag or title
   */
  async searchProducts(query: string): Promise<PrintifyProduct[]> {
    const lowerQuery = query.toLowerCase();
    return this.products.filter(product => 
      product.title.toLowerCase().includes(lowerQuery) ||
      product.tags.some(tag => tag.toLowerCase().includes(lowerQuery)) ||
      product.description.toLowerCase().includes(lowerQuery)
    );
  }
}

export const printifyProductService = new PrintifyProductService();

// Helper function to convert Printify product to our internal format
export const convertPrintifyProduct = (product: PrintifyProduct) => {
  const colors = printifyProductService.getProductColors(product);
  const sizes = printifyProductService.getProductSizes(product);
  const defaultVariant = product.variants.find(v => v.is_default) || product.variants[0];

  return {
    id: product.id,
    name: product.title,
    description: product.description,
    material: product.tags.includes('cotton') ? '100% Cotton' : 'Cotton Blend',
    price: defaultVariant?.price || 0,
    cost: defaultVariant?.cost || 0,
    frontPrintArea: product.printAreas.front,
    backPrintArea: product.printAreas.back,
    colors: colors.map(c => ({ name: c.name, hex: c.hex })),
    sizes: sizes.map(s => s.name),
    variants: product.variants,
    images: product.images
  };
};
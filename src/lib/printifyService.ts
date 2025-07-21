
import { PrintifyProduct } from '@/types/printify';

// Mock service for now - replace with actual Printify API integration
export const printifyService = {
  async getProducts(): Promise<PrintifyProduct[]> {
    // Mock data for development
    return [
      {
        id: 't-shirt-basic',
        title: 'Basic T-Shirt',
        description: 'Comfortable cotton t-shirt',
        variants: [
          {
            id: 'variant-1',
            title: 'Small - Black',
            price: '19.99',
            color: 'black',
            size: 'S'
          },
          {
            id: 'variant-2',
            title: 'Medium - White',
            price: '19.99',
            color: 'white',
            size: 'M'
          }
        ],
        colors: [
          { id: 'black', name: 'Black', hex: '#000000' },
          { id: 'white', name: 'White', hex: '#FFFFFF' }
        ]
      }
    ];
  }
};

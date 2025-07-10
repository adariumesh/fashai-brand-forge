
import { apiClient } from '@/lib/api';

interface BulkOrderItem {
  designId: string;
  productId: string;
  variantId: number;
  quantity: number;
  placementConfig: {
    print_area: string;
    position: { x: number; y: number };
    scale: number;
  };
}

interface BulkOrderRequest {
  items: BulkOrderItem[];
  customerInfo: {
    email: string;
    firstName: string;
    lastName: string;
    phone?: string;
  };
  shippingAddress: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    country: string;
    region: string;
    address1: string;
    address2?: string;
    city: string;
    zip: string;
  };
  paymentMethod: 'stripe' | 'test';
  totalAmount: number;
}

interface BulkOrderProgress {
  total: number;
  completed: number;
  failed: number;
  errors: string[];
  orderIds: string[];
}

class BulkOrderProcessor {
  private maxConcurrentRequests = 3;
  private requestDelay = 500; // ms between batches

  async processBulkOrder(request: BulkOrderRequest): Promise<BulkOrderProgress> {
    const progress: BulkOrderProgress = {
      total: request.items.length,
      completed: 0,
      failed: 0,
      errors: [],
      orderIds: []
    };

    // Split items into batches for parallel processing
    const batches = this.createBatches(request.items, this.maxConcurrentRequests);
    
    for (const batch of batches) {
      await this.processBatch(batch, request, progress);
      
      // Delay between batches to avoid rate limiting
      if (batches.indexOf(batch) < batches.length - 1) {
        await this.delay(this.requestDelay);
      }
    }

    return progress;
  }

  private createBatches<T>(items: T[], batchSize: number): T[][] {
    const batches: T[][] = [];
    for (let i = 0; i < items.length; i += batchSize) {
      batches.push(items.slice(i, i + batchSize));
    }
    return batches;
  }

  private async processBatch(
    batch: BulkOrderItem[], 
    request: BulkOrderRequest, 
    progress: BulkOrderProgress
  ): Promise<void> {
    const promises = batch.map(item => this.processItem(item, request));
    const results = await Promise.allSettled(promises);

    for (const result of results) {
      if (result.status === 'fulfilled') {
        progress.completed++;
        progress.orderIds.push(result.value);
      } else {
        progress.failed++;
        progress.errors.push(result.reason?.message || 'Unknown error');
      }
    }
  }

  private async processItem(item: BulkOrderItem, request: BulkOrderRequest): Promise<string> {
    try {
      const orderRequest = {
        design_id: item.designId,
        product_id: parseInt(item.productId),
        variant_id: parseInt(item.variantId),
        placement: item.placementConfig.print_area,
        quantity: item.quantity,
        customer_info: {
          email: request.customerInfo.email,
          first_name: request.customerInfo.firstName,
          last_name: request.customerInfo.lastName,
          phone: request.customerInfo.phone
        },
        shipping_address: {
          first_name: request.shippingAddress.firstName,
          last_name: request.shippingAddress.lastName,
          email: request.shippingAddress.email,
          phone: request.shippingAddress.phone,
          country: request.shippingAddress.country,
          region: request.shippingAddress.region,
          address1: request.shippingAddress.address1,
          address2: request.shippingAddress.address2,
          city: request.shippingAddress.city,
          zip: request.shippingAddress.zip
        },
        payment_method: request.paymentMethod,
        total_amount: request.totalAmount / request.items.length // Approximate per-item cost
      };

      const response = await apiClient.createPrintifyOrder(orderRequest);
      return response.order_id || response.id;
    } catch (error) {
      throw new Error(`Failed to process item ${item.designId}: ${error.message}`);
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Calculate bulk pricing with discounts
  calculateBulkPricing(items: BulkOrderItem[], basePrice: number): {
    subtotal: number;
    discount: number;
    total: number;
    discountPercentage: number;
  } {
    const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = quantity * basePrice;
    
    // Bulk discount tiers
    let discountPercentage = 0;
    if (quantity >= 50) {
      discountPercentage = 20; // 20% off for 50+ items
    } else if (quantity >= 25) {
      discountPercentage = 15; // 15% off for 25+ items  
    } else if (quantity >= 10) {
      discountPercentage = 10; // 10% off for 10+ items
    } else if (quantity >= 5) {
      discountPercentage = 5;  // 5% off for 5+ items
    }

    const discount = (subtotal * discountPercentage) / 100;
    const total = subtotal - discount;

    return {
      subtotal,
      discount,
      total,
      discountPercentage
    };
  }

  // Validate bulk order before processing
  validateBulkOrder(request: BulkOrderRequest): string[] {
    const errors: string[] = [];

    if (!request.items.length) {
      errors.push('No items in order');
    }

    if (request.items.length > 100) {
      errors.push('Maximum 100 items per bulk order');
    }

    for (const [index, item] of request.items.entries()) {
      if (!item.designId) {
        errors.push(`Item ${index + 1}: Missing design ID`);
      }
      if (!item.productId) {
        errors.push(`Item ${index + 1}: Missing product ID`);
      }
      if (!item.variantId) {
        errors.push(`Item ${index + 1}: Missing variant ID`);
      }
      if (item.quantity <= 0 || item.quantity > 50) {
        errors.push(`Item ${index + 1}: Quantity must be between 1 and 50`);
      }
    }

    // Validate customer info
    if (!request.customerInfo.email || !request.customerInfo.firstName || !request.customerInfo.lastName) {
      errors.push('Missing required customer information');
    }

    // Validate shipping address
    const shipping = request.shippingAddress;
    if (!shipping.address1 || !shipping.city || !shipping.zip || !shipping.country) {
      errors.push('Missing required shipping address fields');
    }

    return errors;
  }

  // Estimate processing time
  estimateProcessingTime(itemCount: number): number {
    const baseTimePerItem = 2000; // 2 seconds per item
    const batchOverhead = 500; // 0.5 seconds between batches
    const batches = Math.ceil(itemCount / this.maxConcurrentRequests);
    
    return (baseTimePerItem * itemCount / this.maxConcurrentRequests) + (batchOverhead * batches);
  }
}

// Global bulk order processor instance
export const bulkOrderProcessor = new BulkOrderProcessor();

// Helper function to create bulk order from cart items
export const createBulkOrderFromCart = (
  cartItems: BulkOrderItem[], 
  customerInfo: BulkOrderRequest['customerInfo'], 
  shippingAddress: BulkOrderRequest['shippingAddress'],
  paymentMethod: 'stripe' | 'test' = 'stripe'
): BulkOrderRequest => {
  const items: BulkOrderItem[] = cartItems.map(cartItem => ({
    designId: cartItem.designId,
    productId: cartItem.productId,
    variantId: cartItem.variantId,
    quantity: cartItem.quantity,
    placementConfig: cartItem.placement || {
      print_area: 'front',
      position: { x: 0, y: 0 },
      scale: 1
    }
  }));

  const pricing = bulkOrderProcessor.calculateBulkPricing(items, 19.99);

  return {
    items,
    customerInfo,
    shippingAddress,
    paymentMethod,
    totalAmount: pricing.total
  };
};

// Bulk order status tracking
export const trackBulkOrderProgress = (
  orderIds: string[],
  onProgress: (completed: number, total: number) => void
): Promise<void> => {
  return new Promise((resolve) => {
    let completed = 0;
    const total = orderIds.length;

    const checkStatus = async () => {
      // Simulate checking order status
      // In real implementation, this would call Printify API
      completed++;
      onProgress(completed, total);
      
      if (completed >= total) {
        resolve();
      } else {
        setTimeout(checkStatus, 1000);
      }
    };

    checkStatus();
  });
};

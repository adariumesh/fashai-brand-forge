// Payment Service Abstraction Layer
// Supports PayPal now, Stripe migration later

import { logger } from '@/utils/logger';

export interface PaymentItem {
  id: string;
  name: string;
  description: string;
  quantity: number;
  unit_amount: number; // in cents
  category?: 'DIGITAL_GOODS' | 'PHYSICAL_GOODS';
}

export interface PaymentOrder {
  id: string;
  amount: {
    total: number; // in cents
    currency: string;
  };
  items: PaymentItem[];
  customer: {
    email?: string;
    firstName?: string;
    lastName?: string;
  };
  metadata: {
    designId?: string;
    productId?: string;
    userId?: string;
    orderType: 'direct_sale' | 'marketplace_purchase';
  };
}

export interface PaymentResult {
  success: boolean;
  orderId: string;
  paymentId?: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  amount: number;
  currency: string;
  customerEmail?: string;
  errorMessage?: string;
  rawResponse?: unknown;
}

export interface PaymentProvider {
  name: string;
  createOrder(order: PaymentOrder): Promise<{ orderId: string; approvalUrl?: string }>;
  capturePayment(orderId: string, paymentData?: unknown): Promise<PaymentResult>;
  getOrderStatus(orderId: string): Promise<PaymentResult>;
  refundPayment(paymentId: string, amount?: number): Promise<{ success: boolean; refundId?: string }>;
  handleWebhook(payload: unknown, signature?: string): Promise<PaymentResult | null>;
}

export interface CreatorPayout {
  creatorId: string;
  email: string;
  amount: number; // in cents
  currency: string;
  designId: string;
  orderId: string;
  commission: number; // percentage
}

export interface PayoutResult {
  success: boolean;
  payoutId?: string;
  creatorId: string;
  amount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  errorMessage?: string;
}

export class PaymentService {
  private provider: PaymentProvider;

  constructor(provider: PaymentProvider) {
    this.provider = provider;
  }

  /**
   * Create a payment order
   */
  async createOrder(order: PaymentOrder): Promise<{ orderId: string; approvalUrl?: string }> {
    try {
      logger.business('payment_order_creation_started', {
        provider: this.provider.name,
        orderId: order.id,
        amount: order.amount.total,
        userId: order.metadata.userId,
        orderType: order.metadata.orderType
      });
      return await this.provider.createOrder(order);
    } catch (error) {
      logger.error('Payment order creation failed', {
        error,
        provider: this.provider.name,
        orderId: order.id,
        amount: order.amount.total
      });
      throw new Error(`Payment order creation failed: ${error.message}`);
    }
  }

  /**
   * Capture/complete a payment
   */
  async capturePayment(orderId: string, paymentData?: unknown): Promise<PaymentResult> {
    try {
      logger.business('payment_capture_started', {
        provider: this.provider.name,
        orderId
      });
      const result = await this.provider.capturePayment(orderId, paymentData);
      
      if (result.success) {
        logger.business('payment_captured_successfully', {
          orderId: result.orderId,
          amount: result.amount,
          currency: result.currency,
          provider: this.provider.name
        });
      } else {
        logger.error('Payment capture failed', {
          orderId: result.orderId,
          status: result.status,
          errorMessage: result.errorMessage,
          provider: this.provider.name
        });
      }
      
      return result;
    } catch (error) {
      logger.error('Payment capture error', {
        error,
        orderId,
        provider: this.provider.name
      });
      return {
        success: false,
        orderId,
        status: 'failed',
        amount: 0,
        currency: 'USD',
        errorMessage: error.message
      };
    }
  }

  /**
   * Get payment status
   */
  async getOrderStatus(orderId: string): Promise<PaymentResult> {
    try {
      return await this.provider.getOrderStatus(orderId);
    } catch (error) {
      logger.error('Get order status failed', {
        error,
        orderId,
        provider: this.provider.name
      });
      throw error;
    }
  }

  /**
   * Process refund
   */
  async refundPayment(paymentId: string, amount?: number): Promise<{ success: boolean; refundId?: string }> {
    try {
      logger.business('refund_processing_started', {
        provider: this.provider.name,
        paymentId,
        amount
      });
      return await this.provider.refundPayment(paymentId, amount);
    } catch (error) {
      logger.error('Refund processing failed', {
        error,
        paymentId,
        amount,
        provider: this.provider.name
      });
      throw error;
    }
  }

  /**
   * Handle webhook notifications
   */
  async handleWebhook(payload: unknown, signature?: string): Promise<PaymentResult | null> {
    try {
      return await this.provider.handleWebhook(payload, signature);
    } catch (error) {
      logger.error('Webhook handling failed', {
        error,
        provider: this.provider.name
      });
      throw error;
    }
  }

  /**
   * Calculate platform commission
   */
  calculateCommission(amount: number, commissionRate: number = 0.20): {
    platformFee: number;
    creatorEarnings: number;
    totalAmount: number;
  } {
    const platformFee = Math.round(amount * commissionRate);
    const creatorEarnings = amount - platformFee;
    
    return {
      platformFee,
      creatorEarnings,
      totalAmount: amount
    };
  }

  /**
   * Create payment order for direct design sale
   */
  async createDirectSaleOrder(
    designId: string,
    productInfo: {
      name: string;
      price: number; // in cents
      description?: string;
    },
    customerInfo: {
      email?: string;
      firstName?: string;
      lastName?: string;
    },
    userId?: string
  ): Promise<{ orderId: string; approvalUrl?: string }> {
    const order: PaymentOrder = {
      id: `direct-${designId}-${Date.now()}`,
      amount: {
        total: productInfo.price,
        currency: 'USD'
      },
      items: [{
        id: designId,
        name: productInfo.name,
        description: productInfo.description || 'Custom AI-generated design',
        quantity: 1,
        unit_amount: productInfo.price,
        category: 'PHYSICAL_GOODS'
      }],
      customer: customerInfo,
      metadata: {
        designId,
        userId,
        orderType: 'direct_sale'
      }
    };

    return this.createOrder(order);
  }

  /**
   * Create payment order for marketplace purchase
   */
  async createMarketplacePurchaseOrder(
    designId: string,
    creatorId: string,
    productInfo: {
      name: string;
      price: number; // in cents
      description?: string;
    },
    customerInfo: {
      email?: string;
      firstName?: string;
      lastName?: string;
    },
    userId?: string
  ): Promise<{ orderId: string; approvalUrl?: string; commission: ReturnType<PaymentService['calculateCommission']> }> {
    const commission = this.calculateCommission(productInfo.price);
    
    const order: PaymentOrder = {
      id: `marketplace-${designId}-${Date.now()}`,
      amount: {
        total: productInfo.price,
        currency: 'USD'
      },
      items: [{
        id: designId,
        name: productInfo.name,
        description: productInfo.description || 'Marketplace design purchase',
        quantity: 1,
        unit_amount: productInfo.price,
        category: 'PHYSICAL_GOODS'
      }],
      customer: customerInfo,
      metadata: {
        designId,
        userId,
        creatorId,
        orderType: 'marketplace_purchase',
        platformFee: commission.platformFee.toString(),
        creatorEarnings: commission.creatorEarnings.toString()
      }
    };

    const result = await this.createOrder(order);
    return { ...result, commission };
  }

  /**
   * Get provider name
   */
  getProviderName(): string {
    return this.provider.name;
  }
}

// Export provider types for registration
export { PaymentProvider, PaymentOrder, PaymentResult, CreatorPayout, PayoutResult };
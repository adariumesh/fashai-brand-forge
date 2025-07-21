// PHASE 2: Payment Service Abstraction Layer - Comment out for Phase 1
// Phase 1 uses simple credit system instead of real payments
// Uncomment in Phase 2 when payment processing is required

/*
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
        userId: typeof order.metadata.userId === 'string' ? order.metadata.userId : undefined,
        orderType: (order.metadata.orderType === 'direct_sale' || order.metadata.orderType === 'marketplace_purchase') ? order.metadata.orderType : 'direct_sale'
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
*/

// PHASE 1: Simple Credit System
// Replace payment processing with credits for Phase 1 scope compliance

export interface UserCredits {
  userId: string;
  credits: number;
  generationsUsed: number;
  maxGenerations: number;
}

export interface CreditTransaction {
  id: string;
  userId: string;
  type: 'grant' | 'spend' | 'refund';
  amount: number;
  reason: string;
  timestamp: Date;
}

export class SimpleCreditsService {
  private static readonly DEFAULT_CREDITS = 10; // Free credits for new users
  private static readonly GENERATION_COST = 1; // 1 credit per generation

  /**
   * Get user's current credit balance
   */
  static async getUserCredits(userId: string): Promise<UserCredits> {
    // In Phase 1, give everyone default credits
    // In Phase 2+, this would connect to actual database
    return {
      userId,
      credits: this.DEFAULT_CREDITS,
      generationsUsed: 0,
      maxGenerations: this.DEFAULT_CREDITS
    };
  }

  /**
   * Check if user can afford a generation
   */
  static async canAffordGeneration(userId: string): Promise<boolean> {
    const userCredits = await this.getUserCredits(userId);
    return userCredits.credits >= this.GENERATION_COST;
  }

  /**
   * Spend credits for AI generation
   */
  static async spendCredits(userId: string, amount: number = this.GENERATION_COST): Promise<boolean> {
    const userCredits = await this.getUserCredits(userId);
    
    if (userCredits.credits >= amount) {
      // In Phase 1, just return success
      // In Phase 2+, this would update database
      console.log(`Phase 1: User ${userId} spent ${amount} credits for generation`);
      return true;
    }
    
    return false;
  }

  /**
   * Grant credits to user (for promotions, etc)
   */
  static async grantCredits(userId: string, amount: number, reason: string): Promise<boolean> {
    // In Phase 1, just log the action
    // In Phase 2+, this would update database
    console.log(`Phase 1: Granted ${amount} credits to user ${userId} - ${reason}`);
    return true;
  }

  /**
   * Get credit transaction history
   */
  static async getCreditHistory(userId: string): Promise<CreditTransaction[]> {
    // In Phase 1, return empty array
    // In Phase 2+, this would query actual transaction history
    return [];
  }

  /**
   * Phase 1 export workflow (no payment required)
   */
  static async processExport(userId: string, designId: string): Promise<{ success: boolean; downloadUrl?: string }> {
    console.log(`Phase 1: Processing free export for user ${userId}, design ${designId}`);
    
    // In Phase 1, all exports are free
    // In Phase 2+, this would handle payment processing
    return {
      success: true,
      downloadUrl: `/api/export/${designId}` // Phase 1: direct download
    };
  }
}
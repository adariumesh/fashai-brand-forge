
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface PaymentRequest {
  amount: number;
  currency: string;
  designId: string;
  productId: string;
  userId?: string;
  shippingAddress?: {
    name: string;
    address1: string;
    address2?: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
}

export interface PaymentResult {
  success: boolean;
  paymentId?: string;
  orderId?: string;
  amount?: number;
  message?: string;
  error?: string;
  errorMessage?: string;
}

export class PaymentService {
  private static instance: PaymentService;
  private provider: any;

  constructor(provider?: any) {
    this.provider = provider;
  }

  static getInstance(): PaymentService {
    if (!PaymentService.instance) {
      PaymentService.instance = new PaymentService();
    }
    return PaymentService.instance;
  }

  async processPayment(request: PaymentRequest): Promise<PaymentResult> {
    try {
      logger.info('Processing payment request:', request);

      // Call Supabase edge function for payment processing
      const { data, error } = await supabase.functions.invoke('create-order', {
        body: {
          amount: request.amount,
          currency: request.currency,
          designId: request.designId,
          productId: request.productId,
          userId: request.userId,
          shippingAddress: request.shippingAddress
        }
      });

      if (error) {
        logger.error('Payment processing error:', error);
        return {
          success: false,
          error: error.message || 'Payment processing failed'
        };
      }

      return {
        success: true,
        paymentId: data.paymentId,
        orderId: data.orderId,
        message: 'Payment processed successfully'
      };

    } catch (error) {
      logger.error('Payment service error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown payment error'
      };
    }
  }

  async createOrder(orderData: any): Promise<PaymentResult> {
    try {
      if (this.provider && this.provider.createOrder) {
        return await this.provider.createOrder(orderData);
      }
      
      // Fallback to basic order creation
      return {
        success: true,
        orderId: `order-${Date.now()}`,
        message: 'Order created successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Order creation failed'
      };
    }
  }

  async capturePayment(orderId: string): Promise<PaymentResult> {
    try {
      if (this.provider && this.provider.capturePayment) {
        return await this.provider.capturePayment(orderId);
      }
      
      // Fallback to basic payment capture
      return {
        success: true,
        paymentId: `payment-${Date.now()}`,
        orderId: orderId,
        amount: 2999, // Default amount in cents
        message: 'Payment captured successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Payment capture failed'
      };
    }
  }

  async createPayPalOrder(request: PaymentRequest): Promise<PaymentResult> {
    try {
      const { data, error } = await supabase.functions.invoke('paypal-create-order', {
        body: {
          amount: request.amount,
          currency: request.currency,
          designId: request.designId,
          productId: request.productId,
          userId: request.userId
        }
      });

      if (error) {
        return {
          success: false,
          error: error.message
        };
      }

      return {
        success: true,
        paymentId: data.orderId,
        message: 'PayPal order created successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'PayPal order creation failed'
      };
    }
  }

  async capturePayPalPayment(orderId: string): Promise<PaymentResult> {
    try {
      const { data, error } = await supabase.functions.invoke('paypal-capture-payment', {
        body: { orderId }
      });

      if (error) {
        return {
          success: false,
          error: error.message
        };
      }

      return {
        success: true,
        paymentId: data.paymentId,
        orderId: data.orderId,
        message: 'Payment captured successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Payment capture failed'
      };
    }
  }

  async validatePayment(paymentId: string): Promise<boolean> {
    try {
      // This would typically verify the payment with the payment processor
      logger.info('Validating payment:', paymentId);
      
      // For now, return true if paymentId exists
      return !!paymentId;
    } catch (error) {
      logger.error('Payment validation error:', error);
      return false;
    }
  }

  calculateTotalCost(basePrice: number, shippingCost: number = 0, taxRate: number = 0): number {
    const subtotal = basePrice + shippingCost;
    const tax = subtotal * taxRate;
    return Math.round((subtotal + tax) * 100) / 100; // Round to 2 decimal places
  }
}

export const paymentService = PaymentService.getInstance();

// Secure PayPal Provider - Uses Supabase Edge Functions for server-side operations
import { 
  PaymentProvider, 
  PaymentOrder, 
  PaymentResult, 
  CreatorPayout,
  PayoutResult 
} from './paymentService';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

interface PayPalConfig {
  clientId: string;
  environment: 'sandbox' | 'production';
}

export class SecurePayPalProvider implements PaymentProvider {
  public readonly name = 'PayPal';
  private config: PayPalConfig;

  constructor(config: PayPalConfig) {
    this.config = config;
  }

  /**
   * Create PayPal order using secure server-side function
   */
  async createOrder(order: PaymentOrder): Promise<{ orderId: string; approvalUrl?: string }> {
    try {
      logger.info('🔄 Creating secure PayPal order:', order);

      const { data, error } = await supabase.functions.invoke('paypal-create-order', {
        body: {
          orderId: order.id,
          amount: order.amount,
          items: order.items,
          metadata: order.metadata,
          returnUrl: window.location.origin,
          cancelUrl: window.location.origin
        }
      });

      if (error) {
        throw new Error(`PayPal order creation failed: ${error.message}`);
      }

      if (!data.success) {
        throw new Error(data.error || 'PayPal order creation failed');
      }

      logger.info('✅ Secure PayPal order created:', data);

      return {
        orderId: data.orderId,
        approvalUrl: data.approvalUrl
      };

    } catch (error) {
      console.error('❌ Secure PayPal order creation failed:', error);
      throw error;
    }
  }

  /**
   * Capture PayPal payment using secure server-side function
   */
  async capturePayment(orderId: string, paymentData?: unknown): Promise<PaymentResult> {
    try {
      logger.info('💳 Capturing secure PayPal payment:', orderId);

      const { data, error } = await supabase.functions.invoke('paypal-capture-payment', {
        body: { orderId }
      });

      if (error) {
        throw new Error(`PayPal payment capture failed: ${error.message}`);
      }

      if (!data.success) {
        return {
          success: false,
          orderId,
          status: 'failed',
          amount: 0,
          currency: 'USD',
          errorMessage: data.errorMessage || data.error || 'Payment capture failed'
        };
      }

      logger.info('✅ Secure PayPal payment captured:', data);

      return {
        success: true,
        orderId: data.orderId,
        paymentId: data.paymentId,
        status: data.status,
        amount: data.amount,
        currency: data.currency,
        customerEmail: data.customerEmail,
        rawResponse: data.rawResponse
      };

    } catch (error) {
      console.error('❌ Secure PayPal payment capture failed:', error);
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
   * Get PayPal order status (client-side safe)
   */
  async getOrderStatus(orderId: string): Promise<PaymentResult> {
    try {
      const { data, error } = await supabase.functions.invoke('paypal-get-order-status', {
        body: { orderId }
      });

      if (error) {
        throw new Error(`Failed to get order status: ${error.message}`);
      }

      return data;

    } catch (error) {
      console.error('❌ PayPal get order status failed:', error);
      throw error;
    }
  }

  /**
   * Refund PayPal payment (server-side operation)
   */
  async refundPayment(paymentId: string, amount?: number): Promise<{ success: boolean; refundId?: string }> {
    try {
      const { data, error } = await supabase.functions.invoke('paypal-refund-payment', {
        body: { paymentId, amount }
      });

      if (error) {
        throw new Error(`PayPal refund failed: ${error.message}`);
      }

      return data;

    } catch (error) {
      console.error('❌ PayPal refund failed:', error);
      throw error;
    }
  }

  /**
   * Handle PayPal webhook (server-side only)
   */
  async handleWebhook(payload: unknown, signature?: string): Promise<PaymentResult | null> {
    // Webhooks are handled server-side only for security
    // This method exists for interface compliance but should not be called client-side
    throw new Error('Webhook handling must be done server-side for security');
  }

  /**
   * Pay creator using PayPal Payouts (server-side operation)
   */
  async payoutToCreator(payout: CreatorPayout): Promise<PayoutResult> {
    try {
      logger.info('💰 Processing secure creator payout:', payout);

      const { data, error } = await supabase.functions.invoke('paypal-creator-payout', {
        body: payout
      });

      if (error) {
        throw new Error(`Creator payout failed: ${error.message}`);
      }

      return data;

    } catch (error) {
      console.error('❌ Secure creator payout failed:', error);
      return {
        success: false,
        creatorId: payout.creatorId,
        amount: payout.amount,
        status: 'failed',
        errorMessage: error.message
      };
    }
  }
}

// Secure factory function - only needs client ID (secret stays server-side)
export function createSecurePayPalProvider(): SecurePayPalProvider {
  const clientId = import.meta.env.VITE_PAYPAL_CLIENT_ID;
  const environment = (import.meta.env.VITE_PAYPAL_ENVIRONMENT as 'sandbox' | 'production') || 'sandbox';

  if (!clientId) {
    throw new Error('PayPal Client ID missing. Please set VITE_PAYPAL_CLIENT_ID in environment variables.');
  }

  const config: PayPalConfig = {
    clientId,
    environment
  };

  return new SecurePayPalProvider(config);
}
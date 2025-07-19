
// Stripe Payment Provider Implementation
<<<<<<< Updated upstream
=======
import Stripe from 'stripe';
import { logger } from '@/utils/logger';
>>>>>>> Stashed changes
import { 
  PaymentProvider, 
  PaymentOrder, 
  PaymentResult, 
  CreatorPayout,
  PayoutResult 
} from './paymentService';
import { logger } from '@/utils/logger';

interface StripeConfig {
  secretKey: string;
  publishableKey: string;
  webhookSecret?: string;
}

export class StripeProvider implements PaymentProvider {
  public readonly name = 'Stripe';
  private config: StripeConfig;
<<<<<<< Updated upstream
  private stripe: unknown;
=======
  private stripe: Stripe;
>>>>>>> Stashed changes

  constructor(config: StripeConfig) {
    this.config = config;
    if (!config.secretKey) {
      throw new Error('Stripe secret key is required');
    }
    this.stripe = new Stripe(config.secretKey, { 
      apiVersion: '2024-06-20',
      typescript: true
    });
  }

  async createOrder(order: PaymentOrder): Promise<{ orderId: string; approvalUrl?: string }> {
    logger.info('StripeProvider: createOrder', { amount: order.amount, currency: order.currency });
    
    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(order.amount * 100), // Convert to cents
        currency: order.currency.toLowerCase(),
        automatic_payment_methods: {
          enabled: true,
        },
        metadata: {
          order_id: order.orderId,
          customer_email: order.customerEmail || '',
          description: order.description || 'Custom Design Purchase'
        }
      });
      
      logger.info('Stripe PaymentIntent created', { id: paymentIntent.id });
      
      return {
        orderId: paymentIntent.client_secret!,
        approvalUrl: undefined // Stripe uses client_secret for frontend integration
      };
    } catch (error) {
      logger.error('Stripe createOrder failed', { error });
      throw new Error(`Stripe payment creation failed: ${error.message}`);
    }
  }

  async capturePayment(orderId: string, paymentData?: unknown): Promise<PaymentResult> {
<<<<<<< Updated upstream
    logger.info('StripeProvider: capturePayment (placeholder)');
    // In a real implementation, this would confirm the PaymentIntent
    return {
      success: true,
      orderId: orderId,
      paymentId: `ch_mock_${Date.now()}`,
      status: 'completed',
      amount: 0, // Placeholder
      currency: 'USD',
      customerEmail: (paymentData as any)?.customerEmail,
      rawResponse: {}
    };
=======
    logger.info('StripeProvider: capturePayment', { orderId });
    
    try {
      // For Stripe, we retrieve the PaymentIntent by client_secret
      const paymentIntent = await this.stripe.paymentIntents.retrieve(orderId);
      
      logger.info('Stripe PaymentIntent retrieved', { 
        id: paymentIntent.id, 
        status: paymentIntent.status 
      });
      
      return {
        success: paymentIntent.status === 'succeeded',
        orderId: paymentIntent.id,
        paymentId: paymentIntent.latest_charge as string,
        status: paymentIntent.status === 'succeeded' ? 'completed' : 'pending',
        amount: paymentIntent.amount / 100, // Convert back to dollars
        currency: paymentIntent.currency.toUpperCase(),
        customerEmail: paymentIntent.receipt_email || undefined,
        rawResponse: paymentIntent
      };
    } catch (error) {
      logger.error('Stripe capturePayment failed', { error });
      return {
        success: false,
        orderId: orderId,
        status: 'failed',
        amount: 0,
        currency: 'USD',
        errorMessage: error.message
      };
    }
>>>>>>> Stashed changes
  }

  async getOrderStatus(orderId: string): Promise<PaymentResult> {
    logger.info('StripeProvider: getOrderStatus', { orderId });
    
    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(orderId);
      
      return {
        success: true,
        orderId: paymentIntent.id,
        paymentId: paymentIntent.latest_charge as string,
        status: this.mapStripeStatus(paymentIntent.status),
        amount: paymentIntent.amount / 100,
        currency: paymentIntent.currency.toUpperCase(),
        customerEmail: paymentIntent.receipt_email || undefined,
        rawResponse: paymentIntent
      };
    } catch (error) {
      logger.error('Stripe getOrderStatus failed', { error });
      return {
        success: false,
        orderId: orderId,
        status: 'failed',
        amount: 0,
        currency: 'USD',
        errorMessage: error.message
      };
    }
  }

  async refundPayment(paymentId: string, amount?: number): Promise<{ success: boolean; refundId?: string }> {
    logger.info('StripeProvider: refundPayment', { paymentId, amount });
    
    try {
      const refundData: Stripe.RefundCreateParams = {
        charge: paymentId
      };
      
      if (amount) {
        refundData.amount = Math.round(amount * 100); // Convert to cents
      }
      
      const refund = await this.stripe.refunds.create(refundData);
      
      logger.info('Stripe refund created', { id: refund.id });
      
      return {
        success: refund.status === 'succeeded',
        refundId: refund.id
      };
    } catch (error) {
      logger.error('Stripe refundPayment failed', { error });
      return {
        success: false,
        refundId: undefined
      };
    }
  }

  async handleWebhook(payload: unknown, signature?: string): Promise<PaymentResult | null> {
    logger.info('StripeProvider: handleWebhook');
    
    if (!signature || !this.config.webhookSecret) {
      logger.error('Missing webhook signature or secret');
      return null;
    }
    
    try {
      const event = this.stripe.webhooks.constructEvent(
        payload as string | Buffer,
        signature,
        this.config.webhookSecret
      );
      
      logger.info('Stripe webhook verified', { type: event.type });
      
      // Handle payment_intent.succeeded event
      if (event.type === 'payment_intent.succeeded') {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        
        return {
          success: true,
          orderId: paymentIntent.id,
          paymentId: paymentIntent.latest_charge as string,
          status: 'completed',
          amount: paymentIntent.amount / 100,
          currency: paymentIntent.currency.toUpperCase(),
          customerEmail: paymentIntent.receipt_email || undefined,
          rawResponse: paymentIntent
        };
      }
      
      return null;
    } catch (error) {
      logger.error('Stripe webhook verification failed', { error });
      return null;
    }
  }

  // Stripe does not directly handle creator payouts in the same way as PayPal Mass Payments.
  // This would typically be handled by a separate payout service or Stripe Connect.
  async payoutToCreator(payout: CreatorPayout): Promise<PayoutResult> {
    logger.info('StripeProvider: payoutToCreator - not implemented');
    return {
      success: false,
      creatorId: payout.creatorId,
      amount: payout.amount,
      status: 'failed',
      errorMessage: 'Stripe does not support direct mass payouts like PayPal. Consider Stripe Connect.'
    };
  }
  
  private mapStripeStatus(stripeStatus: string): string {
    switch (stripeStatus) {
      case 'succeeded':
        return 'completed';
      case 'processing':
        return 'pending';
      case 'requires_payment_method':
      case 'requires_confirmation':
      case 'requires_action':
        return 'pending';
      case 'canceled':
        return 'cancelled';
      default:
        return 'failed';
    }
  }
}

// Factory function to create Stripe provider
export function createStripeProvider(): StripeProvider {
  const config: StripeConfig = {
    secretKey: process.env.STRIPE_SECRET_KEY || import.meta.env.VITE_STRIPE_SECRET_KEY || '',
    publishableKey: process.env.VITE_STRIPE_PUBLISHABLE_KEY || import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || import.meta.env.VITE_STRIPE_WEBHOOK_SECRET || ''
  };

  if (!config.secretKey || !config.publishableKey) {
    throw new Error('Stripe configuration missing. Please set STRIPE_SECRET_KEY and VITE_STRIPE_PUBLISHABLE_KEY environment variables.');
  }

  return new StripeProvider(config);
}

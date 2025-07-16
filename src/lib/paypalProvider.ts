// PayPal Payment Provider Implementation
import { 
import { logger } from '@/utils/logger';
  PaymentProvider, 
  PaymentOrder, 
  PaymentResult, 
  PaymentItem,
  CreatorPayout,
  PayoutResult 
} from './paymentService';

interface PayPalConfig {
  clientId: string;
  clientSecret: string;
  environment: 'sandbox' | 'production';
  webhookSecret?: string;
}

interface PayPalOrderRequest {
  intent: 'CAPTURE';
  purchase_units: Array<{
    reference_id: string;
    description: string;
    amount: {
      currency_code: string;
      value: string;
      breakdown: {
        item_total: {
          currency_code: string;
          value: string;
        };
      };
    };
    items: Array<{
      name: string;
      description: string;
      unit_amount: {
        currency_code: string;
        value: string;
      };
      quantity: string;
      category: 'DIGITAL_GOODS' | 'PHYSICAL_GOODS';
    }>;
    custom_id: string;
  }>;
  payment_source?: {
    paypal?: {
      experience_context?: {
        brand_name: string;
        shipping_preference: 'NO_SHIPPING' | 'SET_PROVIDED_ADDRESS';
        user_action: 'PAY_NOW' | 'CONTINUE';
        return_url: string;
        cancel_url: string;
      };
    };
  };
}

interface PayPalAccessTokenResponse { access_token: string; expires_in: number; }

interface PayPalWebhookPayload { event_type: string; resource: unknown; }

interface PayPalLink { href: string; rel: string; method: string; }

interface PayPalOrderResponse { 
  id: string; 
  status: string; 
  purchase_units?: any[]; 
  links?: PayPalLink[]; 
  payer?: { email_address: string; }; 
}

interface PayPalPayoutResponse { 
  batch_header: { payout_batch_id: string; batch_status: string; time_created: string; }; 
  links?: PayPalLink[]; 
}

export class PayPalProvider implements PaymentProvider {
  public readonly name = 'PayPal';
  private config: PayPalConfig;
  private baseUrl: string;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(config: PayPalConfig) {
    this.config = config;
    this.baseUrl = config.environment === 'production' 
      ? 'https://api-m.paypal.com' 
      : 'https://api-m.sandbox.paypal.com';
  }

  /**
   * Get or refresh PayPal access token
   */
  private async getAccessToken(): Promise<string> {
    // Return cached token if still valid (expires 5 minutes early for safety)
    if (this.accessToken && Date.now() < this.tokenExpiry - 300000) {
      return this.accessToken;
    }

    try {
      const response = await fetch(`${this.baseUrl}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${btoa(`${this.config.clientId}:${this.config.clientSecret}`)}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials'
      });

      if (!response.ok) {
        throw new Error(`PayPal auth failed: ${response.status}`);
      }

      const data: PayPalAccessTokenResponse = await response.json();
      this.accessToken = data.access_token;
      this.tokenExpiry = Date.now() + (data.expires_in * 1000);
      
      logger.info('✅ PayPal access token obtained');
      return this.accessToken;
    } catch (error) {
      console.error('❌ PayPal authentication failed:', error);
      throw new Error(`PayPal authentication failed: ${error.message}`);
    }
  }

  /**
   * Make authenticated API request to PayPal
   */
  private async apiRequest(endpoint: string, options: RequestInit = {}): Promise<unknown> {
    const token = await this.getAccessToken();
    
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'PayPal-Request-Id': `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        ...options.headers,
      },
    });

    const responseData = await response.json();

    if (!response.ok) {
      console.error('❌ PayPal API error:', responseData);
      throw new Error(`PayPal API error: ${ (responseData as any).message || response.statusText}`);
    }

    return responseData;
  }

  /**
   * Create PayPal order
   */
  async createOrder(order: PaymentOrder): Promise<{ orderId: string; approvalUrl?: string }> {
    try {
      const paypalOrder: PayPalOrderRequest = {
        intent: 'CAPTURE',
        purchase_units: [{
          reference_id: order.id,
          description: `Fashai Brand Forge - ${order.items[0]?.name || 'Custom Design'}`,
          amount: {
            currency_code: order.amount.currency,
            value: (order.amount.total / 100).toFixed(2), // Convert cents to dollars
            breakdown: {
              item_total: {
                currency_code: order.amount.currency,
                value: (order.amount.total / 100).toFixed(2)
              }
            }
          },
          items: order.items.map(item => ({
            name: item.name.substring(0, 127), // PayPal limits name to 127 chars
            description: item.description?.substring(0, 127) || '',
            unit_amount: {
              currency_code: order.amount.currency,
              value: (item.unit_amount / 100).toFixed(2)
            },
            quantity: item.quantity.toString(),
            category: item.category || 'PHYSICAL_GOODS'
          })),
          custom_id: JSON.stringify({
            orderId: order.id,
            designId: order.metadata.designId,
            userId: order.metadata.userId,
            orderType: order.metadata.orderType
          })
        }],
        payment_source: {
          paypal: {
            experience_context: {
              brand_name: 'Fashai Brand Forge',
              shipping_preference: 'NO_SHIPPING',
              user_action: 'PAY_NOW',
              return_url: `${window.location.origin}/order-confirmation`,
              cancel_url: `${window.location.origin}/checkout`
            }
          }
        }
      };

      logger.info('🔄 Creating PayPal order:', paypalOrder);

      const response = await this.apiRequest('/v2/checkout/orders', {
        method: 'POST',
        body: JSON.stringify(paypalOrder)
      });

      logger.info('✅ PayPal order created:', response);

      // Find approval URL for redirect
      const approvalUrl = response.links?.find((link: PayPalLink) => link.rel === 'approve')?.href;

      return {
        orderId: response.id,
        approvalUrl
      };

    } catch (error) {
      console.error('❌ PayPal order creation failed:', error);
      throw error;
    }
  }

  /**
   * Capture PayPal payment
   */
  async capturePayment(orderId: string, paymentData?: unknown): Promise<PaymentResult> {
    try {
      logger.info('💳 Capturing PayPal payment:', orderId);

      const response = await this.apiRequest(`/v2/checkout/orders/${orderId}/capture`, {
        method: 'POST'
      });

      logger.info('✅ PayPal payment captured:', response);

      const purchase_unit = response.purchase_units?.[0];
      const capture = purchase_unit?.payments?.captures?.[0];

      if (capture?.status === 'COMPLETED') {
        // Parse custom metadata
        let metadata = {};
        try {
          metadata = JSON.parse(purchase_unit.custom_id || '{}');
        } catch (e) {
          console.warn('Could not parse custom metadata:', purchase_unit.custom_id);
        }

        return {
          success: true,
          orderId: response.id,
          paymentId: capture.id,
          status: 'completed',
          amount: Math.round(parseFloat(capture.amount.value) * 100), // Convert to cents
          currency: capture.amount.currency_code,
          customerEmail: response.payer?.email_address,
          rawResponse: response
        };
      } else {
        return {
          success: false,
          orderId: response.id,
          status: 'failed',
          amount: 0,
          currency: 'USD',
          errorMessage: `Payment capture failed: ${capture?.status || 'unknown'}`
        };
      }

    } catch (error) {
      console.error('❌ PayPal payment capture failed:', error);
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
   * Get PayPal order status
   */
  async getOrderStatus(orderId: string): Promise<PaymentResult> {
    try {
      const response: PayPalOrderResponse = await this.apiRequest(`/v2/checkout/orders/${orderId}`);
      
      const purchase_unit = response.purchase_units?.[0];
      const capture = purchase_unit?.payments?.captures?.[0];

      let status: PaymentResult['status'] = 'pending';
      let amount = 0;

      if (response.status === 'COMPLETED' && capture) {
        status = capture.status === 'COMPLETED' ? 'completed' : 'pending';
        amount = Math.round(parseFloat(capture.amount.value) * 100);
      } else if (response.status === 'CANCELLED') {
        status = 'cancelled';
      }

      return {
        success: status === 'completed',
        orderId: response.id,
        paymentId: capture?.id,
        status,
        amount,
        currency: purchase_unit?.amount?.currency_code || 'USD',
        customerEmail: response.payer?.email_address,
        rawResponse: response
      };

    } catch (error) {
      console.error('❌ PayPal get order status failed:', error);
      throw error;
    }
  }

  /**
   * Refund PayPal payment
   */
  async refundPayment(paymentId: string, amount?: number): Promise<{ success: boolean; refundId?: string }> {
    try {
      const refundData: any = {};
      
      if (amount) {
        refundData.amount = {
          value: (amount / 100).toFixed(2),
          currency_code: 'USD'
        };
      }

      const response = await this.apiRequest(`/v2/payments/captures/${paymentId}/refund`, {
        method: 'POST',
        body: JSON.stringify(refundData)
      });

      return {
        success: response.status === 'COMPLETED',
        refundId: response.id
      };

    } catch (error) {
      console.error('❌ PayPal refund failed:', error);
      throw error;
    }
  }

  /**
   * Handle PayPal webhook
   */
  async handleWebhook(payload: unknown, signature?: string): Promise<PaymentResult | null> {
    try {
      // Verify webhook signature if provided
      if (signature && this.config.webhookSecret) {
        // PayPal webhook verification would go here
        // For now, we'll process without verification in development
      }

      const eventType = (payload as PayPalWebhookPayload).event_type;
      logger.info('🔔 PayPal webhook received:', eventType);

      if (eventType === 'CHECKOUT.ORDER.COMPLETED' || eventType === 'PAYMENT.CAPTURE.COMPLETED') {
        const resource = (payload as PayPalWebhookPayload).resource;
        
        return {
          success: true,
          orderId: resource.id,
          paymentId: resource.id,
          status: 'completed',
          amount: Math.round(parseFloat((resource as any).amount?.value || '0') * 100),
          currency: (resource as any).amount?.currency_code || 'USD',
          rawResponse: payload
        };
      }

      return null; // Event not relevant

    } catch (error) {
      console.error('❌ PayPal webhook handling failed:', error);
      throw error;
    }
  }

  /**
   * Pay creator using PayPal Payouts (Mass Payments)
   */
  async payoutToCreator(payout: CreatorPayout): Promise<PayoutResult> {
    try {
      logger.info('💰 Processing creator payout:', payout);

      const payoutData = {
        sender_batch_header: {
          sender_batch_id: `payout-${payout.creatorId}-${Date.now()}`,
          email_subject: 'You have received a payment from Fashai Brand Forge',
          email_message: `Congratulations! You've earned ${(payout.amount / 100).toFixed(2)} from your design sales.`
        },
        items: [{
          recipient_type: 'EMAIL',
          amount: {
            value: (payout.amount / 100).toFixed(2),
            currency: payout.currency
          },
          receiver: payout.email,
          note: `Royalty payment for design ${payout.designId}`,
          sender_item_id: `${payout.designId}-${payout.orderId}`
        }]
      };

      const response: PayPalPayoutResponse = await this.apiRequest('/v1/payments/payouts', {
        method: 'POST',
        body: JSON.stringify(payoutData)
      });

      return {
        success: true,
        payoutId: response.batch_header.payout_batch_id,
        creatorId: payout.creatorId,
        amount: payout.amount,
        status: 'processing'
      };

    } catch (error) {
      console.error('❌ Creator payout failed:', error);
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

// Factory function to create PayPal provider
export function createPayPalProvider(): PayPalProvider {
  const config: PayPalConfig = {
    clientId: import.meta.env.VITE_PAYPAL_CLIENT_ID || '',
    clientSecret: import.meta.env.VITE_PAYPAL_CLIENT_SECRET || '',
    environment: (import.meta.env.VITE_PAYPAL_ENVIRONMENT as 'sandbox' | 'production') || 'sandbox',
    webhookSecret: import.meta.env.VITE_PAYPAL_WEBHOOK_SECRET
  };

  if (!config.clientId || !config.clientSecret) {
    throw new Error('PayPal configuration missing. Please set VITE_PAYPAL_CLIENT_ID and VITE_PAYPAL_CLIENT_SECRET');
  }

  return new PayPalProvider(config);
}



import { useState } from 'react';
import { PayPalButtons, usePayPalScriptReducer } from '@paypal/react-paypal-js';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { CreditCard, Shield, Check } from 'lucide-react';
import { createPayPalProvider } from '@/lib/paypalProvider';
import { createStripeProvider } from '@/lib/stripeProvider'; // Import Stripe provider
import { PaymentService } from '@/lib/paymentService';
import { logger } from '@/utils/logger';

// Determine active payment gateway
const activePaymentGateway = import.meta.env.VITE_ACTIVE_PAYMENT_GATEWAY || "paypal";

interface PaymentData {
  method: 'paypal' | 'apple-pay' | 'google-pay' | 'card' | 'stripe';
  transactionId: string;
  amount: number;
  status: 'completed' | 'failed' | 'pending';
  paypalOrderId?: string;
  paypalPaymentId?: string;
  stripePaymentIntentId?: string;
}

interface MobilePaymentProps {
  amount: number;
  onPaymentSuccess: (paymentData: PaymentData) => void;
  onPaymentError: (error: string) => void;
  disabled?: boolean;
  orderData?: {
    designId?: string;
    productId?: string;
    userId?: string;
    customerInfo?: { email?: string; firstName?: string; lastName?: string; };
  };
}

export const MobilePayment = ({ 
  amount, 
  onPaymentSuccess, 
  onPaymentError, 
  disabled = false,
  orderData = {}
}: MobilePaymentProps) => {
  const [processing, setProcessing] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [paymentService, setPaymentService] = useState<PaymentService | null>(null);
  const { toast } = useToast();
  const [{ isPending, isRejected }] = usePayPalScriptReducer();

  // Initialize payment service based on active gateway
  useState(() => {
    try {
      let provider;
      if (activePaymentGateway === "paypal") {
        provider = createPayPalProvider();
      } else if (activePaymentGateway === "stripe") {
        provider = createStripeProvider();
      } else {
        throw new Error("Invalid payment gateway configured");
      }
      setPaymentService(new PaymentService(provider));
    } catch (error) {
      console.error(`${activePaymentGateway} initialization failed:`, error);
      onPaymentError(`${activePaymentGateway} configuration error. Please check environment variables.`);
    }
  });

  // PayPal order creation
  const createPayPalOrder = async () => {
    if (!paymentService) {
      throw new Error('Payment service not initialized');
    }

    try {
      const order = {
        id: `mobile-order-${Date.now()}`,
        amount: {
          total: Math.round(amount * 100), // Convert to cents
          currency: 'USD'
        },
        items: [{
          id: orderData.designId || 'design-1',
          name: 'Custom AI Design',
          description: 'Custom t-shirt design created with AI',
          quantity: 1,
          unit_amount: Math.round(amount * 100),
          category: 'PHYSICAL_GOODS' as const
        }],
        customer: {
          email: orderData.customerInfo?.email,
          firstName: orderData.customerInfo?.firstName,
          lastName: orderData.customerInfo?.lastName
        },
        metadata: {
          designId: orderData.designId,
          productId: orderData.productId,
          userId: orderData.userId,
          orderType: 'direct_sale' as const
        }
      };

      const result = await paymentService.createOrder(order);
      return result.orderId;
    } catch (error) {
      logger.error('PayPal order creation failed in mobile payment', {
        error,
        amount,
        userId: orderData.userId,
        designId: orderData.designId
      });
      throw error;
    }
  };

  // PayPal payment capture
  const capturePayPalPayment = async (orderId: string) => {
    if (!paymentService) {
      throw new Error('Payment service not initialized');
    }

    try {
      const result = await paymentService.capturePayment(orderId);
      
      if (result.success) {
        const paymentData: PaymentData = {
          method: 'paypal',
          transactionId: result.paymentId || result.orderId,
          amount: result.amount / 100, // Convert back to dollars
          status: 'completed',
          paypalOrderId: result.orderId,
          paypalPaymentId: result.paymentId
        };

        onPaymentSuccess(paymentData);
        
        toast({
          title: "Payment Successful",
          description: "PayPal payment completed successfully.",
        });
      } else {
        throw new Error(result.errorMessage || 'Payment capture failed');
      }
    } catch (error) {
      logger.error('PayPal payment capture failed in mobile payment', {
        error,
        orderId,
        amount,
        userId: orderData.userId
      });
      onPaymentError(`Payment failed: ${error.message}`);
    }
  };

  // Stripe order creation (placeholder)
  const createStripeOrder = async () => {
    if (!paymentService) {
      throw new Error('Payment service not initialized');
    }
    // In a real implementation, you would interact with Stripe Elements here
    // For now, we'll use the placeholder from StripeProvider
    try {
      const order = {
        id: `mobile-order-${Date.now()}`,
        amount: {
          total: Math.round(amount * 100),
          currency: 'USD'
        },
        items: [{
          id: orderData.designId || 'design-1',
          name: 'Custom AI Design',
          description: 'Custom t-shirt design created with AI',
          quantity: 1,
          unit_amount: Math.round(amount * 100),
          category: 'PHYSICAL_GOODS' as const
        }],
        customer: {
          email: orderData.customerInfo?.email,
          firstName: orderData.customerInfo?.firstName,
          lastName: orderData.customerInfo?.lastName
        },
        metadata: {
          designId: orderData.designId,
          productId: orderData.productId,
          userId: orderData.userId,
          orderType: 'direct_sale' as const
        }
      };
      const result = await paymentService.createOrder(order);
      return result.orderId;
    } catch (error) {
      logger.error('Stripe order creation failed in mobile payment', {
        error,
        amount,
        userId: orderData.userId,
        designId: orderData.designId
      });
      throw error;
    }
  };

  // Stripe payment capture (placeholder)
  const captureStripePayment = async (paymentIntentId: string) => {
    if (!paymentService) {
      throw new Error('Payment service not initialized');
    }
    try {
      const result = await paymentService.capturePayment(paymentIntentId);
      if (result.success) {
        const paymentData: PaymentData = {
          method: 'stripe',
          transactionId: result.paymentId || result.orderId,
          amount: result.amount / 100,
          status: 'completed',
          stripePaymentIntentId: result.orderId,
        };
        onPaymentSuccess(paymentData);
        toast({
          title: "Payment Successful",
          description: "Stripe payment completed successfully.",
        });
      } else {
        throw new Error(result.errorMessage || 'Payment capture failed');
      }
    } catch (error) {
      logger.error('Stripe payment capture failed in mobile payment', {
        error,
        paymentIntentId,
        amount,
        userId: orderData.userId
      });
      onPaymentError(`Payment failed: ${error.message}`);
    }
  };

  // Fallback payment methods (Apple Pay, Google Pay)
  const handleApplePay = async () => {
    setProcessing(true);
    setSelectedMethod('apple-pay');
    
    try {
      // Mock Apple Pay flow - implement actual Apple Pay later
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const mockPaymentData: PaymentData = {
        method: 'apple-pay',
        transactionId: `apple-${Date.now()}`,
        amount: amount,
        status: 'completed'
      };

      onPaymentSuccess(mockPaymentData);
      
      toast({
        title: "Payment Successful",
        description: "Apple Pay payment completed successfully.",
      });
      
    } catch (error) {
      onPaymentError('Apple Pay failed. Please try again.');
    } finally {
      setProcessing(false);
      setSelectedMethod('');
    }
  };

  const handleGooglePay = async () => {
    setProcessing(true);
    setSelectedMethod('google-pay');
    
    try {
      // Mock Google Pay flow - implement actual Google Pay later
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const mockPaymentData: PaymentData = {
        method: 'google-pay',
        transactionId: `google-${Date.now()}`,
        amount: amount,
        status: 'completed'
      };

      onPaymentSuccess(mockPaymentData);
      
      toast({
        title: "Payment Successful", 
        description: "Google Pay payment completed successfully.",
      });
      
    } catch (error) {
      onPaymentError('Google Pay failed. Please try again.');
    } finally {
      setProcessing(false);
      setSelectedMethod('');
    }
  };

  const handleCardPayment = async () => {
    setProcessing(true);
    setSelectedMethod('card');
    
    try {
      // Mock card payment flow - implement actual card payment later
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const mockPaymentData: PaymentData = {
        method: 'card',
        transactionId: `card-${Date.now()}`,
        amount: amount,
        status: 'completed'
      };

      onPaymentSuccess(mockPaymentData);
      
      toast({
        title: "Payment Successful",
        description: "Card payment completed successfully.",
      });
      
    } catch (error) {
      onPaymentError('Card payment failed. Please try again.');
    } finally {
      setProcessing(false);
      setSelectedMethod('');
    }
  };

  const isProcessingMethod = (method: string) => processing && selectedMethod === method;

  return (
    <Card className="border-promptheos-gold/20">
      <CardContent className="p-6 space-y-4">
        <div className="text-center mb-4">
          <h3 className="text-lg font-semibold text-promptheos-charcoal mb-2">
            Complete Payment
          </h3>
          <div className="text-2xl font-bold text-promptheos-gold">
            ${amount.toFixed(2)}
          </div>
        </div>

        {/* Payment methods */}
        <div className="space-y-3">
          {activePaymentGateway === "paypal" && (
            <div className="paypal-button-container bg-gradient-to-r from-blue-50 to-yellow-50 p-4 rounded-lg border border-blue-200">
              <div className="text-center mb-3">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <div className="text-2xl font-bold text-blue-600">PayPal</div>
                  <div className="text-sm text-gray-600">• Most Popular</div>
                </div>
                <p className="text-xs text-gray-500">Pay securely with PayPal • No account required</p>
              </div>
              
              {isPending ? (
                <div className="flex items-center justify-center py-6">
                  <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-600"></div>
                  <span className="ml-2 text-sm text-gray-600">Loading PayPal...</span>
                </div>
              ) : isRejected ? (
                <div className="text-center py-6">
                  <p className="text-sm text-red-600 mb-3">PayPal failed to load</p>
                  <Button
                    onClick={() => window.location.reload()}
                    variant="outline"
                    size="sm"
                    className="bg-white"
                  >
                    Retry PayPal
                  </Button>
                </div>
              ) : (
                <div className="paypal-buttons-mobile">
                  <PayPalButtons
                    style={{
                      layout: 'vertical',
                      color: 'gold',
                      shape: 'rect',
                      label: 'pay',
                      height: 55,
                      tagline: false
                    }}
                    disabled={disabled || processing}
                    createOrder={async () => {
                      setProcessing(true);
                      setSelectedMethod('paypal');
                      try {
                        return await createPayPalOrder();
                      } catch (error) {
                        setProcessing(false);
                        setSelectedMethod('');
                        onPaymentError(`PayPal order creation failed: ${error.message}`);
                        throw error;
                      }
                    }}
                    onApprove={async (data) => {
                      try {
                        await capturePayPalPayment(data.orderID);
                      } catch (error) {
                        console.error('PayPal capture failed:', error);
                      } finally {
                        setProcessing(false);
                        setSelectedMethod('');
                      }
                    }}
                    onError={(error) => {
                      console.error('PayPal error:', error);
                      setProcessing(false);
                      setSelectedMethod('');
                      onPaymentError('PayPal payment failed. Please try again.');
                    }}
                    onCancel={() => {
                      setProcessing(false);
                      setSelectedMethod('');
                      toast({
                        title: "Payment Cancelled",
                        description: "PayPal payment was cancelled.",
                        variant: "destructive"
                      });
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {activePaymentGateway === "stripe" && (
            <div className="stripe-payment-container bg-gradient-to-r from-purple-50 to-indigo-50 p-4 rounded-lg border border-purple-200">
              <div className="text-center mb-3">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <div className="text-2xl font-bold text-purple-600">Stripe</div>
                  <div className="text-sm text-gray-600">• Card Payments</div>
                </div>
                <p className="text-xs text-gray-500">Pay securely with your credit or debit card</p>
              </div>
              {/* Stripe Elements would be rendered here */}
              <Button
                onClick={async () => {
                  setProcessing(true);
                  setSelectedMethod('stripe');
                  try {
                    const orderId = await createStripeOrder();
                    await captureStripePayment(orderId); // Assuming immediate capture for simplicity
                  } catch (error) {
                    console.error('Stripe payment failed:', error);
                    onPaymentError(`Stripe payment failed: ${error.message}`);
                  } finally {
                    setProcessing(false);
                    setSelectedMethod('');
                  }
                }}
                disabled={disabled || processing}
                size="lg"
                className="w-full bg-purple-600 hover:bg-purple-700 text-white"
              >
                {isProcessingMethod('stripe') ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                    Processing Stripe...
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <CreditCard className="w-5 h-5" />
                    <span className="font-medium">Pay with Card (Stripe)</span>
                  </div>
                )}
              </Button>
            </div>
          )}

          {/* Alternative payment methods */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-3 text-gray-500 font-medium">Alternative Payment Methods</span>
            </div>
          </div>

          {/* Apple Pay */}
          <Button
            onClick={handleApplePay}
            disabled={disabled || processing}
            size="lg"
            className="w-full bg-black hover:bg-gray-800 text-white py-4 relative transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            {isProcessingMethod('apple-pay') ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                Processing Apple Pay...
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-white rounded flex items-center justify-center">
                  <span className="text-black text-sm font-bold">🍎</span>
                </div>
                <span className="font-medium">Pay with Apple Pay</span>
                <span className="text-xs text-gray-300 ml-auto">Coming Soon</span>
              </div>
            )}
          </Button>

          {/* Google Pay */}
          <Button
            onClick={handleGooglePay}
            disabled={disabled || processing}
            size="lg"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            {isProcessingMethod('google-pay') ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                Processing Google Pay...
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-white rounded flex items-center justify-center">
                  <span className="text-blue-600 text-sm font-bold">G</span>
                </div>
                <span className="font-medium">Pay with Google Pay</span>
                <span className="text-xs text-blue-200 ml-auto">Coming Soon</span>
              </div>
            )}
          </Button>

          {/* Card Payment (Generic) */}
          <Button
            onClick={handleCardPayment}
            disabled={disabled || processing}
            variant="outline"
            size="lg"
            className="w-full border-promptheos-gold/30 text-promptheos-charcoal py-4 transition-all duration-200 shadow-lg hover:shadow-xl hover:border-promptheos-gold/50"
          >
            {isProcessingMethod('card') ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-promptheos-charcoal"></div>
                Processing Card Payment...
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <CreditCard className="w-5 h-5" />
                <span className="font-medium">Pay with Card</span>
                <span className="text-xs text-promptheos-muted-blue ml-auto">Coming Soon</span>
              </div>
            )}
          </Button>
        </div>

        {/* Security info */}
        <div className="flex items-center justify-center gap-2 mt-6 p-3 bg-green-50 rounded-lg">
          <Shield className="w-4 h-4 text-green-600" />
          <span className="text-sm text-green-700 font-medium">
            Secure payment • SSL encrypted
          </span>
        </div>

        {/* Benefits */}
        <div className="space-y-2 mt-4">
          <div className="flex items-center gap-2 text-sm text-promptheos-muted-blue">
            <Check className="w-4 h-4 text-green-600" />
            <span>Instant payment confirmation</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-promptheos-muted-blue">
            <Check className="w-4 h-4 text-green-600" />
            <span>Order starts production immediately</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-promptheos-muted-blue">
            <Check className="w-4 h-4 text-green-600" />
            <span>Email confirmation & tracking</span>
          </div>
        </div>

        {/* Payment processing indicator */}
        {processing && selectedMethod === 'paypal' && (
          <div className="mt-4 p-3 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-center gap-2">
              <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-600"></div>
              <p className="text-sm text-blue-700">Processing PayPal payment...</p>
            </div>
          </div>
        )}

        {/* PayPal info */}
        <div className="mt-4 p-3 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border border-green-200">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Shield className="w-4 h-4 text-green-600" />
            <span className="text-sm font-medium text-green-700">Secure Payment</span>
          </div>
          <p className="text-xs text-green-600 text-center">
            💳 Powered by PayPal • SSL encrypted • No PayPal account required
          </p>
        </div>
        
        {/* Mobile optimization notice */}
        <div className="mt-2 text-center">
          <p className="text-xs text-gray-400">
            ⚡ Optimized for mobile • Instant payment confirmation
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

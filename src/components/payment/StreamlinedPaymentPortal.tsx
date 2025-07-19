import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  CreditCard, 
  Shield, 
  CheckCircle, 
  AlertCircle, 
  Loader2,
  Lock,
  Smartphone,
  Wallet,
  DollarSign,
  Info
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { logger } from '@/utils/logger';

interface PaymentMethod {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
  processingTime: string;
  fees: string;
  popular?: boolean;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: 'card',
    name: 'Credit/Debit Card',
    icon: CreditCard,
    description: 'Visa, Mastercard, American Express',
    processingTime: 'Instant',
    fees: 'No additional fees',
    popular: true
  },
  {
    id: 'paypal',
    name: 'PayPal',
    icon: Wallet, // Using Wallet instead of non-existent PaypalIcon
    description: 'Pay with your PayPal account',
    processingTime: 'Instant',
    fees: 'No additional fees'
  },
  {
    id: 'apple-pay',
    name: 'Apple Pay',
    icon: Smartphone,
    description: 'Quick and secure payment',
    processingTime: 'Instant',
    fees: 'No additional fees'
  },
  {
    id: 'google-pay',
    name: 'Google Pay',
    icon: Smartphone,
    description: 'Pay with Google',
    processingTime: 'Instant',
    fees: 'No additional fees'
  }
];

interface StreamlinedPaymentPortalProps {
  orderTotal: number;
  orderItems: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
    image?: string;
  }>;
  onPaymentSuccess: (paymentData: any) => void;
  onPaymentError: (error: string) => void;
  className?: string;
}

export const StreamlinedPaymentPortal: React.FC<StreamlinedPaymentPortalProps> = ({
  orderTotal,
  orderItems,
  onPaymentSuccess,
  onPaymentError,
  className = ''
}) => {
  const [selectedMethod, setSelectedMethod] = useState<string>('card');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'method' | 'details' | 'processing' | 'success'>('method');
  const [cardDetails, setCardDetails] = useState({
    number: '',
    expiry: '',
    cvv: '',
    name: '',
    zip: ''
  });
  const { toast } = useToast();

  // Calculate totals
  const subtotal = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const tax = subtotal * 0.08; // 8% tax
  const shipping = orderTotal > 50 ? 0 : 9.99;
  const total = subtotal + tax + shipping;

  const handlePaymentMethodSelect = (methodId: string) => {
    setSelectedMethod(methodId);
    if (methodId !== 'card') {
      // For non-card methods, go directly to processing
      handlePayment();
    } else {
      setPaymentStep('details');
    }
  };

  const handlePayment = async () => {
    setIsProcessing(true);
    setPaymentStep('processing');
    
    try {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const paymentData = {
        paymentId: `pay_${Date.now()}`,
        method: selectedMethod,
        amount: total,
        currency: 'USD',
        status: 'completed',
        timestamp: new Date().toISOString()
      };
      
      setPaymentStep('success');
      toast({
        title: "Payment Successful! 🎉",
        description: "Your order has been confirmed and is being processed.",
      });
      
      onPaymentSuccess(paymentData);
      logger.info('Payment successful', paymentData);
      
    } catch (error) {
      console.error('Payment failed:', error);
      onPaymentError('Payment processing failed. Please try again.');
      toast({
        title: "Payment Failed",
        description: "There was an issue processing your payment. Please try again.",
        variant: "destructive"
      });
      setPaymentStep('method');
    } finally {
      setIsProcessing(false);
    }
  };

  
  return (
    <div className={`max-w-4xl mx-auto ${className}`}>
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Order Summary */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Order Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Items */}
            <div className="space-y-3">
              {orderItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {item.image && (
                      <img src={item.image} alt={item.name} className="w-12 h-12 rounded object-cover" />
                    )}
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                    </div>
                  </div>
                  <p className="font-medium">${(item.price * item.quantity).toFixed(2)}</p>
                </div>
              ))}
            </div>
            
            <Separator />
            
            {/* Totals */}
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax</span>
                <span>${tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>{shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-semibold text-lg">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>
            
            {/* Security badges */}
            <div className="flex items-center justify-center gap-4 pt-4 text-sm text-gray-500">
              <div className="flex items-center gap-1">
                <Lock className="w-4 h-4" />
                <span>SSL Secure</span>
              </div>
              <div className="flex items-center gap-1">
                <Shield className="w-4 h-4" />
                <span>256-bit Encryption</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Methods */}
        <Card>
          <CardHeader>
            <CardTitle>Payment Method</CardTitle>
          </CardHeader>
          <CardContent>
            {paymentStep === 'method' && (
              <div className="space-y-3">
                {PAYMENT_METHODS.map((method) => {
                  const IconComponent = method.icon;
                  return (
                    <div
                      key={method.id}
                      className={`relative p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        selectedMethod === method.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => handlePaymentMethodSelect(method.id)}
                    >
                      {method.popular && (
                        <Badge className="absolute -top-2 -right-2 bg-orange-500">
                          Popular
                        </Badge>
                      )}
                      
                      <div className="flex items-center gap-3">
                        <IconComponent className="w-6 h-6" />
                        <div className="flex-1">
                          <h3 className="font-medium">{method.name}</h3>
                          <p className="text-sm text-gray-500">{method.description}</p>
                        </div>
                        <div className="text-right text-sm">
                          <p className="font-medium">{method.processingTime}</p>
                          <p className="text-gray-500">{method.fees}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {paymentStep === 'details' && selectedMethod === 'card' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <Label htmlFor="card-number">Card Number</Label>
                    <Input
                      id="card-number"
                      placeholder="1234 5678 9012 3456"
                      value={cardDetails.number}
                      onChange={(e) => setCardDetails({...cardDetails, number: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="expiry">Expiry Date</Label>
                    <Input
                      id="expiry"
                      placeholder="MM/YY"
                      value={cardDetails.expiry}
                      onChange={(e) => setCardDetails({...cardDetails, expiry: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="cvv">CVV</Label>
                    <Input
                      id="cvv"
                      placeholder="123"
                      value={cardDetails.cvv}
                      onChange={(e) => setCardDetails({...cardDetails, cvv: e.target.value})}
                    />
                  </div>
                  <div className="col-span-2">
                    <Label htmlFor="name">Cardholder Name</Label>
                    <Input
                      id="name"
                      placeholder="John Doe"
                      value={cardDetails.name}
                      onChange={(e) => setCardDetails({...cardDetails, name: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="zip">ZIP Code</Label>
                    <Input
                      id="zip"
                      placeholder="12345"
                      value={cardDetails.zip}
                      onChange={(e) => setCardDetails({...cardDetails, zip: e.target.value})}
                    />
                  </div>
                </div>
                
                <Button 
                  onClick={handlePayment}
                  className="w-full"
                  disabled={isProcessing}
                >
                  <Lock className="w-4 h-4 mr-2" />
                  Pay ${total.toFixed(2)}
                </Button>
              </div>
            )}

            {paymentStep === 'processing' && (
              <div className="text-center py-8">
                <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Processing Payment...</h3>
                <p className="text-gray-500">Please don't close this window</p>
              </div>
            )}

            {paymentStep === 'success' && (
              <div className="text-center py-8">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-green-700 mb-2">Payment Successful!</h3>
                <p className="text-gray-600">Your order has been confirmed</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};


import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, CreditCard, Truck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { paymentService, PaymentRequest } from '@/lib/paymentService';
import { logger } from '@/utils/logger';

interface StreamlinedPaymentPortalProps {
  designId: string;
  productId: string;
  amount: number;
  currency?: string;
  onPaymentSuccess?: (paymentId: string) => void;
  onPaymentError?: (error: string) => void;
}

export const StreamlinedPaymentPortal: React.FC<StreamlinedPaymentPortalProps> = ({
  designId,
  productId,
  amount,
  currency = 'USD',
  onPaymentSuccess,
  onPaymentError
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [shippingInfo, setShippingInfo] = useState({
    name: '',
    address1: '',
    address2: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'US'
  });
  const { toast } = useToast();

  const handlePayment = async () => {
    setIsProcessing(true);
    
    try {
      // Validate required fields
      if (!shippingInfo.name || !shippingInfo.address1 || !shippingInfo.city || !shippingInfo.state || !shippingInfo.zipCode) {
        throw new Error('Please fill in all required shipping information');
      }

      const paymentRequest: PaymentRequest = {
        amount,
        currency,
        designId,
        productId,
        shippingAddress: shippingInfo
      };

      logger.info('Processing payment:', paymentRequest);

      const result = await paymentService.processPayment(paymentRequest);

      if (result.success) {
        toast({
          title: "Payment Successful!",
          description: "Your order has been placed successfully.",
        });

        if (onPaymentSuccess && result.paymentId) {
          onPaymentSuccess(result.paymentId);
        }
      } else {
        throw new Error(result.error || 'Payment processing failed');
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Payment failed';
      
      toast({
        title: "Payment Failed",
        description: errorMessage,
        variant: "destructive",
      });

      if (onPaymentError) {
        onPaymentError(errorMessage);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const updateShippingInfo = (field: string, value: string) => {
    setShippingInfo(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <div className="space-y-6">
      {/* Order Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <CreditCard className="w-5 h-5 mr-2" />
            Order Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center">
            <span>Design Print</span>
            <span className="font-semibold">${amount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-center mt-2 pt-2 border-t">
            <span className="font-semibold">Total</span>
            <span className="font-bold text-lg">${amount.toFixed(2)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Shipping Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Truck className="w-5 h-5 mr-2" />
            Shipping Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="name">Full Name *</Label>
            <Input
              id="name"
              value={shippingInfo.name}
              onChange={(e) => updateShippingInfo('name', e.target.value)}
              placeholder="John Doe"
              required
            />
          </div>

          <div>
            <Label htmlFor="address1">Address Line 1 *</Label>
            <Input
              id="address1"
              value={shippingInfo.address1}
              onChange={(e) => updateShippingInfo('address1', e.target.value)}
              placeholder="123 Main Street"
              required
            />
          </div>

          <div>
            <Label htmlFor="address2">Address Line 2</Label>
            <Input
              id="address2"
              value={shippingInfo.address2}
              onChange={(e) => updateShippingInfo('address2', e.target.value)}
              placeholder="Apt, Suite, Unit (optional)"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="city">City *</Label>
              <Input
                id="city"
                value={shippingInfo.city}
                onChange={(e) => updateShippingInfo('city', e.target.value)}
                placeholder="New York"
                required
              />
            </div>

            <div>
              <Label htmlFor="state">State *</Label>
              <Input
                id="state"
                value={shippingInfo.state}
                onChange={(e) => updateShippingInfo('state', e.target.value)}
                placeholder="NY"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="zipCode">ZIP Code *</Label>
            <Input
              id="zipCode"
              value={shippingInfo.zipCode}
              onChange={(e) => updateShippingInfo('zipCode', e.target.value)}
              placeholder="10001"
              required
            />
          </div>
        </CardContent>
      </Card>

      {/* Payment Button */}
      <Button 
        onClick={handlePayment}
        disabled={isProcessing}
        className="w-full py-3 text-lg"
        size="lg"
      >
        {isProcessing ? (
          <>
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            Processing Payment...
          </>
        ) : (
          <>
            <CreditCard className="w-5 h-5 mr-2" />
            Complete Order - ${amount.toFixed(2)}
          </>
        )}
      </Button>
    </div>
  );
};

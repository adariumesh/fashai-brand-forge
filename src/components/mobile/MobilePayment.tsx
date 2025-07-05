
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { CreditCard, Smartphone, Shield, Check } from 'lucide-react';

interface PaymentData {
  method: 'apple-pay' | 'google-pay' | 'card';
  transactionId: string;
  amount: number;
  status: 'completed' | 'failed' | 'pending';
}

interface MobilePaymentProps {
  amount: number;
  onPaymentSuccess: (paymentData: PaymentData) => void;
  onPaymentError: (error: string) => void;
  disabled?: boolean;
}

export const MobilePayment = ({ 
  amount, 
  onPaymentSuccess, 
  onPaymentError, 
  disabled = false 
}: MobilePaymentProps) => {
  const [processing, setProcessing] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const { toast } = useToast();

  const handleApplePay = async () => {
    setProcessing(true);
    setSelectedMethod('apple-pay');
    
    try {
      // Mock Apple Pay flow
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
      // Mock Google Pay flow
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
      // Mock card payment flow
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

        {/* Mobile payment methods */}
        <div className="space-y-3">
          
          {/* Apple Pay */}
          <Button
            onClick={handleApplePay}
            disabled={disabled || processing}
            size="lg"
            className="w-full bg-black hover:bg-gray-800 text-white py-4 relative"
          >
            {isProcessingMethod('apple-pay') ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                Processing Apple Pay...
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-white rounded flex items-center justify-center">
                  <span className="text-black text-sm font-bold"></span>
                </div>
                <span className="font-medium">Pay with Apple Pay</span>
              </div>
            )}
          </Button>

          {/* Google Pay */}
          <Button
            onClick={handleGooglePay}
            disabled={disabled || processing}
            size="lg"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4"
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
              </div>
            )}
          </Button>

          {/* Card Payment */}
          <Button
            onClick={handleCardPayment}
            disabled={disabled || processing}
            variant="outline"
            size="lg"
            className="w-full border-promptheos-gold/30 text-promptheos-charcoal py-4"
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

        {/* Note about mock payments */}
        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <p className="text-xs text-blue-700 text-center">
            💡 Demo Mode: All payments are simulated for testing
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

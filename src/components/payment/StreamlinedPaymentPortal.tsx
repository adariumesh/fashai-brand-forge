import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { 
  CreditCard, 
  PaypalIcon as Paypal, 
  AppleIcon as Apple, 
  Smartphone, 
  Shield, 
  Truck, 
  Clock, 
  Check, 
  AlertCircle,
  Lock,
  Star,
  Gift,
  Percent,
  ArrowRight,
  ShoppingCart,
  Heart,
  Share2,
  Download,
  Zap,
  Crown,
  Calculator,
  Tag,
  MapPin,
  User,
  Mail,
  Phone
} from 'lucide-react';

interface ProductVariant {
  id: string;
  name: string;
  color: string;
  size: string;
  price: number;
  originalPrice?: number;
  inStock: boolean;
  estimatedShipping: string;
}

interface PaymentMethod {
  id: string;
  name: string;
  icon: React.ReactNode;
  description: string;
  processingFee: number;
  enabled: boolean;
  recommended?: boolean;
}

interface StreamlinedPaymentPortalProps {
  designId: string;
  designTitle: string;
  designImageUrl: string;
  mockupImageUrl: string;
  creatorName: string;
  creatorId: string;
  variants: ProductVariant[];
  onPaymentComplete?: (orderData: Record<string, unknown>) => void;
  onClose?: () => void;
  showCreatorRoyalty?: boolean;
  royaltyRate?: number;
}

export const StreamlinedPaymentPortal: React.FC<StreamlinedPaymentPortalProps> = ({
  designId,
  designTitle,
  designImageUrl,
  mockupImageUrl,
  creatorName,
  creatorId,
  variants,
  onPaymentComplete,
  onClose,
  showCreatorRoyalty = true,
  royaltyRate = 25
}) => {
  const { toast } = useToast();

  // State management
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant>(variants[0]);
  const [quantity, setQuantity] = useState(1);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('stripe');
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState<'review' | 'shipping' | 'payment' | 'complete'>('review');
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [savePaymentMethod, setSavePaymentMethod] = useState(false);
  const [shippingInfo, setShippingInfo] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'US'
  });

  // Payment methods configuration
  const paymentMethods: PaymentMethod[] = [
    {
      id: 'stripe',
      name: 'Credit/Debit Card',
      icon: <CreditCard className="w-5 h-5" />,
      description: 'Visa, Mastercard, American Express',
      processingFee: 2.9,
      enabled: true,
      recommended: true
    },
    {
      id: 'paypal',
      name: 'PayPal',
      icon: <Paypal className="w-5 h-5" />,
      description: 'Pay with your PayPal account',
      processingFee: 3.5,
      enabled: true
    },
    {
      id: 'apple_pay',
      name: 'Apple Pay',
      icon: <Apple className="w-5 h-5" />,
      description: 'Touch ID or Face ID',
      processingFee: 2.9,
      enabled: true
    },
    {
      id: 'google_pay',
      name: 'Google Pay',
      icon: <Smartphone className="w-5 h-5" />,
      description: 'Pay with Google',
      processingFee: 2.9,
      enabled: true
    }
  ];

  // Calculate pricing
  const subtotal = selectedVariant.price * quantity;
  const creatorRoyalty = showCreatorRoyalty ? (subtotal * royaltyRate) / 100 : 0;
  const platformFee = subtotal * 0.15; // 15% platform fee
  const shippingCost = quantity === 1 ? 4.99 : quantity <= 3 ? 7.99 : 12.99;
  const tax = (subtotal + shippingCost) * 0.08; // 8% tax
  const discount = (subtotal * promoDiscount) / 100;
  const processingFee = (subtotal * (paymentMethods.find(pm => pm.id === selectedPaymentMethod)?.processingFee || 2.9)) / 100;
  const total = subtotal + shippingCost + tax + processingFee - discount;

  const applyPromoCode = () => {
    const validCodes: Record<string, number> = {
      'FIRST10': 10,
      'CREATOR15': 15,
      'VIRAL20': 20,
      'WELCOME5': 5
    };

    if (validCodes[promoCode.toUpperCase()]) {
      setPromoDiscount(validCodes[promoCode.toUpperCase()]);
      toast({
        title: "Promo Code Applied!",
        description: `${validCodes[promoCode.toUpperCase()]}% discount applied to your order`,
        duration: 3000
      });
    } else {
      toast({
        title: "Invalid Promo Code",
        description: "Please check your code and try again",
        variant: "destructive",
        duration: 3000
      });
    }
  };

  const handlePayment = async () => {
    if (!agreedToTerms) {
      toast({
        title: "Terms Required",
        description: "Please agree to the terms and conditions",
        variant: "destructive",
        duration: 3000
      });
      return;
    }

    if (step === 'review') {
      setStep('shipping');
      return;
    }

    if (step === 'shipping') {
      // Validate shipping info
      const requiredFields = ['firstName', 'lastName', 'email', 'address', 'city', 'state', 'zipCode'];
      const missingFields = requiredFields.filter(field => !shippingInfo[field as keyof typeof shippingInfo]);
      
      if (missingFields.length > 0) {
        toast({
          title: "Missing Information",
          description: "Please fill in all required shipping fields",
          variant: "destructive",
          duration: 3000
        });
        return;
      }
      
      setStep('payment');
      return;
    }

    if (step === 'payment') {
      setIsProcessing(true);

      try {
        // Simulate payment processing
        await new Promise(resolve => setTimeout(resolve, 2000));

        const orderData = {
          orderId: `order-${Date.now()}`,
          designId,
          designTitle,
          creatorId,
          creatorName,
          variant: selectedVariant,
          quantity,
          pricing: {
            subtotal,
            shippingCost,
            tax,
            processingFee,
            discount,
            total,
            creatorRoyalty
          },
          shippingInfo,
          paymentMethod: selectedPaymentMethod,
          createdAt: new Date().toISOString(),
          status: 'confirmed',
          estimatedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
        };

        if (onPaymentComplete) {
          onPaymentComplete(orderData);
        }

        setStep('complete');
        
        toast({
          title: "Payment Successful!",
          description: "Your order has been confirmed and is being processed",
          duration: 5000
        });

      } catch (error) {
        toast({
          title: "Payment Failed",
          description: "There was an issue processing your payment. Please try again.",
          variant: "destructive",
          duration: 5000
        });
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const renderStepContent = () => {
    switch (step) {
      case 'review':
        return (
          <div className="space-y-6">
            {/* Product Review */}
            <div className="flex gap-4 p-4 bg-gray-50 rounded-lg">
              <img
                src={mockupImageUrl}
                alt={designTitle}
                className="w-24 h-24 object-cover rounded-lg"
              />
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{designTitle}</h3>
                <p className="text-gray-600">by {creatorName}</p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="outline">{selectedVariant.color}</Badge>
                  <Badge variant="outline">{selectedVariant.size}</Badge>
                  {selectedVariant.originalPrice && (
                    <Badge className="bg-red-100 text-red-800">
                      Sale: ${(selectedVariant.originalPrice - selectedVariant.price).toFixed(2)} off
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Variant Selection */}
            <div className="space-y-4">
              <h4 className="font-medium">Select Variant</h4>
              <div className="grid grid-cols-2 gap-3">
                {variants.map((variant) => (
                  <button
                    key={variant.id}
                    onClick={() => setSelectedVariant(variant)}
                    disabled={!variant.inStock}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      selectedVariant.id === variant.id
                        ? 'border-blue-500 bg-blue-50'
                        : variant.inStock
                        ? 'border-gray-200 hover:border-gray-300'
                        : 'border-gray-100 bg-gray-50 opacity-50'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-medium">{variant.color} - {variant.size}</div>
                        <div className="text-sm text-gray-600">{variant.estimatedShipping}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold">${variant.price}</div>
                        {variant.originalPrice && (
                          <div className="text-sm text-gray-500 line-through">
                            ${variant.originalPrice}
                          </div>
                        )}
                      </div>
                    </div>
                    {!variant.inStock && (
                      <div className="text-red-500 text-sm mt-1">Out of Stock</div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity Selection */}
            <div className="space-y-2">
              <label className="font-medium">Quantity</label>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  -
                </Button>
                <span className="w-12 text-center font-medium">{quantity}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setQuantity(quantity + 1)}
                >
                  +
                </Button>
                <div className="ml-auto text-sm text-gray-600">
                  {quantity > 3 && "🎉 Free shipping on 4+ items!"}
                </div>
              </div>
            </div>

            {/* Promo Code */}
            <div className="space-y-3">
              <label className="font-medium">Promo Code</label>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter promo code"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  className="uppercase"
                />
                <Button variant="outline" onClick={applyPromoCode}>
                  Apply
                </Button>
              </div>
              {promoDiscount > 0 && (
                <div className="text-green-600 text-sm flex items-center gap-1">
                  <Check className="w-4 h-4" />
                  {promoDiscount}% discount applied
                </div>
              )}
            </div>
          </div>
        );

      case 'shipping':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Shipping Information</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">First Name *</label>
                <Input
                  value={shippingInfo.firstName}
                  onChange={(e) => setShippingInfo(prev => ({ ...prev, firstName: e.target.value }))}
                  placeholder="John"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Last Name *</label>
                <Input
                  value={shippingInfo.lastName}
                  onChange={(e) => setShippingInfo(prev => ({ ...prev, lastName: e.target.value }))}
                  placeholder="Doe"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Email Address *</label>
              <Input
                type="email"
                value={shippingInfo.email}
                onChange={(e) => setShippingInfo(prev => ({ ...prev, email: e.target.value }))}
                placeholder="john@example.com"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Phone Number</label>
              <Input
                type="tel"
                value={shippingInfo.phone}
                onChange={(e) => setShippingInfo(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="(555) 123-4567"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Address *</label>
              <Input
                value={shippingInfo.address}
                onChange={(e) => setShippingInfo(prev => ({ ...prev, address: e.target.value }))}
                placeholder="123 Main Street"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">City *</label>
                <Input
                  value={shippingInfo.city}
                  onChange={(e) => setShippingInfo(prev => ({ ...prev, city: e.target.value }))}
                  placeholder="New York"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">State *</label>
                <Select
                  value={shippingInfo.state}
                  onValueChange={(value) => setShippingInfo(prev => ({ ...prev, state: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select state" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NY">New York</SelectItem>
                    <SelectItem value="CA">California</SelectItem>
                    <SelectItem value="TX">Texas</SelectItem>
                    <SelectItem value="FL">Florida</SelectItem>
                    {/* Add more states as needed */}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">ZIP Code *</label>
                <Input
                  value={shippingInfo.zipCode}
                  onChange={(e) => setShippingInfo(prev => ({ ...prev, zipCode: e.target.value }))}
                  placeholder="10001"
                />
              </div>
            </div>
          </div>
        );

      case 'payment':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Payment Method</h3>
            
            <div className="grid gap-3">
              {paymentMethods.map((method) => (
                <button
                  key={method.id}
                  onClick={() => setSelectedPaymentMethod(method.id)}
                  disabled={!method.enabled}
                  className={`p-4 rounded-lg border text-left transition-all ${
                    selectedPaymentMethod === method.id
                      ? 'border-blue-500 bg-blue-50'
                      : method.enabled
                      ? 'border-gray-200 hover:border-gray-300'
                      : 'border-gray-100 bg-gray-50 opacity-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-white border flex items-center justify-center">
                        {method.icon}
                      </div>
                      <div>
                        <div className="font-medium flex items-center gap-2">
                          {method.name}
                          {method.recommended && (
                            <Badge className="bg-green-100 text-green-800 text-xs">
                              Recommended
                            </Badge>
                          )}
                        </div>
                        <div className="text-sm text-gray-600">{method.description}</div>
                      </div>
                    </div>
                    <div className="text-sm text-gray-500">
                      {method.processingFee}% fee
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="save-payment"
                checked={savePaymentMethod}
                onCheckedChange={(checked) => setSavePaymentMethod(checked as boolean)}
              />
              <label htmlFor="save-payment" className="text-sm">
                Save payment method for future purchases
              </label>
            </div>
          </div>
        );

      case 'complete':
        return (
          <div className="text-center space-y-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            
            <div>
              <h3 className="text-xl font-bold text-green-900 mb-2">Order Confirmed!</h3>
              <p className="text-gray-600">
                Thank you for your purchase. You'll receive a confirmation email shortly.
              </p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium mb-2">What's Next?</h4>
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Production starts within 24 hours
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4" />
                  Estimated delivery: {selectedVariant.estimatedShipping}
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Tracking info will be emailed to you
                </div>
              </div>
            </div>

            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={() => window.open('/orders', '_blank')}>
                <ShoppingCart className="w-4 h-4 mr-2" />
                View Orders
              </Button>
              <Button onClick={() => window.open(`/creator/${creatorId}`, '_blank')}>
                <User className="w-4 h-4 mr-2" />
                Follow Creator
              </Button>
            </div>
          </div>
        );
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5" />
            {step === 'complete' ? 'Order Complete' : 'Checkout'}
          </DialogTitle>
          <DialogDescription>
            {step === 'review' && 'Review your order details'}
            {step === 'shipping' && 'Enter your shipping information'}
            {step === 'payment' && 'Choose your payment method'}
            {step === 'complete' && 'Your order has been successfully placed'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Main Content */}
          <div className="flex-1">
            {renderStepContent()}

            {/* Terms Checkbox (for review and shipping steps) */}
            {['review', 'shipping'].includes(step) && (
              <div className="mt-6 pt-6 border-t">
                <div className="flex items-start space-x-2">
                  <Checkbox
                    id="terms"
                    checked={agreedToTerms}
                    onCheckedChange={(checked) => setAgreedToTerms(checked as boolean)}
                  />
                  <label htmlFor="terms" className="text-sm leading-5">
                    I agree to the{' '}
                    <a href="/terms" className="text-blue-600 hover:underline">
                      Terms of Service
                    </a>{' '}
                    and{' '}
                    <a href="/privacy" className="text-blue-600 hover:underline">
                      Privacy Policy
                    </a>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Order Summary Sidebar */}
          {step !== 'complete' && (
            <div className="w-full lg:w-80">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span>Subtotal ({quantity}x)</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>${shippingCost.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span>Tax</span>
                    <span>${tax.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between">
                    <span>Processing Fee</span>
                    <span>${processingFee.toFixed(2)}</span>
                  </div>
                  
                  {promoDiscount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount ({promoDiscount}%)</span>
                      <span>-${discount.toFixed(2)}</span>
                    </div>
                  )}

                  {showCreatorRoyalty && (
                    <div className="flex justify-between text-blue-600 text-sm">
                      <span className="flex items-center gap-1">
                        <Crown className="w-3 h-3" />
                        Creator Royalty ({royaltyRate}%)
                      </span>
                      <span>${creatorRoyalty.toFixed(2)}</span>
                    </div>
                  )}
                  
                  <Separator />
                  
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span>${total.toFixed(2)}</span>
                  </div>

                  <div className="space-y-2 text-xs text-gray-600">
                    <div className="flex items-center gap-1">
                      <Shield className="w-3 h-3" />
                      Secure SSL encryption
                    </div>
                    <div className="flex items-center gap-1">
                      <Truck className="w-3 h-3" />
                      Free returns within 30 days
                    </div>
                    <div className="flex items-center gap-1">
                      <Star className="w-3 h-3" />
                      High-quality print guarantee
                    </div>
                  </div>

                  <Button
                    onClick={handlePayment}
                    disabled={isProcessing || !selectedVariant.inStock}
                    className="w-full"
                    size="lg"
                  >
                    {isProcessing ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Processing...
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        {step === 'review' && 'Continue to Shipping'}
                        {step === 'shipping' && 'Continue to Payment'}
                        {step === 'payment' && `Complete Order - $${total.toFixed(2)}`}
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
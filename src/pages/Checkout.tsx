import { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth.tsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, CreditCard, Truck, Shield } from 'lucide-react';
import { apiClient, CachedProduct } from '@/lib/api';
import { MobilePayment, PaymentData } from '@/components/mobile/MobilePayment';
import { StickyPurchaseButton } from '@/components/mobile/StickyPurchaseButton';
import { AddressAutocomplete } from '@/components/checkout/AddressAutocomplete';
import { Header } from '@/components/layout/Header';
import { supabase } from '@/integrations/supabase/client';
import { PrintifyProduct } from '@/components/catalog/ProductCatalog';
import { logger } from '@/utils/logger';

interface CheckoutFormState {
  email: string;
  firstName: string;
  lastName: string;
  address: string;
  city: string;
  zipCode: string;
  country: string;
  state?: string;
}

interface CheckoutData {
  assetUrl?: string;
  prompt?: string;
  designId?: string;
  selectedProduct?: PrintifyProduct;
  selectedVariant?: PrintifyProduct['variants'][number];
  quantity?: number;
  unitPrice?: number;
}

const Checkout = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [productLoading, setProductLoading] = useState(true);
  const [showPayment, setShowPayment] = useState(false);
  const [formData, setFormData] = useState<CheckoutFormState>({
    email: '',
    firstName: '',
    lastName: '',
    address: '',
    city: '',
    zipCode: '',
    country: 'US',
    state: ''
  });

  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const checkoutInfo: CheckoutData = useMemo(() => location.state || {}, [location.state]);

  const unitPrice = checkoutInfo.unitPrice || checkoutInfo.selectedVariant?.price || checkoutInfo.selectedProduct?.base_price || 19.99;
  const quantity = checkoutInfo.quantity || 1;
  const subtotal = unitPrice * quantity;
  const shipping = 4.99;
  const total = subtotal + shipping;

  useEffect(() => {
    if (!checkoutInfo.assetUrl && !checkoutInfo.prompt) {
      toast({ title: "Your cart is empty", description: "Redirecting you to create a design.", variant: "destructive" });
      navigate('/');
    }
  }, [checkoutInfo, navigate, toast]);

  useEffect(() => {
    if (user) {
      setFormData(prev => ({ ...prev, email: user.email || '' }));
      // In a real app, we'd fetch the user's saved address from their profile
    }
  }, [user]);

  const handleInputChange = (field: keyof CheckoutFormState, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAddressSelect = (address: { address1: string; city: string; state: string; zipCode: string; country: string; }) => {
    setFormData(prev => ({ ...prev, address: address.address1, city: address.city, state: address.state, zipCode: address.zipCode, country: address.country }));
  };

  const validateForm = (): boolean => {
    const requiredFields: (keyof CheckoutFormState)[] = ['email', 'firstName', 'lastName', 'address', 'city', 'zipCode', 'country'];
    const missing = requiredFields.filter(field => !formData[field]);
    
    if (missing.length > 0) {
      toast({ title: "Please fill in all required fields", description: `Missing: ${missing.join(', ')}`, variant: "destructive" });
      return false;
    }

    const emailRegex = /^[^@]+@[^@]+\.[^@]+$/;
    if (!emailRegex.test(formData.email)) {
      toast({ title: "Invalid email address", description: "Please enter a valid email address", variant: "destructive" });
      return false;
    }

    return true;
  };

  const handleProceedToPayment = () => {
    if (validateForm()) {
      logger.conversion('checkout_proceed_to_payment', {
        userId: user?.id || 'guest',
        productId: checkoutInfo.selectedProduct?.id,
        total,
        quantity
      });
      setShowPayment(true);
    }
  };

  const handlePaymentSuccess = async (paymentData: PaymentData) => {
    setLoading(true);
    logger.conversion('payment_initiated', {
      userId: user?.id || 'guest',
      paymentMethod: paymentData.paypalOrderId ? 'paypal' : 'stripe',
      total,
      productId: checkoutInfo.selectedProduct?.id
    });
    
    try {
      const orderPayload = {
        designId: checkoutInfo.designId,
        productSelection: {
          productId: checkoutInfo.selectedProduct?.id,
          variants: [{
            size: checkoutInfo.selectedVariant?.options?.size || 'M',
            color: checkoutInfo.selectedVariant?.options?.color || 'White',
            quantity: quantity
          }]
        },
        customerInfo: { ...formData },
        shippingAddress: { ...formData },
        paymentInfo: {
          ...paymentData,
          totalAmount: total,
        }
      };

      // In a real scenario, this would call a robust order creation function.
      // For now, we navigate to confirmation with the complete order data.
      const orderId = paymentData.paypalOrderId || paymentData.stripePaymentIntentId || `ord_${Date.now()}`;
      
      logger.business('order_completed', {
        orderId,
        userId: user?.id || 'guest',
        total,
        productId: checkoutInfo.selectedProduct?.id,
        designId: checkoutInfo.designId,
        paymentMethod: paymentData.paypalOrderId ? 'paypal' : 'stripe'
      });
      
      navigate('/order-confirmation', { 
        state: { 
          orderData: {
            id: orderId,
            designData: { assetUrl: checkoutInfo.assetUrl, prompt: checkoutInfo.prompt },
            customerInfo: formData,
            orderStatus: 'processing',
            total: total,
            estimatedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
          },
          isGuest: !user
        } 
      });

    } catch (error) {
      logger.error('Order placement failed in checkout', {
        error,
        userId: user?.id || 'guest',
        paymentData,
        total,
        productId: checkoutInfo.selectedProduct?.id
      });
      toast({ title: "Order failed", description: "Please try again or contact support.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentError = (error: string) => {
    toast({ title: "Payment failed", description: error, variant: "destructive" });
  };

  return (
    <div className="min-h-screen marble-texture divine-pattern">
      <Header user={user} />
      <div className="container mx-auto px-4 py-6 max-w-2xl">
        <div className="text-center mb-6">
            <h1 className="text-3xl font-bold text-promptheos-charcoal">Checkout</h1>
        </div>

        {/* Order Summary Preview */}
        <Card className="mb-6 border-promptheos-gold/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                  <img 
                    src={checkoutInfo.assetUrl} 
                    alt="Your design"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-promptheos-charcoal truncate">
                    {checkoutInfo.selectedProduct?.title || 'Custom AI T-Shirt'}
                  </h3>
                  <p className="text-sm text-promptheos-muted-blue truncate">
                    {checkoutInfo.prompt || 'Your unique design'}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-xs">
                      {checkoutInfo.selectedVariant?.options?.size || 'M'} / {checkoutInfo.selectedVariant?.options?.color || 'White'}
                    </Badge>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold text-promptheos-charcoal">
                    ${unitPrice.toFixed(2)}
                  </div>
                  <div className="text-xs text-promptheos-muted-blue">
                    Qty: {quantity}
                  </div>
                </div>
              </div>
            </CardContent>
        </Card>

        {!showPayment ? (
          <>
            <Card className="mb-6 border-promptheos-gold/20">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-promptheos-charcoal">
                  <Truck className="w-5 h-5 text-promptheos-gold" />
                  Shipping Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input id="email" type="email" placeholder="your@email.com" value={formData.email} onChange={(e) => handleInputChange('email', e.target.value)} className="bg-white" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name *</Label>
                    <Input id="firstName" placeholder="John" value={formData.firstName} onChange={(e) => handleInputChange('firstName', e.target.value)} className="bg-white" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name *</Label>
                    <Input id="lastName" placeholder="Doe" value={formData.lastName} onChange={(e) => handleInputChange('lastName', e.target.value)} className="bg-white" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Street Address *</Label>
                  <AddressAutocomplete onAddressSelect={handleAddressSelect} initialValue={formData.address} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="city">City *</Label>
                    <Input id="city" placeholder="New York" value={formData.city} onChange={(e) => handleInputChange('city', e.target.value)} className="bg-white" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="state">State</Label>
                    <Input id="state" placeholder="NY" value={formData.state || ''} onChange={(e) => handleInputChange('state', e.target.value)} className="bg-white" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="zipCode">ZIP *</Label>
                    <Input id="zipCode" placeholder="10001" value={formData.zipCode} onChange={(e) => handleInputChange('zipCode', e.target.value)} className="bg-white" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex items-center gap-2 mb-6 p-3 bg-green-50 border border-green-200 rounded-lg">
              <Shield className="w-4 h-4 text-green-600 flex-shrink-0" />
              <p className="text-sm text-green-700">Secure checkout • No account required • Ships in 3-5 business days</p>
            </div>

            <Button onClick={handleProceedToPayment} disabled={loading} size="lg" className="w-full gold-gradient text-promptheos-charcoal font-semibold py-4 text-lg">
              {loading ? 'Processing...' : `Continue to Payment - $${total.toFixed(2)}`}
            </Button>
          </>
        ) : (
          <MobilePayment
            amount={total}
            onPaymentSuccess={handlePaymentSuccess}
            onPaymentError={handlePaymentError}
            disabled={loading}
            orderData={{
              designId: checkoutInfo.designId,
              productId: checkoutInfo.selectedProduct?.id,
              userId: user?.id || 'guest',
              customerInfo: formData
            }}
          />
        )}
      </div>
      {!showPayment && <StickyPurchaseButton price={total} onPurchase={handleProceedToPayment} disabled={loading} loading={loading} />}
    </div>
  );
};

export default Checkout;


import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, CreditCard, Truck, Shield } from 'lucide-react';
import { apiClient, CachedProduct } from '@/lib/api';
import { MobilePayment } from '@/components/mobile/MobilePayment';
import { StickyPurchaseButton } from '@/components/mobile/StickyPurchaseButton';
import { AddressAutocomplete } from '@/components/checkout/AddressAutocomplete';

interface GuestCheckoutData {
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
  // Design information
  assetUrl?: string;
  prompt?: string;
  designId?: string;
  designAnalysis?: any;
  enhancedPrompt?: string;
  // Product selection
  selectedProduct?: any;
  selectedVariant?: any;
  selectedPlacements?: string[];
  quantity?: number;
  // Mockup information
  mockups?: any[];
  // Pricing
  unitPrice?: number;
  totalAmount?: number;
}

const GuestCheckout = () => {
  const [loading, setLoading] = useState(false);
  const [productLoading, setProductLoading] = useState(true);
  const [defaultProduct, setDefaultProduct] = useState<CachedProduct | null>(null);
  const [defaultVariant, setDefaultVariant] = useState<any>(null);
  const [showPayment, setShowPayment] = useState(false);
  const [checkoutData, setCheckoutData] = useState<GuestCheckoutData>({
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

  // Get complete checkout data from previous step (Place page)
  const checkoutInfo: CheckoutData = location.state || {};

  // Create design data object for order
  const designData = {
    assetUrl: checkoutInfo.assetUrl,
    prompt: checkoutInfo.prompt,
    designId: checkoutInfo.designId,
    selectedProduct: checkoutInfo.selectedProduct,
    selectedVariant: checkoutInfo.selectedVariant,
    selectedPlacements: checkoutInfo.selectedPlacements || ['front'],
    quantity: checkoutInfo.quantity || 1
  };

  // Calculate pricing (will update when defaultVariant loads)
  const unitPrice = checkoutInfo.unitPrice || defaultVariant?.price || 19.99;
  const quantity = checkoutInfo.quantity || 1;
  const subtotal = unitPrice * quantity;
  const shipping = 4.99;
  const total = subtotal + shipping;

  useEffect(() => {
    // If no design data, redirect back to create
    if (!checkoutInfo.assetUrl && !checkoutInfo.prompt) {
      navigate('/');
    }
  }, [checkoutInfo, navigate]);

  // Use product data from Place page, or load defaults as fallback
  useEffect(() => {
    if (checkoutInfo.selectedProduct && checkoutInfo.selectedVariant) {
      // Use the product selected in Place page
      setDefaultProduct(checkoutInfo.selectedProduct);
      setDefaultVariant(checkoutInfo.selectedVariant);
      setProductLoading(false);
    } else {
      // Fallback: load smart defaults for backward compatibility
      const loadSmartDefaults = async () => {
        try {
          const defaults = await apiClient.getSmartDefaults();
          setDefaultProduct(defaults.product);
          setDefaultVariant(defaults.defaultVariant);
        } catch (error) {
          console.error('Failed to load smart defaults:', error);
        } finally {
          setProductLoading(false);
        }
      };
      loadSmartDefaults();
    }
  }, [checkoutInfo]);

  const handleInputChange = (field: keyof GuestCheckoutData, value: string) => {
    setCheckoutData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAddressSelect = (address: {
    address1: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  }) => {
    setCheckoutData(prev => ({
      ...prev,
      address: address.address1,
      city: address.city,
      state: address.state,
      zipCode: address.zipCode,
      country: address.country
    }));
  };

  const validateForm = (): boolean => {
    const required = ['email', 'firstName', 'lastName', 'address', 'city', 'zipCode'];
    const missing = required.filter(field => !checkoutData[field as keyof GuestCheckoutData]);
    
    if (missing.length > 0) {
      toast({
        title: "Please fill in all required fields",
        description: `Missing: ${missing.join(', ')}`,
        variant: "destructive",
      });
      return false;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(checkoutData.email)) {
      toast({
        title: "Invalid email address",
        description: "Please enter a valid email address",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const handlePlaceOrder = () => {
    if (!validateForm()) return;
    setShowPayment(true);
  };

  const handlePaymentSuccess = async (paymentData: any) => {
    setLoading(true);
    
    try {
      // Create order data with payment info
      const orderData = {
        id: `guest-order-${Date.now()}`,
        designData,
        customerInfo: checkoutData,
        paymentData,
        orderStatus: 'processing',
        total: total,
        estimatedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      };

      // TODO: Integrate with payment processor (Stripe, etc.)
      // TODO: Create actual order in database via Printify API
      // For now, simulate successful order placement
      
      // Navigate to order confirmation  
      navigate('/order-confirmation', { 
        state: { 
          orderData, 
          isGuest: true,
          message: "Order simulation completed. Payment integration pending."
        } 
      });

    } catch (error) {
      console.error('Order placement failed:', error);
      toast({
        title: "Order failed",
        description: "Please try again or contact support.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentError = (error: string) => {
    toast({
      title: "Payment failed",
      description: error,
      variant: "destructive",
    });
  };

  if (productLoading) {
    return (
      <div className="min-h-screen marble-texture divine-pattern flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-t-4 border-b-4 border-promptheos-gold mx-auto mb-4"></div>
          <p className="text-promptheos-charcoal text-lg">
            Loading checkout...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen marble-texture divine-pattern">
      {/* Mobile-optimized header */}
      <div className="sticky top-0 bg-white/95 backdrop-blur-sm border-b border-promptheos-gold/20 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={() => navigate(-1)}
              className="p-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-lg font-semibold text-promptheos-charcoal">
              Checkout
            </h1>
            <div className="w-9" /> {/* Spacer for center alignment */}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6 max-w-2xl">
        {/* Design Preview */}
        {checkoutInfo.assetUrl && (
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
                    {defaultProduct?.title || 'Custom AI T-Shirt Design'}
                  </h3>
                  <p className="text-sm text-promptheos-muted-blue truncate">
                    {checkoutInfo.prompt || 'Your unique design'}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-xs">
                      {defaultProduct?.brand || 'Premium'} • Size: {defaultVariant?.options?.size || 'M'}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {checkoutInfo.selectedPlacements?.[0] || 'Front'} Print
                    </Badge>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold text-promptheos-charcoal">
                    ${(checkoutInfo.unitPrice || defaultVariant?.price || defaultProduct?.base_price || 19.99).toFixed(2)}
                  </div>
                  {defaultProduct && (
                    <div className="text-xs text-promptheos-muted-blue">
                      {defaultProduct.model}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Shipping Information */}
        <Card className="mb-6 border-promptheos-gold/20">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-promptheos-charcoal">
              <Truck className="w-5 h-5 text-promptheos-gold" />
              Shipping Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Email Address *</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={checkoutData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className="bg-white"
              />
            </div>

            {/* Name */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  placeholder="John"
                  value={checkoutData.firstName}
                  onChange={(e) => handleInputChange('firstName', e.target.value)}
                  className="bg-white"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  placeholder="Doe"
                  value={checkoutData.lastName}
                  onChange={(e) => handleInputChange('lastName', e.target.value)}
                  className="bg-white"
                />
              </div>
            </div>

            {/* Address with Autocomplete */}
            <div className="space-y-2">
              <Label htmlFor="address">Street Address *</Label>
              <AddressAutocomplete
                onAddressSelect={handleAddressSelect}
                placeholder="Start typing your address..."
                initialValue={checkoutData.address}
              />
            </div>

            {/* City, State and Zip */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label htmlFor="city">City *</Label>
                <Input
                  id="city"
                  placeholder="New York"
                  value={checkoutData.city}
                  onChange={(e) => handleInputChange('city', e.target.value)}
                  className="bg-white"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  placeholder="NY"
                  value={checkoutData.state || ''}
                  onChange={(e) => handleInputChange('state', e.target.value)}
                  className="bg-white"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="zipCode">ZIP *</Label>
                <Input
                  id="zipCode"
                  placeholder="10001"
                  value={checkoutData.zipCode}
                  onChange={(e) => handleInputChange('zipCode', e.target.value)}
                  className="bg-white"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Order Summary */}
        <Card className="mb-6 border-promptheos-gold/20">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-promptheos-charcoal">
              <CreditCard className="w-5 h-5 text-promptheos-gold" />
              Order Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>{defaultProduct?.title || 'Custom T-Shirt'} × {checkoutInfo.quantity || 1}</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm text-promptheos-muted-blue">
                <span>Shipping</span>
                <span>$4.99</span>
              </div>
              <hr className="border-promptheos-gold/20" />
              <div className="flex justify-between font-semibold text-lg">
                <span>Total</span>
                <span className="text-promptheos-gold">${total.toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Security Notice */}
        <div className="flex items-center gap-2 mb-6 p-3 bg-green-50 border border-green-200 rounded-lg">
          <Shield className="w-4 h-4 text-green-600 flex-shrink-0" />
          <p className="text-sm text-green-700">
            Secure checkout • No account required • Ships in 3-5 business days
          </p>
        </div>

        {/* Place Order Button or Payment */}
        {!showPayment ? (
          <Button
            onClick={handlePlaceOrder}
            disabled={loading}
            size="lg"
            className="w-full gold-gradient text-promptheos-charcoal font-semibold py-4 text-lg"
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-promptheos-charcoal"></div>
                Processing...
              </div>
            ) : (
              `Continue to Payment - $${total.toFixed(2)}`
            )}
          </Button>
        ) : (
          <MobilePayment
            amount={total}
            onPaymentSuccess={handlePaymentSuccess}
            onPaymentError={handlePaymentError}
            disabled={loading}
            orderData={{
              designId: checkoutInfo.designId,
              productId: defaultProduct?.id,
              userId: 'guest',
              customerInfo: checkoutData
            }}
          />
        )}

        {/* Guest Benefits */}
        <div className="mt-4 text-center">
          <p className="text-sm text-promptheos-muted-blue">
            ✨ No account needed • 💯 Satisfaction guarantee • 📧 Order updates via email
          </p>
        </div>
      </div>
      
      {/* Sticky Purchase Button */}
      {!showPayment && (
        <StickyPurchaseButton
          price={total}
          onPurchase={handlePlaceOrder}
          disabled={loading}
          loading={loading}
          variant="purchase"
        />
      )}
    </div>
  );
};

export default GuestCheckout;

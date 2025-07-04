import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Package, Truck, Mail, Home } from 'lucide-react';

interface OrderData {
  id: string;
  designData: {
    assetUrl?: string;
    prompt?: string;
  };
  customerInfo: {
    email: string;
    firstName: string;
    lastName: string;
  };
  orderStatus: string;
  total: number;
  estimatedDelivery: string;
}

const OrderConfirmation = () => {
  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const state = location.state;
    if (state?.orderData) {
      setOrderData(state.orderData);
      setIsGuest(state.isGuest || false);
    } else {
      // No order data, redirect to home
      navigate('/');
    }
  }, [location.state, navigate]);

  if (!orderData) {
    return (
      <div className="min-h-screen marble-texture divine-pattern flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-4 border-b-4 border-promptheos-gold"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen marble-texture divine-pattern">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-promptheos-charcoal mb-2">
            Order Confirmed!
          </h1>
          <p className="text-promptheos-muted-blue">
            Thank you for your order. We'll start creating your custom t-shirt right away.
          </p>
        </div>

        {/* Order Details */}
        <Card className="mb-6 border-promptheos-gold/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-promptheos-charcoal">
              <Package className="w-5 h-5 text-promptheos-gold" />
              Order Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-promptheos-gold/10">
              <span className="text-sm text-promptheos-muted-blue">Order Number</span>
              <span className="font-mono text-sm">{orderData.id}</span>
            </div>
            
            <div className="flex justify-between items-center pb-2 border-b border-promptheos-gold/10">
              <span className="text-sm text-promptheos-muted-blue">Status</span>
              <Badge className="bg-blue-100 text-blue-800">
                {orderData.orderStatus}
              </Badge>
            </div>

            <div className="flex justify-between items-center pb-2 border-b border-promptheos-gold/10">
              <span className="text-sm text-promptheos-muted-blue">Total Paid</span>
              <span className="font-semibold text-promptheos-gold">
                ${orderData.total.toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-sm text-promptheos-muted-blue">Estimated Delivery</span>
              <span className="font-medium">{orderData.estimatedDelivery}</span>
            </div>
          </CardContent>
        </Card>

        {/* Design Preview */}
        {orderData.designData.assetUrl && (
          <Card className="mb-6 border-promptheos-gold/20">
            <CardHeader>
              <CardTitle className="text-promptheos-charcoal">Your Design</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                  <img 
                    src={orderData.designData.assetUrl} 
                    alt="Your custom design"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-promptheos-charcoal mb-1">
                    Custom AI T-Shirt Design
                  </h3>
                  <p className="text-sm text-promptheos-muted-blue mb-2">
                    "{orderData.designData.prompt}"
                  </p>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="text-xs">Unisex Tee</Badge>
                    <Badge variant="outline" className="text-xs">Size M</Badge>
                    <Badge variant="outline" className="text-xs">Front Print</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Next Steps */}
        <Card className="mb-6 border-promptheos-gold/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-promptheos-charcoal">
              <Truck className="w-5 h-5 text-promptheos-gold" />
              What Happens Next?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-promptheos-gold/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-semibold text-promptheos-gold">1</span>
                </div>
                <div>
                  <h4 className="font-medium text-promptheos-charcoal">Design Processing</h4>
                  <p className="text-sm text-promptheos-muted-blue">
                    We're preparing your design for printing (usually within 24 hours)
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-promptheos-gold/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-semibold text-promptheos-gold">2</span>
                </div>
                <div>
                  <h4 className="font-medium text-promptheos-charcoal">Production</h4>
                  <p className="text-sm text-promptheos-muted-blue">
                    Your t-shirt will be printed and quality checked (2-3 business days)
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-promptheos-gold/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-semibold text-promptheos-gold">3</span>
                </div>
                <div>
                  <h4 className="font-medium text-promptheos-charcoal">Shipping</h4>
                  <p className="text-sm text-promptheos-muted-blue">
                    Shipped via standard delivery with tracking information
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Email Notice */}
        <Card className="mb-8 bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-900 mb-1">Order Updates</h4>
                <p className="text-sm text-blue-700">
                  We'll send order updates to <strong>{orderData.customerInfo.email}</strong>
                  {isGuest && " (no account required)"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button
            onClick={() => navigate('/')}
            size="lg"
            className="w-full gold-gradient text-promptheos-charcoal font-semibold"
          >
            <Home className="w-5 h-5 mr-2" />
            Create Another Design
          </Button>

          {isGuest && (
            <Button
              variant="outline"
              size="lg"
              className="w-full border-promptheos-gold/30"
              onClick={() => {
                // Future: Navigate to account creation with order data
                navigate('/auth', { 
                  state: { 
                    message: 'Create an account to track your orders',
                    orderData 
                  } 
                });
              }}
            >
              Create Account to Track Orders
            </Button>
          )}
        </div>

        {/* Support */}
        <div className="text-center mt-8 p-4 bg-promptheos-cloud-grey/20 rounded-lg">
          <p className="text-sm text-promptheos-muted-blue mb-2">
            Questions about your order?
          </p>
          <Button variant="link" className="text-promptheos-gold p-0">
            Contact Support
          </Button>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmation;
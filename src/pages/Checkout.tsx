import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

const Checkout = () => {
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);
  const [customerInfo, setCustomerInfo] = useState({
    firstName: '', lastName: '', email: '', phone: ''
  });
  const [shippingAddress, setShippingAddress] = useState({
    address1: '', city: '', region: '', zip: '', country: 'US'
  });

  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchCart();
  }, []);

  const fetchCart = async () => {
    const { data } = await supabase.functions.invoke('storefront-api/cart');
    setCart(data?.cart_items || []);
  };

  const handlePayment = async () => {
    setLoading(true);
    try {
      const total = cart.reduce((sum, item) => sum + item.total_price, 0);
      
      // Create payment intent
      const { data: paymentData } = await supabase.functions.invoke('stripe-payment', {
        body: {
          type: 'create_payment_intent',
          data: { amount: total, metadata: { source: 'storefront_checkout' } }
        }
      });

      // Simulate payment completion (integrate Stripe Elements in production)
      const { data: orderData } = await supabase.functions.invoke('stripe-payment', {
        body: {
          type: 'process_cart_checkout',
          data: {
            payment_intent_id: paymentData.payment_intent_id,
            customer_info: customerInfo,
            shipping_address: shippingAddress
          }
        }
      });

      toast({ title: "Order Placed!", description: "Your order has been placed successfully." });
      navigate('/library');
    } catch (error) {
      toast({ title: "Payment Error", description: "Payment failed. Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const total = cart.reduce((sum, item) => sum + item.total_price, 0);

  return (
    <div className="min-h-screen marble-gradient divine-pattern">
      <Header user={null} />
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <h1 className="text-3xl font-bold mb-8">Checkout</h1>
        
        <div className="grid md:grid-cols-2 gap-8">
          <Card>
            <CardHeader><CardTitle>Shipping Information</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Input placeholder="First Name" value={customerInfo.firstName} 
                  onChange={(e) => setCustomerInfo({...customerInfo, firstName: e.target.value})} />
                <Input placeholder="Last Name" value={customerInfo.lastName}
                  onChange={(e) => setCustomerInfo({...customerInfo, lastName: e.target.value})} />
              </div>
              <Input placeholder="Email" value={customerInfo.email}
                onChange={(e) => setCustomerInfo({...customerInfo, email: e.target.value})} />
              <Input placeholder="Address" value={shippingAddress.address1}
                onChange={(e) => setShippingAddress({...shippingAddress, address1: e.target.value})} />
              <div className="grid grid-cols-3 gap-4">
                <Input placeholder="City" value={shippingAddress.city}
                  onChange={(e) => setShippingAddress({...shippingAddress, city: e.target.value})} />
                <Input placeholder="State" value={shippingAddress.region}
                  onChange={(e) => setShippingAddress({...shippingAddress, region: e.target.value})} />
                <Input placeholder="ZIP" value={shippingAddress.zip}
                  onChange={(e) => setShippingAddress({...shippingAddress, zip: e.target.value})} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Order Summary</CardTitle></CardHeader>
            <CardContent>
              {cart.map((item, i) => (
                <div key={i} className="flex justify-between py-2">
                  <span>{item.published_design?.title}</span>
                  <span>${item.total_price}</span>
                </div>
              ))}
              <div className="border-t pt-4 mt-4">
                <div className="flex justify-between font-bold">
                  <span>Total: ${total.toFixed(2)}</span>
                </div>
              </div>
              <Button onClick={handlePayment} disabled={loading} className="w-full mt-4">
                {loading ? 'Processing...' : 'Place Order'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
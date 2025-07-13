import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const GuestCheckout = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect to main checkout after 2 seconds
    const timer = setTimeout(() => {
      navigate('/checkout');
    }, 2000);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle>Guest Checkout</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              Guest checkout is not available yet. Redirecting to main checkout...
            </p>
            <p className="text-sm text-gray-500">
              You'll be redirected in 2 seconds, or you can create an account for a better experience.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default GuestCheckout;
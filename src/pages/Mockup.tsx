import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api';
import { ArrowLeft, ShoppingCart, Download, Share } from 'lucide-react';

const Mockup = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mockup, setMockup] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const { 
    designId, 
    assetUrl, 
    prompt, 
    selectedProduct, 
    selectedVariant, 
    placementConfig 
  } = location.state || {};

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
      if (!session?.user) {
        navigate('/auth');
      }
    });
  }, [navigate]);

  useEffect(() => {
    if (!designId || !assetUrl || !selectedProduct) {
      navigate('/catalog');
    } else {
      generateMockup();
    }
  }, [designId, assetUrl, selectedProduct, navigate]);

  const generateMockup = async () => {
    setGenerating(true);
    try {
      const result = await apiClient.generatePrintifyMockups({
        asset_url: assetUrl,
        product_id: selectedProduct.id,
        variant_id: selectedVariant.id,
        placements: [placementConfig.print_area],
        options: {
          design_size: 'medium',
          design_position: 'center'
        }
      });

      if (result.mockups && result.mockups.length > 0) {
        setMockup(result.mockups[0].mockup_url);
      } else {
        setMockup(assetUrl);
      }
    } catch (error) {
      console.error('Mockup generation failed:', error);
      setMockup(assetUrl);
      toast({
        title: "Using Design Preview",
        description: "Product mockup not available, showing design instead.",
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleOrder = () => {
    navigate('/place', {
      state: {
        designId,
        assetUrl,
        prompt,
        selectedProduct,
        selectedVariant,
        placementConfig,
        mockupUrl: mockup
      }
    });
  };

  if (loading || generating) {
    return (
      <div className="min-h-screen marble-gradient divine-pattern flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-t-4 border-b-4 border-yellow-500 mx-auto mb-4"></div>
          <p className="text-promptheos-charcoal text-lg">
            {generating ? 'Generating product mockup...' : 'Loading...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen marble-texture divine-pattern">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-4 mb-8">
            <Button
              variant="outline"
              onClick={() => navigate(-1)}
              className="border-promptheos-gold/30"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-4xl font-bold text-promptheos-charcoal">
                Product Preview
              </h1>
              <p className="text-xl text-promptheos-muted-blue">
                Your design on the selected product
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card className="marble-texture border-promptheos-gold/20">
              <CardHeader>
                <CardTitle className="text-promptheos-charcoal">Product Mockup</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="aspect-square bg-white rounded-lg overflow-hidden divine-shadow">
                  {mockup ? (
                    <img 
                      src={mockup} 
                      alt="Product mockup"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-promptheos-muted-blue">
                      Mockup not available
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card className="marble-texture border-promptheos-gold/20">
                <CardHeader>
                  <CardTitle className="text-promptheos-charcoal">Product Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-promptheos-charcoal">
                      {selectedProduct?.title}
                    </h3>
                    <p className="text-promptheos-muted-blue">
                      {selectedProduct?.description}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-medium text-promptheos-charcoal mb-2">Variant:</h4>
                    <Badge variant="outline" className="text-sm">
                      {selectedVariant?.title} - ${selectedVariant?.price}
                    </Badge>
                  </div>

                  <div>
                    <h4 className="font-medium text-promptheos-charcoal mb-2">Placement:</h4>
                    <Badge variant="outline" className="text-sm">
                      {placementConfig?.print_area} - {placementConfig?.scale}% scale
                    </Badge>
                  </div>

                  {prompt && (
                    <div>
                      <h4 className="font-medium text-promptheos-charcoal mb-2">Design:</h4>
                      <p className="text-sm text-promptheos-muted-blue italic">
                        "{prompt}"
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="marble-texture border-promptheos-gold/20">
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <Button
                      onClick={handleOrder}
                      size="lg"
                      className="w-full gold-gradient text-promptheos-charcoal font-semibold py-4"
                    >
                      <ShoppingCart className="w-5 h-5 mr-2" />
                      Place Order
                    </Button>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-promptheos-gold/30"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-promptheos-gold/30"
                      >
                        <Share className="w-4 h-4 mr-2" />
                        Share
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Mockup;
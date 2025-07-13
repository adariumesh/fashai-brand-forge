import React, { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

interface Product {
  id: number;
  title: string;
  description: string;
  base_price: number;
  image_url: string;
  print_areas: string[];
  variants: Array<{
    id: number;
    title: string;
    price: number;
    options: { color?: string; size?: string };
  }>;
}

const Storefront = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    loadProductCatalog();
  }, []);

  const loadProductCatalog = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: supabaseError } = await supabase.functions.invoke('get-product-catalog');

      if (supabaseError) {
        throw new Error(`Failed to load products: ${supabaseError.message}`);
      }

      // Handle new error structure from updated get-product-catalog
      if (!data || data.success === false) {
        const errorMsg = data?.error || 'Product catalog service error';
        throw new Error(errorMsg);
      }

      if (!data.products || data.products.length === 0) {
        setError('No products available. Please check Printify API configuration.');
        return;
      }

      // All products are now real - no fallback filtering needed
      setProducts(data.products);

    } catch (err) {
      console.error('Product catalog error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load product catalog');
      
      toast({
        title: "Error Loading Products",
        description: "Unable to load product catalog. Please try again later.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCustomizeProduct = (product: Product) => {
    // Navigate to design page with product pre-selected
    navigate('/design', { 
      state: { 
        selectedProduct: product,
        mode: 'customize-existing'
      }
    });
  };

  const handleCreateCustom = () => {
    navigate('/design');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading products...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Custom T-Shirt Storefront
          </h1>
          <p className="text-xl text-gray-600 mb-6">
            Browse our products or create your own custom design
          </p>
          <Button 
            onClick={handleCreateCustom}
            size="lg"
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            Create Custom Design
          </Button>
        </div>

        {/* Error State */}
        {error && (
          <Card className="mb-8 border-red-200 bg-red-50">
            <CardContent className="p-6">
              <div className="text-red-800">
                <h3 className="font-semibold mb-2">Unable to Load Products</h3>
                <p className="text-sm">{error}</p>
                <Button 
                  onClick={loadProductCatalog} 
                  variant="outline" 
                  className="mt-4"
                >
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Products Grid */}
        {products.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product) => (
              <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="aspect-square relative">
                  <img
                    src={product.image_url}
                    alt={product.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = 'https://via.placeholder.com/300x300?text=Product+Image';
                    }}
                  />
                  <div className="absolute top-2 right-2">
                    <Badge variant="secondary" className="bg-white/90 text-gray-800">
                      ${product.base_price}
                    </Badge>
                  </div>
                </div>
                
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-semibold line-clamp-2">
                    {product.title}
                  </CardTitle>
                </CardHeader>
                
                <CardContent className="pt-0">
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                    {product.description}
                  </p>
                  
                  <div className="flex flex-wrap gap-1 mb-4">
                    {product.print_areas.map((area) => (
                      <Badge key={area} variant="outline" className="text-xs">
                        {area}
                      </Badge>
                    ))}
                  </div>
                  
                  <div className="space-y-2">
                    <Button 
                      onClick={() => handleCustomizeProduct(product)}
                      className="w-full"
                      variant="default"
                    >
                      Customize This Product
                    </Button>
                    
                    <div className="text-xs text-gray-500 text-center">
                      {product.variants.length} size{product.variants.length !== 1 ? 's' : ''} available
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && products.length === 0 && (
          <Card className="text-center p-12">
            <CardContent>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                No Products Available
              </h3>
              <p className="text-gray-600 mb-6">
                Products are not configured yet. You can still create custom designs!
              </p>
              <Button onClick={handleCreateCustom} variant="default">
                Create Custom Design
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Storefront;
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ShoppingCart, Star, TrendingUp, Package, Palette } from 'lucide-react';

interface ProductVariant {
  id: string;
  title: string;
  size: string;
  color: string;
  price: number;
  baseCost: number;
  margin: number;
  isAvailable: boolean;
}

interface ProductTemplate {
  id: string;
  title: string;
  description: string;
  category: string;
  basePrice: number;
  markup: number;
  variants: ProductVariant[];
  placementOptions: string[];
  features: string[];
  specifications: {
    material: string;
    weight: string;
    fit: string;
    care: string[];
  };
}

interface PricingTier {
  id: string;
  name: string;
  description: string;
  minQuantity: number;
  maxQuantity?: number;
  discountPercent: number;
  features: string[];
}

const Catalog = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<ProductTemplate[]>([]);
  const [pricingTiers, setPricingTiers] = useState<PricingTier[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProduct, setSelectedProduct] = useState<ProductTemplate | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [pricing, setPricing] = useState<any>(null);

  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    fetchProductCatalog();
  }, []);

  useEffect(() => {
    if (selectedProduct && selectedVariant) {
      fetchPricing();
    }
  }, [selectedProduct, selectedVariant, quantity]);

  const fetchProductCatalog = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('product-catalog', {
        body: {}
      });

      if (error) throw error;

      setProducts(data.products);
      setPricingTiers(data.pricing_tiers);
      console.log('Product catalog loaded:', data.products.length, 'products');
    } catch (error) {
      console.error('Error fetching catalog:', error);
      toast({
        title: "Error",
        description: "Failed to load product catalog. Please try again.",
        variant: "destructive",
      });
    }
  };

  const fetchPricing = async () => {
    if (!selectedProduct || !selectedVariant) return;

    try {
      const { data, error } = await supabase.functions.invoke('product-catalog', {
        body: {},
        // Note: This would need to be implemented as a separate endpoint
      });

      if (error) throw error;
      setPricing(data);
    } catch (error) {
      console.error('Error fetching pricing:', error);
    }
  };

  const handleStartDesign = () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    navigate('/design');
  };

  const handleSelectProduct = (product: ProductTemplate) => {
    setSelectedProduct(product);
    setSelectedVariant(product.variants[0] || null);
  };

  const categories = ['all', ...new Set(products.map(p => p.category))];

  const filteredProducts = selectedCategory === 'all' 
    ? products 
    : products.filter(p => p.category === selectedCategory);

  if (loading) {
    return (
      <div className="min-h-screen marble-gradient divine-pattern flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-4 border-b-4 border-yellow-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen marble-gradient divine-pattern">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-7xl mx-auto">
          
          {/* Hero Section */}
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold text-slate-800 mb-6">
              Product Catalog
            </h1>
            <p className="text-xl text-slate-600 mb-8 max-w-3xl mx-auto">
              Premium quality apparel perfect for showcasing your AI-generated designs. 
              Choose from our curated collection of products designed for comfort, durability, and style.
            </p>
            
            <div className="flex justify-center gap-4 mb-8">
              <Button onClick={handleStartDesign} size="lg" className="bg-yellow-500 hover:bg-yellow-600">
                <Palette className="mr-2 h-5 w-5" />
                Start Designing
              </Button>
              <Button variant="outline" size="lg">
                <Package className="mr-2 h-5 w-5" />
                View Samples
              </Button>
            </div>
          </div>

          <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="mb-8">
            <TabsList className="grid w-full grid-cols-2 lg:grid-cols-5">
              {categories.map(category => (
                <TabsTrigger key={category} value={category} className="capitalize">
                  {category === 'all' ? 'All Products' : category}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value={selectedCategory} className="mt-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredProducts.map((product) => (
                  <Card key={product.id} className="bg-white/80 backdrop-blur-sm hover:bg-white/90 transition-all duration-300 marble-shadow">
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-xl text-slate-800">{product.title}</CardTitle>
                          <p className="text-slate-600 mt-2">{product.description}</p>
                        </div>
                        <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                          {product.variants.length} variants
                        </Badge>
                      </div>
                    </CardHeader>
                    
                    <CardContent>
                      <div className="space-y-4">
                        {/* Price Range */}
                        <div className="flex justify-between items-center">
                          <span className="text-2xl font-bold text-slate-800">
                            ${Math.min(...product.variants.map(v => v.price)).toFixed(2)}
                          </span>
                          <span className="text-sm text-slate-500">
                            Starting from
                          </span>
                        </div>

                        {/* Features */}
                        <div className="space-y-2">
                          <h4 className="font-semibold text-slate-700">Features:</h4>
                          <ul className="text-sm text-slate-600 space-y-1">
                            {product.features.slice(0, 3).map((feature, index) => (
                              <li key={index} className="flex items-center">
                                <Star className="h-3 w-3 text-yellow-500 mr-2" />
                                {feature}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Specifications */}
                        <div className="space-y-2">
                          <h4 className="font-semibold text-slate-700">Specifications:</h4>
                          <div className="text-sm text-slate-600">
                            <p><strong>Material:</strong> {product.specifications.material}</p>
                            <p><strong>Weight:</strong> {product.specifications.weight}</p>
                            <p><strong>Fit:</strong> {product.specifications.fit}</p>
                          </div>
                        </div>

                        {/* Available Sizes & Colors */}
                        <div className="space-y-2">
                          <h4 className="font-semibold text-slate-700">Available Options:</h4>
                          <div className="flex flex-wrap gap-1">
                            {[...new Set(product.variants.map(v => v.size))].map(size => (
                              <Badge key={size} variant="outline" className="text-xs">
                                {size}
                              </Badge>
                            ))}
                          </div>
                          <div className="flex flex-wrap gap-1 mt-2">
                            {[...new Set(product.variants.map(v => v.color))].slice(0, 4).map(color => (
                              <Badge key={color} variant="outline" className="text-xs">
                                {color}
                              </Badge>
                            ))}
                            {[...new Set(product.variants.map(v => v.color))].length > 4 && (
                              <Badge variant="outline" className="text-xs">
                                +{[...new Set(product.variants.map(v => v.color))].length - 4} more
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2 pt-4">
                          <Button 
                            onClick={() => handleSelectProduct(product)}
                            className="flex-1"
                            variant="outline"
                          >
                            View Details
                          </Button>
                          <Button 
                            onClick={handleStartDesign}
                            className="flex-1 bg-yellow-500 hover:bg-yellow-600"
                          >
                            <ShoppingCart className="mr-2 h-4 w-4" />
                            Create Design
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>

          {/* Pricing Tiers Section */}
          <div className="mt-16">
            <h2 className="text-3xl font-bold text-slate-800 text-center mb-8">
              Volume Pricing
            </h2>
            <p className="text-center text-slate-600 mb-8">
              Save more when you order in bulk. Perfect for teams, events, and businesses.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {pricingTiers.map((tier) => (
                <Card key={tier.id} className="bg-white/80 backdrop-blur-sm marble-shadow">
                  <CardHeader className="text-center">
                    <CardTitle className="text-lg">{tier.name}</CardTitle>
                    <p className="text-sm text-slate-600">{tier.description}</p>
                    <div className="text-2xl font-bold text-yellow-600">
                      {tier.discountPercent}% OFF
                    </div>
                    <p className="text-sm text-slate-500">
                      {tier.minQuantity}+ items
                    </p>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 text-sm">
                      {tier.features.map((feature, index) => (
                        <li key={index} className="flex items-center">
                          <TrendingUp className="h-4 w-4 text-green-500 mr-2" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Catalog;
import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api';
import { Search, Grid, List } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface PrintifyProduct {
  id: number;
  title: string;
  description: string;
  base_price: number;
  image_url: string;
  print_areas: string[];
  tags: string[];
  variants: Array<{
    id: number;
    title: string;
    price: number;
    options: {
      color?: string;
      size?: string;
      [key: string]: unknown;
    };
  }>;
}
}

const Catalog = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<PrintifyProduct[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<PrintifyProduct[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const { designId, assetUrl, prompt } = location.state || {};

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
    if (!designId || !assetUrl) {
      navigate('/design');
    } else {
      fetchProducts();
    }
  }, [designId, assetUrl, navigate]);

  useEffect(() => {
    filterProducts();
  }, [products, selectedCategory, searchQuery]);

  const fetchProducts = async () => {
    try {
      const result = await apiClient.fetchPrintifyProducts();
      setProducts(result.products || []);
    } catch (error) {
      const fallbackProducts: PrintifyProduct[] = [
        {
          id: 1,
          title: "Classic T-Shirt",
          description: "100% cotton, comfortable fit",
          base_price: 19.99,
          image_url: "https://via.placeholder.com/300x300?text=T-Shirt",
          print_areas: ["front", "back"],
          tags: ["t-shirt", "cotton"],
          variants: [
            { id: 1, title: "White - M", price: 19.99, options: { color: "White", size: "M" } }
          ]
        }
      ];
      setProducts(fallbackProducts);
    }
  };

  const filterProducts = () => {
    let filtered = products;

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(product => 
        product.tags.includes(selectedCategory) || 
        product.title.toLowerCase().includes(selectedCategory)
      );
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(product => 
        product.title.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query)
      );
    }

    setFilteredProducts(filtered);
  };

  const handleProductSelect = (product: PrintifyProduct) => {
    navigate('/placement', {
      state: {
        designId,
        assetUrl,
        prompt,
        selectedProduct: product
      }
    });
  };

  const categories = [
    { value: 'all', label: 'All Products' },
    { value: 't-shirt', label: 'T-Shirts' },
    { value: 'hoodie', label: 'Hoodies' },
    { value: 'tank', label: 'Tank Tops' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen marble-gradient divine-pattern flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-4 border-b-4 border-yellow-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen marble-texture divine-pattern">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-promptheos-charcoal mb-4">
              Select Your Product
            </h1>
            <p className="text-xl text-promptheos-muted-blue">
              Choose the perfect product for your streetwear design
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            <div className="lg:w-1/4">
              <Card className="marble-texture border-promptheos-gold/20">
                <CardHeader>
                  <CardTitle className="text-promptheos-charcoal text-lg">Filters</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(category => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search products..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="lg:w-3/4">
              <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                {filteredProducts.map((product) => (
                  <Card 
                    key={product.id}
                    className="marble-texture border-promptheos-gold/20 hover:border-promptheos-gold cursor-pointer transition-all hover:shadow-lg"
                    onClick={() => handleProductSelect(product)}
                  >
                    <CardContent className="p-4">
                      <img 
                        src={product.image_url} 
                        alt={product.title}
                        className="w-full h-48 object-cover rounded mb-4"
                      />
                      
                      <h3 className="font-semibold text-promptheos-charcoal mb-2">
                        {product.title}
                      </h3>
                      <p className="text-sm text-promptheos-muted-blue mb-3">
                        {product.description}
                      </p>
                      
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-lg font-bold text-promptheos-gold">
                          From ${product.base_price}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {product.variants.length} variants
                        </Badge>
                      </div>

                      <Button 
                        size="sm"
                        className="w-full gold-gradient text-promptheos-charcoal font-semibold"
                      >
                        Select Product
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Catalog;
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
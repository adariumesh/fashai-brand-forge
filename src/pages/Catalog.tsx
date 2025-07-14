
import { useState, useEffect, useCallback } from 'react';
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
import { Search } from 'lucide-react';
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
    // Always load products - catalog can work independently
    fetchProducts();
  }, []);

  // Enhanced filtering with fuzzy search and better tag matching
  const filterProducts = useCallback(() => {
    let filtered = products;

    // Category filtering with improved tag matching
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(product => {
        const categoryMatch = product.tags.some(tag => 
          tag.toLowerCase().includes(selectedCategory.toLowerCase())
        );
        const titleMatch = product.title.toLowerCase().includes(selectedCategory.toLowerCase());
        const descMatch = product.description.toLowerCase().includes(selectedCategory.toLowerCase());
        return categoryMatch || titleMatch || descMatch;
      });
    }

    // Enhanced search with fuzzy matching
    if (searchQuery) {
      const query = searchQuery.toLowerCase().trim();
      const searchTerms = query.split(' ').filter(term => term.length > 0);
      
      filtered = filtered.filter(product => {
        const searchableText = [
          product.title,
          product.description,
          ...product.tags,
          ...product.variants.map(v => `${v.options.color || ''} ${v.options.size || ''}`)
        ].join(' ').toLowerCase();
        
        // Check if all search terms are present (AND logic)
        return searchTerms.every(term => 
          searchableText.includes(term) || 
          // Fuzzy matching for typos (simple edit distance)
          searchableText.split(' ').some(word => 
            word.length > 3 && term.length > 3 && 
            calculateSimilarity(word, term) > 0.7
          )
        );
      });
    }

    setFilteredProducts(filtered);
  }, [products, selectedCategory, searchQuery]);
  
  // Simple similarity calculation for fuzzy search
  const calculateSimilarity = useCallback((str1: string, str2: string): number => {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const editDistance = getEditDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }, []);
  
  // Levenshtein distance calculation
  const getEditDistance = useCallback((str1: string, str2: string): number => {
    const matrix = [];
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    
    return matrix[str2.length][str1.length];
  }, []);

  useEffect(() => {
    filterProducts();
  }, [filterProducts]);

  const fetchProducts = async () => {
    try {
      const result = await apiClient.fetchPrintifyProducts();
      setProducts(result.products || []);
    } catch (error) {
      console.warn('Failed to fetch products from API, using enhanced fallback catalog');
      
      // Enhanced fallback products with variety and realistic data
      const fallbackProducts: PrintifyProduct[] = [
        {
          id: 1,
          title: "Classic Unisex T-Shirt",
          description: "100% cotton, comfortable fit, perfect for custom designs",
          base_price: 19.99,
          image_url: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop&q=80",
          print_areas: ["front", "back"],
          tags: ["t-shirt", "cotton", "unisex", "basic"],
          variants: [
            { id: 1, title: "White - S", price: 19.99, options: { color: "White", size: "S" } },
            { id: 2, title: "White - M", price: 19.99, options: { color: "White", size: "M" } },
            { id: 3, title: "White - L", price: 19.99, options: { color: "White", size: "L" } },
            { id: 4, title: "Black - S", price: 19.99, options: { color: "Black", size: "S" } },
            { id: 5, title: "Black - M", price: 19.99, options: { color: "Black", size: "M" } },
            { id: 6, title: "Black - L", price: 19.99, options: { color: "Black", size: "L" } }
          ]
        },
        {
          id: 2,
          title: "Premium Hoodie",
          description: "50/50 cotton-polyester blend, perfect for cozy custom designs",
          base_price: 39.99,
          image_url: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=400&h=400&fit=crop&q=80",
          print_areas: ["front", "back"],
          tags: ["hoodie", "cotton", "polyester", "comfort"],
          variants: [
            { id: 7, title: "Black - M", price: 39.99, options: { color: "Black", size: "M" } },
            { id: 8, title: "Navy - L", price: 39.99, options: { color: "Navy", size: "L" } },
            { id: 9, title: "Gray - XL", price: 39.99, options: { color: "Gray", size: "XL" } }
          ]
        },
        {
          id: 3,
          title: "Tank Top",
          description: "Lightweight and breathable, ideal for summer designs",
          base_price: 16.99,
          image_url: "https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop&q=80",
          print_areas: ["front"],
          tags: ["tank-top", "summer", "lightweight", "cotton"],
          variants: [
            { id: 10, title: "White - S", price: 16.99, options: { color: "White", size: "S" } },
            { id: 11, title: "Black - M", price: 16.99, options: { color: "Black", size: "M" } }
          ]
        }
      ];
      setProducts(fallbackProducts);
    }
  };

  const handleProductSelect = (product: PrintifyProduct) => {
    if (designId && assetUrl) {
      // Design-to-product workflow: go to placement
      navigate('/placement', {
        state: {
          designId,
          assetUrl,
          prompt,
          selectedProduct: product
        }
      });
    } else {
      // General browsing: go to design with product pre-selected
      navigate('/design', {
        state: {
          selectedProduct: product,
          mode: 'customize-existing'
        }
      });
    }
  };

  const handleCreateCustomDesign = () => {
    navigate('/design');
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
          {/* Enhanced Hero Section for Conversion */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-promptheos-charcoal mb-4">
              {designId ? 'Select Your Product' : 'AI-Powered Custom Products'}
            </h1>
            <p className="text-xl text-promptheos-muted-blue mb-6">
              {designId 
                ? 'Choose the perfect product for your streetwear design'
                : 'Create unique designs with AI or customize existing products'
              }
            </p>
            {!designId && (
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Button 
                  onClick={handleCreateCustomDesign}
                  size="lg"
                  className="bg-promptheos-gold hover:bg-yellow-600 text-promptheos-charcoal font-semibold px-8 py-3"
                >
                  🎨 Create AI Design
                </Button>
                <span className="text-promptheos-muted-blue">or browse products below to customize</span>
              </div>
            )}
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
              {/* Products Grid */}
              {filteredProducts.length > 0 ? (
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
                        {designId ? 'Select Product' : 'Customize This Product'}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
                </div>
              ) : (
                <Card className="text-center p-12 marble-texture border-promptheos-gold/20">
                  <CardContent>
                    <h3 className="text-xl font-semibold text-promptheos-charcoal mb-4">
                      {searchQuery || selectedCategory !== 'all' ? 'No Products Found' : 'No Products Available'}
                    </h3>
                    <p className="text-promptheos-muted-blue mb-6">
                      {searchQuery || selectedCategory !== 'all' 
                        ? 'Try adjusting your search or filters, or create a custom design instead.'
                        : 'Products are loading or not configured yet. You can still create custom designs!'
                      }
                    </p>
                    <Button 
                      onClick={handleCreateCustomDesign}
                      className="bg-promptheos-gold hover:bg-yellow-600 text-promptheos-charcoal"
                    >
                      Create Custom Design
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Catalog;

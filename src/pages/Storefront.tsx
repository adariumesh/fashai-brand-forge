import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { 
  Search, 
  ShoppingCart, 
  Heart, 
  Star, 
  TrendingUp, 
  Filter,
  Grid3X3,
  List,
  SortAsc,
  Eye,
  ShoppingBag
} from 'lucide-react';

interface PublishedDesign {
  id: string;
  title: string;
  description: string;
  tags: string[];
  category: string;
  base_price: number;
  view_count: number;
  like_count: number;
  purchase_count: number;
  slug: string;
  featured: boolean;
  trending: boolean;
  created_at: string;
  design: {
    id: string;
    prompt: string;
    asset_url: string;
    design_metadata: Record<string, unknown>;
  };
  creator: {
    id: string;
    email: string;
  };
  mockup_urls: Record<string, unknown>;
  available_products: string[];
  rating: {
    average: number;
    count: number;
  };
}

const Storefront = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [designs, setDesigns] = useState<PublishedDesign[]>([]);
  const [featuredDesigns, setFeaturedDesigns] = useState<PublishedDesign[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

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
    fetchDesigns();
    fetchFeaturedDesigns();
  }, [selectedCategory, sortBy, currentPage, priceRange, fetchDesigns]);

  const fetchDesigns = async () => {
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '12',
        sortBy,
        sortOrder: 'desc'
      });

      if (selectedCategory !== 'all') {
        params.append('category', selectedCategory);
      }

      if (priceRange.min) {
        params.append('minPrice', priceRange.min);
      }

      if (priceRange.max) {
        params.append('maxPrice', priceRange.max);
      }

      const { data, error } = await supabase.functions.invoke('storefront-api/browse', {
        body: { params: params.toString() }
      });

      if (error) throw error;

      setDesigns(data.designs || []);
      setTotalPages(data.pagination?.pages || 1);
      console.log('Storefront designs loaded:', data.designs?.length || 0);
    } catch (error) {
      console.error('Error fetching designs:', error);
      toast({
        title: "Error",
        description: "Failed to load designs. Please try again.",
        variant: "destructive",
      });
    }
  };

  const fetchFeaturedDesigns = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('storefront-api/featured');

      if (error) throw error;

      setFeaturedDesigns(data.featured_designs || []);
    } catch (error) {
      console.error('Error fetching featured designs:', error);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      fetchDesigns();
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke('storefront-api/search', {
        body: { q: searchQuery, limit: '12' }
      });

      if (error) throw error;

      setDesigns(data.search_results || []);
    } catch (error) {
      console.error('Error searching designs:', error);
      toast({
        title: "Search Error",
        description: "Failed to search designs. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleAddToCart = async (design: PublishedDesign) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to add items to cart.",
      });
      navigate('/auth');
      return;
    }

    try {
      const { error } = await supabase.functions.invoke('storefront-api/cart', {
        body: {
          publishedDesignId: design.id,
          productId: design.available_products[0] || 'basic-tshirt',
          variantId: 'M-white', // Default variant
          quantity: 1
        }
      });

      if (error) throw error;

      toast({
        title: "Added to Cart!",
        description: `"${design.title}" has been added to your cart.`,
      });
    } catch (error) {
      console.error('Error adding to cart:', error);
      toast({
        title: "Error",
        description: "Failed to add item to cart. Please try again.",
        variant: "destructive",
      });
    }
  };

  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'apparel', label: 'Apparel' },
    { value: 'accessories', label: 'Accessories' },
    { value: 'home', label: 'Home & Living' },
    { value: 'art', label: 'Art Prints' }
  ];

  const sortOptions = [
    { value: 'created_at', label: 'Newest First' },
    { value: 'view_count', label: 'Most Popular' },
    { value: 'like_count', label: 'Most Liked' },
    { value: 'base_price', label: 'Price: Low to High' },
    { value: 'purchase_count', label: 'Best Selling' }
  ];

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
      
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          
          {/* Hero Section */}
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold text-slate-800 mb-4">
              Design Marketplace
            </h1>
            <p className="text-xl text-slate-600 mb-8 max-w-3xl mx-auto">
              Discover unique AI-generated designs created by talented artists. 
              Find the perfect design for your style and support creators.
            </p>
          </div>

          {/* Featured Designs */}
          {featuredDesigns.length > 0 && (
            <section className="mb-12">
              <div className="flex items-center mb-6">
                <TrendingUp className="h-6 w-6 text-yellow-600 mr-2" />
                <h2 className="text-2xl font-bold text-slate-800">Featured Designs</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {featuredDesigns.slice(0, 4).map((design) => (
                  <Card key={design.id} className="bg-white/80 backdrop-blur-sm hover:bg-white/90 transition-all duration-300 marble-shadow">
                    <CardContent className="p-4">
                      <div className="aspect-square bg-slate-100 rounded-lg mb-3 overflow-hidden">
                        <img
                          src={design.design.asset_url}
                          alt={design.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <h3 className="font-semibold text-slate-800 mb-1">{design.title}</h3>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-yellow-600">
                          ${design.base_price}
                        </span>
                        <div className="flex items-center text-sm text-slate-500">
                          <Heart className="h-4 w-4 mr-1" />
                          {design.like_count}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Search and Filters */}
          <div className="bg-white/80 backdrop-blur-sm rounded-lg p-6 mb-8 marble-shadow">
            <div className="flex flex-col lg:flex-row gap-4 items-center">
              {/* Search */}
              <div className="flex-1 flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Search designs..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    className="pl-10"
                  />
                </div>
                <Button onClick={handleSearch}>Search</Button>
              </div>

              {/* Filters */}
              <div className="flex gap-2 items-center">
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    {sortOptions.map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex gap-1">
                  <Button
                    variant={viewMode === 'grid' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('grid')}
                  >
                    <Grid3X3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === 'list' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('list')}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Design Grid */}
          <div className={`grid gap-6 mb-8 ${
            viewMode === 'grid' 
              ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' 
              : 'grid-cols-1'
          }`}>
            {designs.map((design) => (
              <Card key={design.id} className="bg-white/80 backdrop-blur-sm hover:bg-white/90 transition-all duration-300 marble-shadow">
                {viewMode === 'grid' ? (
                  <CardContent className="p-4">
                    <div className="aspect-square bg-slate-100 rounded-lg mb-4 overflow-hidden relative group">
                      <img
                        src={design.design.asset_url}
                        alt={design.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Button
                          onClick={() => handleAddToCart(design)}
                          className="bg-yellow-500 hover:bg-yellow-600"
                        >
                          <ShoppingCart className="h-4 w-4 mr-2" />
                          Add to Cart
                        </Button>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <h3 className="font-semibold text-slate-800 line-clamp-2">{design.title}</h3>
                      <p className="text-sm text-slate-600 line-clamp-2">{design.description}</p>
                      
                      <div className="flex flex-wrap gap-1">
                        {design.tags.slice(0, 3).map((tag, index) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      
                      <div className="flex items-center justify-between pt-2">
                        <span className="text-lg font-bold text-yellow-600">
                          ${design.base_price}
                        </span>
                        <div className="flex items-center gap-3 text-sm text-slate-500">
                          <div className="flex items-center">
                            <Eye className="h-4 w-4 mr-1" />
                            {design.view_count}
                          </div>
                          <div className="flex items-center">
                            <Heart className="h-4 w-4 mr-1" />
                            {design.like_count}
                          </div>
                          <div className="flex items-center">
                            <ShoppingBag className="h-4 w-4 mr-1" />
                            {design.purchase_count}
                          </div>
                        </div>
                      </div>
                      
                      {design.rating.count > 0 && (
                        <div className="flex items-center">
                          <div className="flex items-center">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`h-4 w-4 ${
                                  i < Math.floor(design.rating.average)
                                    ? 'text-yellow-500 fill-current'
                                    : 'text-slate-300'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-sm text-slate-600 ml-2">
                            ({design.rating.count} reviews)
                          </span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                ) : (
                  <CardContent className="p-6">
                    <div className="flex gap-6">
                      <div className="w-48 h-48 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0">
                        <img
                          src={design.design.asset_url}
                          alt={design.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 space-y-3">
                        <h3 className="text-xl font-semibold text-slate-800">{design.title}</h3>
                        <p className="text-slate-600">{design.description}</p>
                        <div className="flex flex-wrap gap-1">
                          {design.tags.map((tag, index) => (
                            <Badge key={index} variant="secondary">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-2xl font-bold text-yellow-600">
                            ${design.base_price}
                          </span>
                          <Button
                            onClick={() => handleAddToCart(design)}
                            className="bg-yellow-500 hover:bg-yellow-600"
                          >
                            <ShoppingCart className="h-4 w-4 mr-2" />
                            Add to Cart
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <Button
                variant="outline"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
              >
                Previous
              </Button>
              <span className="flex items-center px-4 text-slate-600">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
              >
                Next
              </Button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default Storefront;
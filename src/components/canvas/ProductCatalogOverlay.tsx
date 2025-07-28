// Product Catalog Overlay - Browse and select from 180+ Printify products
import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  X, 
  Search, 
  Filter, 
  Grid3x3, 
  List,
  Star,
  Tag,
  Package,
  ChevronDown,
  Loader2
} from 'lucide-react';
import { printifyCache, ProductSummary, cacheUtils } from '@/lib/printifyDatabaseCache';
import { toast } from 'sonner';

interface ProductCatalogOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onProductSelect: (product: ProductSummary) => void;
  currentProductId?: string;
}

export const ProductCatalogOverlay = ({ 
  isOpen, 
  onClose, 
  onProductSelect,
  currentProductId 
}: ProductCatalogOverlayProps) => {
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<ProductSummary[]>([]);
  const [categories, setCategories] = useState<Array<{ name: string; count: number; displayName: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'name' | 'category' | 'provider'>('name');

  // Load products when overlay opens - always refresh categories
  useEffect(() => {
    if (isOpen) {
      loadProducts();
    }
  }, [isOpen]);

  // Filter products when search/category changes
  useEffect(() => {
    filterProducts();
  }, [products, searchQuery, selectedCategory, sortBy]);

  const loadProducts = async () => {
    setLoading(true);
    try {
      console.log('🔄 ProductCatalogOverlay: Loading fresh data...');
      
      // Clear any cached data first
      setProducts([]);
      setCategories([]);
      
      // Always load fresh data from database to get updated categories
      const allProducts = await printifyCache.getAllProducts();
      const productCategories = await printifyCache.getCategories();
      const stats = await printifyCache.getStats();

      console.log('📦 ProductCatalogOverlay: Received products:', allProducts.length);
      console.log('🏷️ ProductCatalogOverlay: Received categories:', productCategories);

      setProducts(allProducts);
      setCategories(productCategories);
      
      if (printifyCache.isCacheStale()) {
        toast.warning('Product catalog may be outdated. Consider running cache update.');
      } else {
        toast.success(`Loaded ${allProducts.length} products with ${productCategories.length} categories`);
      }
    } catch (error) {
      console.error('Failed to load products:', error);
      toast.error('Failed to load product catalog');
    } finally {
      setLoading(false);
    }
  };

  const filterProducts = async () => {
    let filtered = [...products];

    // Filter by search query using database search
    if (searchQuery.trim()) {
      try {
        filtered = await printifyCache.searchProducts(searchQuery);
      } catch (error) {
        console.error('Search failed:', error);
        // Fallback to local filtering
        filtered = products.filter(product => 
          product.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.category.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }
    }

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(product => product.category === selectedCategory);
    }

    // Sort products
    filtered = cacheUtils.sortProducts(filtered, sortBy);

    setFilteredProducts(filtered);
  };

  const handleProductSelect = (product: ProductSummary) => {
    onProductSelect(product);
    onClose();
    
    // Show enhanced toast with canvas info
    const surfaceCount = product.printAreas?.length || 1;
    const surfaceText = surfaceCount > 1 ? `${surfaceCount} surfaces` : '1 surface';
    toast.success(`Selected: ${product.title}`, {
      description: `Canvas updated with ${surfaceText} available`
    });
  };

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <Card className="w-full max-w-6xl h-[90vh] flex flex-col bg-white">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-3">
            <Package className="w-6 h-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Apparel & Accessories</h2>
              <p className="text-sm text-gray-600">
                Curated collection of {products.length} premium apparel and accessories
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className="p-2"
              >
                <Grid3x3 className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="p-2"
              >
                <List className="w-4 h-4" />
              </Button>
            </div>

            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="p-6 border-b bg-gray-50">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search products by name, description, or tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3 py-2 border rounded-md text-sm bg-white"
              >
                <option value="name">Name</option>
                <option value="category">Category</option>
                <option value="popular">Popular</option>
              </select>
            </div>

            {/* Clear Filters */}
            {(searchQuery || selectedCategory !== 'all') && (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </div>

          {/* Category Tabs - Updated for Apparel Focus */}
          <Tabs value={selectedCategory} onValueChange={handleCategorySelect} className="mt-4">
            <TabsList className="flex flex-wrap gap-1 h-auto p-2">
              <TabsTrigger value="all" className="text-sm flex-shrink-0">
                All ({products.length})
              </TabsTrigger>
              {categories.slice(0, 8).map((category) => (
                <TabsTrigger key={category.name} value={category.name} className="text-sm flex-shrink-0">
                  {category.displayName} ({category.count})
                </TabsTrigger>
              ))}
              {categories.length > 8 && (
                <TabsTrigger value="more" className="text-sm flex-shrink-0">
                  +{categories.length - 8} More
                </TabsTrigger>
              )}
            </TabsList>
          </Tabs>
        </div>

        {/* Product Grid/List */}
        <div className="flex-1 overflow-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
                <p className="text-gray-600">Loading products...</p>
              </div>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-12">
              <Package className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No products found</h3>
              <p className="text-gray-600 mb-4">
                {searchQuery || selectedCategory !== 'all' 
                  ? 'Try adjusting your search or filters'
                  : 'No products available at this time'}
              </p>
              {(searchQuery || selectedCategory !== 'all') && (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </div>
          ) : (
            <div className={
              viewMode === 'grid' 
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
                : 'space-y-4'
            }>
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  viewMode={viewMode}
                  isSelected={product.id === currentProductId}
                  onSelect={() => handleProductSelect(product)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t bg-gray-50">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              Showing {filteredProducts.length} of {products.length} products
            </span>
            <span>
              Powered by Printify API
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
};

// Individual Product Card Component
interface ProductCardProps {
  product: ProductSummary;
  viewMode: 'grid' | 'list';
  isSelected: boolean;
  onSelect: () => void;
}

const ProductCard = ({ product, viewMode, isSelected, onSelect }: ProductCardProps) => {
  const mockupImage = product.mockupImage;
  
  // Safely extract print surface names - handle complex objects
  const printSurfaces = product.printAreas?.map(area => {
    if (typeof area === 'string') return area;
    return area?.name || 'front';
  }).filter(Boolean) || ['front'];
  
  const hasMultipleSurfaces = printSurfaces.length > 1;

  if (viewMode === 'list') {
    return (
      <Card 
        className={`p-4 cursor-pointer transition-all hover:shadow-md ${
          isSelected ? 'ring-2 ring-blue-500' : ''
        }`}
        onClick={onSelect}
      >
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
            <img
              src={mockupImage}
              alt={product.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/mockups/default-product.png';
              }}
            />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-gray-900 truncate">{product.title}</h3>
            <div className="flex items-center gap-2">
              <p className="text-sm text-gray-600 truncate">By {product.provider}</p>
              <div className={`w-2 h-2 rounded-full ${product.isAvailable ? 'bg-green-500' : 'bg-red-500'}`} 
                   title={product.isAvailable ? 'Available for order' : 'Coming soon'} />
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800 capitalize">
                {product.category}
              </span>
              {hasMultipleSurfaces && (
                <span className="text-xs text-gray-500">
                  {printSurfaces.length} surfaces
                </span>
              )}
            </div>
          </div>

          <div className="text-right">
            <Button size="sm">
              Select
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card 
      className={`cursor-pointer transition-all hover:shadow-lg group ${
        isSelected ? 'ring-2 ring-blue-500' : ''
      }`}
      onClick={onSelect}
    >
      <div className="aspect-square bg-gray-100 rounded-t-lg overflow-hidden">
        <img
          src={mockupImage}
          alt={product.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/mockups/default-product.png';
          }}
        />
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-medium text-gray-900 leading-tight line-clamp-2">
            {product.title}
          </h3>
          {isSelected && (
            <Star className="w-4 h-4 text-blue-600 flex-shrink-0 ml-2" />
          )}
        </div>

        <div className="flex items-center gap-2 mb-3">
          <p className="text-sm text-gray-600 line-clamp-2">
            By {product.provider}
          </p>
          <div className={`w-2 h-2 rounded-full flex-shrink-0 ${product.isAvailable ? 'bg-green-500' : 'bg-red-500'}`} 
               title={product.isAvailable ? 'Available for order' : 'Coming soon'} />
        </div>

        <div className="flex items-center justify-between">
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800 capitalize">
            {product.category}
          </span>
          
          {hasMultipleSurfaces && (
            <span className="text-xs text-gray-500">
              {printSurfaces.length} surfaces
            </span>
          )}
        </div>

        <Button 
          className="w-full mt-3" 
          size="sm"
          disabled={!product.isAvailable}
          variant={product.isAvailable ? "default" : "outline"}
        >
          {product.isAvailable ? 'Select Product' : 'Coming Soon'}
        </Button>
      </div>
    </Card>
  );
};
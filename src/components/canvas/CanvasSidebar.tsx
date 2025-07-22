// Phase 2: Professional Canvas Sidebar with all design tools
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';
import { toast } from 'sonner';
import { 
  ImagePlus, 
  Type, 
  Palette, 
  Layers, 
  Sparkles, 
  Package,
  Settings,
  Search,
  Plus,
  Eye,
  EyeOff,
  Trash2,
  Copy,
  Move3D,
  Loader2
} from 'lucide-react';

interface UserAsset {
  id: string;
  name: string;
  url: string;
  metadata: {
    original_prompt?: string;
  };
}

interface CanvasSidebarProps {
  // User context
  user: User | null;
  
  // Gallery/Assets
  onAddAsset: (assetUrl: string) => void;
  onGenerateNew: () => void;
  
  // Text Tools
  onAddText: (text: string, fontSize: number, color: string) => void;
  
  // Product Selection
  onProductChange: (productId: string) => void;
  onVariantChange: (variant: { size: string; color: string }) => void;
  
  // Layer Management
  layers: Array<{
    id: string;
    type: 'text' | 'image';
    name: string;
    visible: boolean;
  }>;
  selectedLayerId: string | null;
  onLayerSelect: (layerId: string) => void;
  onLayerToggle: (layerId: string) => void;
  onLayerDelete: (layerId: string) => void;
  onLayerDuplicate: (layerId: string) => void;
  
  // Current state
  currentProduct: {
    id: string;
    name: string;
    colors: Array<{ name: string; hex: string }>;
    sizes: string[];
  };
  selectedColor: string;
  selectedSize: string;
}

// Real products will be fetched from Printify API - no hardcoded data

interface PrintifyProduct {
  id: string;
  title: string;
  brand: string;
  model: string;
  blueprint_id: number;
  variants: Array<{
    id: string;
    title: string;
    options: {
      color?: string;
      size?: string;
    };
    price: number;
    is_enabled: boolean;
  }>;
  pricing: {
    base_price: number;
    max_price: number;
    currency: string;
  };
  image_url: string;
  print_areas: any[];
}

export const CanvasSidebar = ({
  user,
  onAddAsset,
  onGenerateNew,
  onAddText,
  onProductChange,
  onVariantChange,
  layers,
  selectedLayerId,
  onLayerSelect,
  onLayerToggle,
  onLayerDelete,
  onLayerDuplicate,
  currentProduct,
  selectedColor,
  selectedSize
}: CanvasSidebarProps) => {
  // UI State
  const [searchTerm, setSearchTerm] = useState('');
  const [textInput, setTextInput] = useState('Your Text Here');
  const [fontSize, setFontSize] = useState(24);
  const [textColor, setTextColor] = useState('#000000');
  
  // Assets State
  const [assets, setAssets] = useState<UserAsset[]>([]);
  const [assetsLoading, setAssetsLoading] = useState(false);
  const [assetsError, setAssetsError] = useState<string | null>(null);

  // Products State
  const [products, setProducts] = useState<PrintifyProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(null);

  // Fetch user's assets from database
  useEffect(() => {
    if (user) {
      fetchUserAssets();
    }
  }, [user]);

  // Fetch Printify products on component mount
  useEffect(() => {
    fetchPrintifyProducts();
  }, []);

  const fetchUserAssets = async () => {
    if (!user) return;
    
    setAssetsLoading(true);
    setAssetsError(null);
    
    try {
      const { data, error } = await supabase
        .from('assets')
        .select('id, name, url, metadata')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const transformedAssets: UserAsset[] = data.map(asset => ({
        id: asset.id,
        name: asset.name,
        url: asset.url,
        metadata: asset.metadata || {}
      }));

      setAssets(transformedAssets);
    } catch (error) {
      console.error('Error fetching user assets:', error);
      setAssetsError('Failed to load your assets');
      toast.error('Failed to load your design assets');
    } finally {
      setAssetsLoading(false);
    }
  };

  const fetchPrintifyProducts = async (forceRefresh = false) => {
    setProductsLoading(true);
    setProductsError(null);
    
    try {
      // Check client-side cache first (localStorage) if not forcing refresh
      const cacheKey = 'promptheos-products-cache';
      const cacheExpiry = 'promptheos-products-cache-expiry';
      const now = Date.now();
      
      if (!forceRefresh) {
        const cachedProducts = localStorage.getItem(cacheKey);
        const cachedExpiry = localStorage.getItem(cacheExpiry);
        
        if (cachedProducts && cachedExpiry && now < parseInt(cachedExpiry)) {
          const parsedProducts = JSON.parse(cachedProducts);
          setProducts(parsedProducts);
          console.log(`💾 Using client-side cached products (${parsedProducts.length} items)`);
          setProductsLoading(false);
          return;
        }
      }
      
      console.log('🔄 Fetching products from database cache via Edge Function...');
      const response = await supabase.functions.invoke('get-product-catalog');
      
      if (!response.data?.success) {
        throw new Error(response.data?.error || 'Failed to fetch products');
      }

      const printifyProducts: PrintifyProduct[] = response.data.products || [];
      setProducts(printifyProducts);
      
      // Cache products client-side for 15 minutes
      localStorage.setItem(cacheKey, JSON.stringify(printifyProducts));
      localStorage.setItem(cacheExpiry, (now + 15 * 60 * 1000).toString());
      
      const cacheStatus = response.data.cache_hit ? '💾 Database cache HIT' : '🌐 Database cache MISS - fetched from API';
      console.log(`🏷️ Loaded ${printifyProducts.length} products from Printify (${cacheStatus})`);
    } catch (error) {
      console.error('Error fetching Printify products:', error);
      setProductsError('Failed to load product catalog');
      toast.error('Failed to load product catalog');
      
      // Fallback to minimal product set
      const fallbackProducts: PrintifyProduct[] = [
        {
          id: 'fallback-tshirt',
          title: 'Custom T-Shirt',
          brand: 'Gildan',
          model: '5000',
          blueprint_id: 5,
          variants: [
            { id: 'tshirt-white-s', title: 'White / S', options: { color: 'White', size: 'S' }, price: 1099, is_enabled: true },
            { id: 'tshirt-white-m', title: 'White / M', options: { color: 'White', size: 'M' }, price: 1099, is_enabled: true },
            { id: 'tshirt-black-s', title: 'Black / S', options: { color: 'Black', size: 'S' }, price: 1099, is_enabled: true },
            { id: 'tshirt-black-m', title: 'Black / M', options: { color: 'Black', size: 'M' }, price: 1099, is_enabled: true }
          ],
          pricing: { base_price: 10.99, max_price: 11.99, currency: 'USD' },
          image_url: '',
          print_areas: []
        }
      ];
      setProducts(fallbackProducts);
    } finally {
      setProductsLoading(false);
    }
  };

  const handleAddText = () => {
    onAddText(textInput, fontSize, textColor);
    setTextInput('Your Text Here');
  };

  // Real search functionality against database assets
  const filteredAssets = assets.filter(asset => {
    const searchLower = searchTerm.toLowerCase();
    return (
      asset.name.toLowerCase().includes(searchLower) ||
      asset.metadata.original_prompt?.toLowerCase().includes(searchLower) || false
    );
  });

  // Extract sizes and colors from selected product variants
  const selectedProductData = products.find(p => p.id === currentProduct.id);
  const availableSizes = selectedProductData ? 
    [...new Set(selectedProductData.variants
      .filter(v => v.is_enabled)
      .map(v => v.options.size)
      .filter(Boolean)
    )] : currentProduct.sizes;
    
  const availableColors = selectedProductData ? 
    [...new Set(selectedProductData.variants
      .filter(v => v.is_enabled)
      .map(v => v.options.color)
      .filter(Boolean)
    )].map(colorName => ({
      name: colorName,
      hex: getColorHex(colorName) // Helper function to map color names to hex
    })) : currentProduct.colors;

  // Helper function to map color names to hex values (could be enhanced with more mappings)
  function getColorHex(colorName: string): string {
    const colorMap: { [key: string]: string } = {
      'White': '#FFFFFF',
      'Black': '#000000',
      'Navy': '#1f2937',
      'Red': '#dc2626',
      'Blue': '#2563eb',
      'Green': '#16a34a',
      'Yellow': '#eab308',
      'Purple': '#9333ea',
      'Pink': '#ec4899',
      'Gray': '#6b7280',
      'Grey': '#6b7280',
      'Orange': '#ea580c',
      'Brown': '#a3a3a3'
    };
    return colorMap[colorName] || '#6b7280'; // Default to gray if not found
  }

  return (
    <div className="w-80 bg-white border-l border-gray-200 flex flex-col h-full">
      <div className="p-4 border-b border-gray-200">
        <h2 className="font-semibold text-gray-900">Design Tools</h2>
      </div>

      <Tabs defaultValue="assets" className="flex-1 flex flex-col">
        <TabsList className="grid w-full grid-cols-5 mx-4 mt-2">
          <TabsTrigger value="assets" className="text-xs">
            <ImagePlus className="w-4 h-4" />
          </TabsTrigger>
          <TabsTrigger value="text" className="text-xs">
            <Type className="w-4 h-4" />
          </TabsTrigger>
          <TabsTrigger value="products" className="text-xs">
            <Package className="w-4 h-4" />
          </TabsTrigger>
          <TabsTrigger value="layers" className="text-xs">
            <Layers className="w-4 h-4" />
          </TabsTrigger>
          <TabsTrigger value="colors" className="text-xs">
            <Palette className="w-4 h-4" />
          </TabsTrigger>
        </TabsList>

        {/* Assets Tab */}
        <TabsContent value="assets" className="flex-1 flex flex-col m-0">
          <div className="p-4 space-y-4">
            {/* Generate New Button */}
            <Button
              onClick={onGenerateNew}
              className="w-full gold-gradient text-promptheos-charcoal font-semibold"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Generate New Asset
            </Button>

            {/* Search Assets */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search your assets..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Assets Grid with Loading/Error States */}
            {assetsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-promptheos-gold" />
                <span className="ml-2 text-sm text-gray-600">Loading your assets...</span>
              </div>
            ) : assetsError ? (
              <div className="text-center text-red-500 py-8">
                <ImagePlus className="w-8 h-8 mx-auto mb-2 text-red-400" />
                <p className="text-sm">{assetsError}</p>
                <Button
                  size="sm" 
                  variant="outline"
                  onClick={fetchUserAssets}
                  className="mt-2"
                >
                  Try Again
                </Button>
              </div>
            ) : filteredAssets.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <ImagePlus className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                {assets.length === 0 ? (
                  <>
                    <p className="text-sm">No assets in your gallery</p>
                    <p className="text-xs text-gray-400 mb-3">Generate your first design asset to get started</p>
                    <Button
                      size="sm"
                      onClick={onGenerateNew}
                      className="gold-gradient text-promptheos-charcoal font-semibold"
                    >
                      <Sparkles className="w-3 h-3 mr-1" />
                      Generate First Asset
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="text-sm">No assets match your search</p>
                    <p className="text-xs text-gray-400">Try different search terms</p>
                  </>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {filteredAssets.map((asset) => (
                  <Card
                    key={asset.id}
                    className="p-2 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => onAddAsset(asset.url)}
                  >
                    <div className="aspect-square bg-gray-100 rounded mb-2 overflow-hidden">
                      <img
                        src={asset.url}
                        alt={asset.name}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          e.currentTarget.src = '/api/placeholder/100/100';
                        }}
                      />
                    </div>
                    <p className="text-xs text-center text-gray-600 truncate" title={asset.name}>
                      {asset.name}
                    </p>
                    {asset.metadata.original_prompt && (
                      <p className="text-xs text-center text-gray-400 truncate mt-1" title={asset.metadata.original_prompt}>
                        "{asset.metadata.original_prompt}"
                      </p>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Text Tab */}
        <TabsContent value="text" className="flex-1 flex flex-col m-0">
          <div className="p-4 space-y-4">
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Text</label>
                <Input
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Enter your text..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Font Size</label>
                <Input
                  type="number"
                  value={fontSize}
                  onChange={(e) => setFontSize(parseInt(e.target.value) || 24)}
                  min="8"
                  max="72"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                <div className="flex gap-2">
                  <Input
                    type="color"
                    value={textColor}
                    onChange={(e) => setTextColor(e.target.value)}
                    className="w-12 h-10 p-1 border rounded"
                  />
                  <Input
                    value={textColor}
                    onChange={(e) => setTextColor(e.target.value)}
                    placeholder="#000000"
                    className="flex-1"
                  />
                </div>
              </div>

              <Button
                onClick={handleAddText}
                className="w-full"
                disabled={!textInput.trim()}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Text
              </Button>
            </div>

            {/* Text Presets */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Quick Presets</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { name: 'Heading', size: 36, color: '#000000' },
                  { name: 'Subheading', size: 24, color: '#374151' },
                  { name: 'Body', size: 16, color: '#6b7280' },
                  { name: 'Accent', size: 20, color: '#dc2626' }
                ].map((preset) => (
                  <Button
                    key={preset.name}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFontSize(preset.size);
                      setTextColor(preset.color);
                    }}
                    className="text-xs"
                  >
                    {preset.name}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Products Tab */}
        <TabsContent value="products" className="flex-1 flex flex-col m-0">
          <div className="p-4 space-y-4">
            {/* Product Type Selection with Refresh */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">Product Type</label>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => fetchPrintifyProducts(true)}
                  disabled={productsLoading}
                  className="h-6 px-2 text-xs"
                >
                  {productsLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Settings className="w-3 h-3" />
                  )}
                </Button>
              </div>
              
              {productsLoading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin text-promptheos-gold" />
                  <span className="ml-2 text-sm text-gray-600">Loading products...</span>
                </div>
              ) : productsError ? (
                <div className="text-center text-red-500 py-4">
                  <Package className="w-6 h-6 mx-auto mb-2 text-red-400" />
                  <p className="text-sm">{productsError}</p>
                  <Button
                    size="sm" 
                    variant="outline"
                    onClick={() => fetchPrintifyProducts(true)}
                    className="mt-2"
                  >
                    Retry
                  </Button>
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {products.map((product) => (
                    <Button
                      key={product.id}
                      variant={currentProduct.id === product.id ? "default" : "outline"}
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => onProductChange(product.id)}
                    >
                      <Package className="w-4 h-4 mr-2" />
                      <div className="flex flex-col items-start">
                        <span className="font-medium">{product.title}</span>
                        <span className="text-xs text-gray-500">
                          {product.brand} • ${product.pricing.base_price}+
                        </span>
                      </div>
                    </Button>
                  ))}
                </div>
              )}
            </div>

            {/* Size Selection - Dynamic from Printify variants */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Size</label>
              <div className="grid grid-cols-3 gap-2">
                {availableSizes.map((size) => (
                  <Button
                    key={size}
                    variant={selectedSize === size ? "default" : "outline"}
                    size="sm"
                    onClick={() => onVariantChange({ size, color: selectedColor })}
                  >
                    {size}
                  </Button>
                ))}
              </div>
              {selectedProductData && (
                <p className="text-xs text-gray-500 mt-1">
                  {availableSizes.length} sizes available
                </p>
              )}
            </div>

            {/* Color Selection - Dynamic from Printify variants */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
              <div className="grid grid-cols-2 gap-2">
                {availableColors.map((color) => (
                  <Button
                    key={color.hex}
                    variant={selectedColor === color.hex ? "default" : "outline"}
                    size="sm"
                    className="justify-start"
                    onClick={() => onVariantChange({ size: selectedSize, color: color.hex })}
                  >
                    <div
                      className="w-3 h-3 rounded-full mr-2 border"
                      style={{ backgroundColor: color.hex }}
                    />
                    {color.name}
                  </Button>
                ))}
              </div>
              {selectedProductData && (
                <p className="text-xs text-gray-500 mt-1">
                  {availableColors.length} colors available
                </p>
              )}
            </div>

            {/* Pricing Info */}
            {selectedProductData && (
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Pricing</span>
                  <span className="text-sm text-promptheos-gold font-semibold">
                    ${selectedProductData.pricing.base_price} - ${selectedProductData.pricing.max_price}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {selectedProductData.variants.filter(v => v.is_enabled).length} variants available
                </p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Layers Tab */}
        <TabsContent value="layers" className="flex-1 flex flex-col m-0">
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-gray-700">Design Layers</label>
              <span className="text-xs text-gray-500">{layers.length} layers</span>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {layers.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  <Layers className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">No layers yet</p>
                  <p className="text-xs text-gray-400">Add text or images to get started</p>
                </div>
              ) : (
                layers.map((layer) => (
                  <Card
                    key={layer.id}
                    className={`p-3 cursor-pointer transition-all ${
                      selectedLayerId === layer.id ? 'ring-2 ring-promptheos-gold bg-promptheos-gold/5' : 'hover:bg-gray-50'
                    }`}
                    onClick={() => onLayerSelect(layer.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {layer.type === 'text' ? (
                          <Type className="w-4 h-4 text-gray-400" />
                        ) : (
                          <ImagePlus className="w-4 h-4 text-gray-400" />
                        )}
                        <span className="text-sm font-medium text-gray-900 truncate">
                          {layer.name}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            onLayerToggle(layer.id);
                          }}
                          className="w-6 h-6 p-0"
                        >
                          {layer.visible ? (
                            <Eye className="w-3 h-3" />
                          ) : (
                            <EyeOff className="w-3 h-3 text-gray-400" />
                          )}
                        </Button>
                        
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            onLayerDuplicate(layer.id);
                          }}
                          className="w-6 h-6 p-0"
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                        
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            onLayerDelete(layer.id);
                          }}
                          className="w-6 h-6 p-0 text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </div>
        </TabsContent>

        {/* Colors Tab */}
        <TabsContent value="colors" className="flex-1 flex flex-col m-0">
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Color Palette</label>
              
              {/* Popular Colors */}
              <div className="grid grid-cols-6 gap-2 mb-4">
                {[
                  '#000000', '#FFFFFF', '#dc2626', '#2563eb', 
                  '#16a34a', '#ca8a04', '#9333ea', '#c2410c',
                  '#0891b2', '#be123c', '#4338ca', '#059669'
                ].map((color) => (
                  <Button
                    key={color}
                    variant="outline"
                    className="w-full h-8 p-0 border-2"
                    style={{ backgroundColor: color }}
                    onClick={() => setTextColor(color)}
                    title={color}
                  />
                ))}
              </div>

              {/* Custom Color Picker */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-gray-600">Custom Color</label>
                <Input
                  type="color"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="w-full h-10"
                />
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
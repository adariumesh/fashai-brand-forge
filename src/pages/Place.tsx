
import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api';
import { createDesignInsert, validateDesignInsert } from '@/lib/database-utils';
import { ShoppingCart, Truck, CreditCard, Eye } from 'lucide-react';
import { logger } from '@/utils/logger';

interface PrintifyProduct {
  id: number
  title: string
  description: string
  base_price: number
  image_url: string
  print_areas: string[]
  variants: Array<{
    id: number
    title: string
    price: number
    options: Record<string, unknown>
  }>
}

interface ProductMockup {
  placement: string
  mockup_url: string
  product_view: string
  printify_product_id: number
  printify_variant_id: number
  product_info: {
    title: string
    price: number
    color: string
    size: string
  }
}

const Place = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<PrintifyProduct[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<PrintifyProduct | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<PrintifyProduct['variants'][number] | null>(null);
  const [selectedPlacements, setSelectedPlacements] = useState<string[]>(['front']);
  const [mockups, setMockups] = useState<ProductMockup[]>([]);
  const [generatingMockups, setGeneratingMockups] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [orderStep, setOrderStep] = useState<'select' | 'preview' | 'order'>('select');

type OrderStep = 'select' | 'preview' | 'order';
  const [processingOrder, setProcessingOrder] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const { assetUrl, prompt, designAnalysis, enhancedPrompt } = location.state || {};

  useEffect(() => {
    // Guest-friendly authentication check - don't require login for product customization
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
      // Allow guests to proceed with product customization
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        // Allow guests to use the platform
      }
    );

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (!assetUrl) {
      navigate('/design');
    } else {
      loadAndAutoGenerate();
    }
  }, [assetUrl, navigate]);

  const loadAndAutoGenerate = async () => {
    await fetchProducts();
    // Auto-generate mockups immediately after products load
    if (selectedProduct && selectedVariant) {
      await generateMockups();
    }
  };

  const fetchProducts = async () => {
    try {
      logger.business('printify_products_fetch_started');
      const result = await apiClient.fetchPrintifyProducts();
      setProducts(result.products || []);
      
      // Auto-select first product and trigger immediate mockup generation
      if (result.products?.length > 0) {
        setSelectedProduct(result.products[0]);
        setSelectedVariant(result.products[0].variants[0]);
        
        // Auto-generate mockups immediately for faster workflow
        try {
          setGeneratingMockups(true);
          const mockupResult = await apiClient.generatePrintifyMockups({
            asset_url: assetUrl,
            product_id: result.products[0].id,
            variant_id: result.products[0].variants[0].id,
            placements: ['front'],
            options: {
              design_size: 'medium',
              design_position: 'center'
            }
          });
          
          setMockups(mockupResult.mockups || []);
          setOrderStep('preview');
          setGeneratingMockups(false);
          
          toast({
            title: "Ready to Order! 🛍️",
            description: "Your design has been placed on the product. Review and customize below.",
          });
        } catch (error) {
          // Fallback mockup on error
          setMockups([{
            placement: 'front',
            mockup_url: assetUrl,
            product_view: 'front',
            printify_product_id: result.products[0].id,
            printify_variant_id: result.products[0].variants[0].id,
            product_info: {
              title: result.products[0].title,
              price: result.products[0].variants[0].price,
              color: result.products[0].variants[0].options?.color as string || 'Default',
              size: result.products[0].variants[0].options?.size as string || 'M'
            }
          }]);
          setOrderStep('preview');
          setGeneratingMockups(false);
        }
      }
      
      logger.business('printify_products_loaded', { count: result.products?.length });
    } catch (error) {
      logger.error('Failed to load Printify products', { error });
      toast({
        title: "Product Loading Failed",
        description: "Using default product catalog. Functionality may be limited.",
        variant: "destructive",
      });
      
      // Fallback to mock product
      const fallbackProduct: PrintifyProduct = {
        id: 1,
        title: "Classic T-Shirt",
        description: "100% cotton, comfortable fit",
        base_price: 19.99,
        image_url: "https://via.placeholder.com/300x300?text=T-Shirt",
        print_areas: ["front", "back"],
        variants: [
          { id: 1, title: "White - M", price: 19.99, options: { color: "White", size: "M" } },
          { id: 2, title: "Black - M", price: 19.99, options: { color: "Black", size: "M" } }
        ]
      };
      setProducts([fallbackProduct]);
      setSelectedProduct(fallbackProduct);
      setSelectedVariant(fallbackProduct.variants[0]);
      
      // Auto-generate fallback mockup immediately
      setMockups([{
        placement: 'front',
        mockup_url: assetUrl,
        product_view: 'front',
        printify_product_id: fallbackProduct.id,
        printify_variant_id: fallbackProduct.variants[0].id,
        product_info: {
          title: fallbackProduct.title,
          price: fallbackProduct.variants[0].price,
          color: 'White',
          size: 'M'
        }
      }]);
      setOrderStep('preview');
    }
  };

  const generateMockups = async () => {
    if (!selectedProduct || !selectedVariant) return;

    setGeneratingMockups(true);
    
    try {
      logger.business('mockup_generation_started', {
        productId: selectedProduct.id,
        variantId: selectedVariant.id,
        placements: selectedPlacements
      });
      const result = await apiClient.generatePrintifyMockups({
        asset_url: assetUrl,
        product_id: selectedProduct.id,
        variant_id: selectedVariant.id,
        placements: selectedPlacements,
        options: {
          design_size: 'medium',
          design_position: 'center'
        }
      });
      
      setMockups(result.mockups || []);
      setOrderStep('preview');
      
      toast({
        title: "Mockups Generated!",
        description: `Created ${result.mockups?.length || 0} product previews`,
      });
      
    } catch (error) {
      logger.error('Mockup generation failed', {
        error,
        productId: selectedProduct.id,
        variantId: selectedVariant.id,
        placements: selectedPlacements
      });
      toast({
        title: "Mockup Generation Failed",
        description: "Using design preview. Product mockups may not be available.",
        variant: "destructive",
      });
      
      // Create fallback mockup
      setMockups([{
        placement: 'front',
        mockup_url: assetUrl,
        product_view: 'front',
        printify_product_id: selectedProduct.id,
        printify_variant_id: selectedVariant.id,
        product_info: {
          title: selectedProduct.title,
          price: selectedVariant.price,
          color: selectedVariant.options?.color as string || 'Default',
          size: selectedVariant.options?.size as string || 'M'
        }
      }]);
      setOrderStep('preview');
    } finally {
      setGeneratingMockups(false);
    }
  };

  const processOrder = async () => {
    if (!user || !selectedProduct || !selectedVariant || mockups.length === 0) return;

    setProcessingOrder(true);

    try {
      // Validate required fields
      const validation = validateDesignInsert({
        user_id: user.id,
        prompt: prompt || 'Custom design',
        asset_url: assetUrl
      })

      if (!validation.isValid) {
        throw new Error(`Invalid design data: ${validation.errors.join(', ')}`)
      }

      // Create properly typed design insert
      const designInsert = createDesignInsert({
        user_id: user.id,
        prompt: prompt || 'Custom design',
        asset_url: assetUrl,
        placements: selectedPlacements,
        mockups: mockups,
        title: prompt ? `Design: ${prompt.slice(0, 50)}${prompt.length > 50 ? '...' : ''}` : 'Custom Design',
        description: `T-shirt design with placements: ${selectedPlacements.join(', ')}`,
        tags: ['t-shirt', 'custom-design', 'print-on-demand'],
        status: 'completed'
      })

      // First save the design
      const { data: savedDesign, error: saveError } = await supabase
        .from('designs')
        .insert(designInsert)
        .select('id')
        .single();

      if (saveError || !savedDesign) {
        throw new Error(saveError?.message || 'Failed to save design');
      }

      // Navigate to checkout with complete product and design information
      navigate('/checkout', {
        state: {
          // Design information
          assetUrl: assetUrl,
          prompt: prompt,
          designId: savedDesign.id,
          designAnalysis: designAnalysis,
          enhancedPrompt: enhancedPrompt,
          // Product selection
          selectedProduct: selectedProduct,
          selectedVariant: selectedVariant,
          selectedPlacements: selectedPlacements,
          quantity: quantity,
          // Mockup information
          mockups: mockups,
          // Pricing
          unitPrice: selectedVariant.price,
          totalAmount: selectedVariant.price * quantity
        }
      });

      toast({
        title: "Ready for Checkout!",
        description: "Your custom design is ready. Complete your order in checkout.",
      });

    } catch (error) {
      logger.error('Order processing failed in Place page', {
        error,
        userId: user?.id,
        productId: selectedProduct?.id,
        variantId: selectedVariant?.id,
        quantity
      });
      toast({
        title: "Order Failed",
        description: "Failed to process order. Please try again.",
        variant: "destructive",
      });
    } finally {
      setProcessingOrder(false);
    }
  };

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
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-promptheos-charcoal mb-4">
              {orderStep === 'preview' ? 'Review Your Product ✨' : 'Create Your Product'}
            </h1>
            <p className="text-xl text-promptheos-muted-blue">
              {orderStep === 'preview' 
                ? 'Your design is ready! Choose size, quantity, and complete your order'
                : 'Choose a product and see your design come to life'
              }
            </p>
            {prompt && (
              <div className="mt-4 marble-texture border border-promptheos-gold/20 rounded-lg p-4 divine-shadow">
                <p className="text-promptheos-gold text-sm">
                  <span className="font-semibold">Design:</span> "{prompt}"
                </p>
              </div>
            )}
          </div>

          {/* Streamlined Progress - Auto-advance to preview */}
          {generatingMockups && (
            <div className="flex justify-center mb-8">
              <div className="bg-promptheos-gold/10 border border-promptheos-gold/20 rounded-lg p-6 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-promptheos-gold border-t-transparent mx-auto mb-4"></div>
                <p className="text-promptheos-charcoal font-semibold">Placing your design on the product...</p>
                <p className="text-promptheos-muted-blue text-sm">This will only take a moment</p>
              </div>
            </div>
          )}

          <Tabs value={orderStep} onValueChange={(value) => setOrderStep(value as OrderStep)}>
            {/* Product Selection */}
            <TabsContent value="select" className="space-y-6">
              <Card className="marble-texture border-promptheos-gold/20">
                <CardHeader>
                  <CardTitle className="text-promptheos-charcoal">Choose Your Product</CardTitle>
                </CardHeader>
                <CardContent>
                  {products.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {products.map((product) => (
                        <Card 
                          key={product.id}
                          className={`cursor-pointer transition-all ${
                            selectedProduct?.id === product.id 
                              ? 'ring-2 ring-promptheos-gold border-promptheos-gold' 
                              : 'hover:border-promptheos-gold/50'
                          }`}
                          onClick={() => setSelectedProduct(product)}
                        >
                          <CardContent className="p-4">
                            <img 
                              src={product.image_url} 
                              alt={product.title}
                              className="w-full h-48 object-cover rounded mb-4"
                            />
                            <h3 className="font-semibold text-promptheos-charcoal">{product.title}</h3>
                            <p className="text-sm text-promptheos-muted-blue mb-2">{product.description}</p>
                            <p className="text-lg font-bold text-promptheos-gold">${product.base_price}</p>
                            <p className="text-xs text-promptheos-muted-blue">
                              Print areas: {product.print_areas.join(', ')}
                            </p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <p className="text-promptheos-muted-blue">Loading products...</p>
                    </div>
                  )}

                  {selectedProduct && (
                    <div className="mt-6 p-4 border border-promptheos-gold/20 rounded-lg">
                      <h4 className="font-semibold text-promptheos-charcoal mb-4">Product Options</h4>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-promptheos-charcoal mb-2">
                            Variant
                          </label>
                          <Select value={selectedVariant?.id?.toString()} onValueChange={(value) => {
                            const variant = selectedProduct.variants.find(v => v.id.toString() === value);
                            setSelectedVariant(variant);
                          }}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select variant" />
                            </SelectTrigger>
                            <SelectContent>
                              {selectedProduct.variants.map((variant) => (
                                <SelectItem key={variant.id} value={variant.id.toString()}>
                                  {variant.title} - ${variant.price}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-promptheos-charcoal mb-2">
                            Print Placement
                          </label>
                          <Select value={selectedPlacements[0]} onValueChange={(value) => {
                            setSelectedPlacements([value]);
                          }}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select placement" />
                            </SelectTrigger>
                            <SelectContent>
                              {selectedProduct.print_areas.map((area) => (
                                <SelectItem key={area} value={area}>
                                  {area.charAt(0).toUpperCase() + area.slice(1)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <Button 
                        onClick={generateMockups}
                        disabled={!selectedVariant || generatingMockups}
                        className="mt-4 gold-gradient text-promptheos-charcoal font-semibold"
                      >
                        {generatingMockups ? 'Generating Preview...' : 'Generate Product Preview'}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Mockup Preview */}
            <TabsContent value="preview" className="space-y-6">
              <Card className="marble-texture border-promptheos-gold/20">
                <CardHeader>
                  <CardTitle className="text-promptheos-charcoal">Product Preview</CardTitle>
                </CardHeader>
                <CardContent>
                  {mockups.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {mockups.map((mockup, index) => (
                        <div key={index} className="text-center">
                          <img 
                            src={mockup.mockup_url} 
                            alt={`${mockup.placement} view`}
                            className="w-full max-w-md mx-auto rounded-lg shadow-lg"
                          />
                          <div className="mt-4 p-4 bg-promptheos-cloud-grey/20 rounded-lg">
                            <h4 className="font-semibold text-promptheos-charcoal">
                              {mockup.product_info.title}
                            </h4>
                            <p className="text-promptheos-muted-blue">
                              {mockup.product_info.color} • {mockup.product_info.size}
                            </p>
                            <p className="text-lg font-bold text-promptheos-gold">
                              ${mockup.product_info.price}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <p className="text-promptheos-muted-blue">No mockups available</p>
                    </div>
                  )}

                  {mockups.length > 0 && (
                    <div className="mt-6 flex justify-center space-x-4">
                      <Button 
                        variant="outline"
                        onClick={() => setOrderStep('select')}
                        className="border-promptheos-gold/30 text-promptheos-charcoal"
                      >
                        Back to Selection
                      </Button>
                      <Button 
                        onClick={processOrder}
                        disabled={processingOrder}
                        className="gold-gradient text-promptheos-charcoal font-semibold"
                      >
                        {processingOrder ? 'Preparing...' : 'Proceed to Checkout'}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default Place;

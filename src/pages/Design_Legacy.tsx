import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { LoadingState } from '@/components/design/LoadingState';
import { DesignInsights } from '@/components/design/DesignInsights';
import { SimpleTooltip } from '@/components/design/SimpleTooltip';
import { StickyPurchaseButton } from '@/components/mobile/StickyPurchaseButton';
import { ProductCatalog } from '@/components/catalog/ProductCatalog';
import { MockupGenerator } from '@/components/mockup/MockupGenerator';
import { CreativeBriefBuilder, CreativeBrief } from '@/components/creative/CreativeBriefBuilder';
import { multiModalAI, MultiModalResponse } from '@/lib/multiModalAI';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { VisualCanvasEditor } from '@/components/canvas/VisualCanvasEditor';
import { FabricCanvasErrorBoundary } from '@/components/error/CanvasErrorBoundary';

interface Product {
  id: string;
  printify_id: number;
  title: string;
  description: string;
  base_price: number;
  images: Array<{ src: string; alt: string }>;
  variants: Array<{
    id: number;
    title: string;
    price: number;
    options: { size?: string; color?: string };
  }>;
  tags: string[];
}

const Design = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [designResult, setDesignResult] = useState<MultiModalResponse | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [mockupUrl, setMockupUrl] = useState<string>('');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [currentStep, setCurrentStep] = useState<'brief' | 'design' | 'product' | 'mockup'>('brief');
  const [showVisualEditor, setShowVisualEditor] = useState(false);
  const [canvasDesignData, setCanvasDesignData] = useState<string>('');

  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
      
      if (session?.user) {
        const hasSeenOnboarding = localStorage.getItem(`promptheos_onboarding_${session.user.id}`);
        if (!hasSeenOnboarding) {
          setShowOnboarding(true);
        }
      } else {
        const hasSeenGuestOnboarding = localStorage.getItem('promptheos_guest_onboarding');
        if (!hasSeenGuestOnboarding) {
          setShowOnboarding(true);
        }
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleCreativeBriefSubmit = async (brief: CreativeBrief) => {
    setIsGenerating(true);
    setDesignResult(null);
    
    try {
      console.log('🎨 Processing creative brief:', brief);
      
      // Convert uploaded images to File objects if needed
      const imageFiles = brief.uploadedImages.map(img => img.file);
      
      const result = await multiModalAI.processCreativeBrief({
        textPrompt: brief.textPrompt,
        images: imageFiles,
        styleModifiers: brief.selectedStyles,
        colorMood: brief.colorMood,
        creativeCombination: brief.creativeCombination
      });
      
      setDesignResult(result);
      setCurrentStep('design');
      
      toast({
        title: "Design Created! 🎉",
        description: "Your multi-modal design is ready for customization.",
      });
      
    } catch (error) {
      console.error('Error processing creative brief:', error);
      toast({
        title: "Creation Failed",
        description: "Failed to process your creative brief. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product);
    setCurrentStep('product');
  };

  const handleMockupGenerated = (url: string) => {
    setMockupUrl(url);
    setCurrentStep('mockup');
  };

  const handleCanvasDesignChange = (designData: string) => {
    setCanvasDesignData(designData);
  };

  const handleCanvasExport = (exportUrl: string) => {
    // Update design result with canvas export
    if (designResult) {
      setDesignResult({
        ...designResult,
        asset_url: exportUrl
      });
    }
    
    toast({
      title: "Canvas Design Ready! 🎨",
      description: "Your visual design is ready for product placement.",
    });
  };

  const handleProceedToPurchase = () => {
    if (designResult && selectedProduct) {
      navigate('/place', { 
        state: { 
          assetUrl: designResult.asset_url, 
          prompt: designResult.original_prompt,
          designId: designResult.design_id,
          enhancedPrompt: designResult.enhanced_prompt,
          selectedProduct,
          mockupUrl
        } 
      });
    }
  };

  const handleOnboardingComplete = () => {
    if (user) {
      localStorage.setItem(`promptheos_onboarding_${user.id}`, 'completed');
    } else {
      localStorage.setItem('promptheos_guest_onboarding', 'completed');
    }
    setShowOnboarding(false);
    toast({
      title: "Welcome to Promptheos!",
      description: "Ready to create amazing designs? Let's start!",
    });
  };

  const handleOnboardingSkip = () => {
    if (user) {
      localStorage.setItem(`promptheos_onboarding_${user.id}`, 'skipped');
    } else {
      localStorage.setItem('promptheos_guest_onboarding', 'skipped');
    }
    setShowOnboarding(false);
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
        {isGenerating ? (
          <LoadingState />
        ) : currentStep === 'brief' ? (
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="text-center">
              <h2 className="text-4xl font-bold text-promptheos-charcoal mb-6">
                Create Your Design ✨
              </h2>
              <p className="text-xl text-promptheos-muted-blue mb-8">
                Choose how you want to create your design
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* AI Creative Brief Option */}
              <Card className="marble-texture border-promptheos-gold/20 p-6 hover:border-promptheos-gold/40 transition-colors cursor-pointer">
                <CardHeader>
                  <CardTitle className="text-2xl text-promptheos-charcoal mb-4">
                    🤖 AI Creative Brief
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-promptheos-muted-blue mb-6">
                    Describe your vision and let AI create your design with images, styles, and prompts
                  </p>
                  <CreativeBriefBuilder 
                    onBriefComplete={handleCreativeBriefSubmit}
                    initialPrompt={location.state?.prompt || ''}
                  />
                </CardContent>
              </Card>

              {/* Visual Canvas Editor Option */}
              <Card className="marble-texture border-promptheos-gold/20 p-6 hover:border-promptheos-gold/40 transition-colors">
                <CardHeader>
                  <CardTitle className="text-2xl text-promptheos-charcoal mb-4">
                    🎨 Visual Canvas Editor
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-promptheos-muted-blue mb-6">
                    Design directly on the t-shirt with drag-and-drop tools, text, and image uploads
                  </p>
                  <Button 
                    onClick={() => setShowVisualEditor(true)}
                    className="w-full gold-gradient hover:gold-glow text-promptheos-charcoal px-6 py-3 font-semibold"
                  >
                    Open Canvas Editor
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : showVisualEditor ? (
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-4xl font-bold text-promptheos-charcoal mb-4">
                Visual Design Canvas 🎨
              </h2>
              <p className="text-xl text-promptheos-muted-blue">
                Create your design with professional drag-and-drop tools
              </p>
            </div>

            <FabricCanvasErrorBoundary>
              <VisualCanvasEditor
                initialDesignUrl={designResult?.asset_url}
                onDesignChange={handleCanvasDesignChange}
                onExport={handleCanvasExport}
              />
            </FabricCanvasErrorBoundary>

            <div className="mt-8 text-center">
              <div className="flex gap-4 justify-center">
                <Button 
                  onClick={() => setShowVisualEditor(false)}
                  variant="outline"
                  size="lg"
                  className="border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10"
                >
                  Back to Options
                </Button>
                {designResult && (
                  <Button 
                    onClick={() => setCurrentStep('design')}
                    size="lg"
                    className="gold-gradient hover:gold-glow text-promptheos-charcoal px-8 py-3 font-semibold"
                  >
                    Continue with Design
                  </Button>
                )}
              </div>
            </div>
          </div>
        ) : currentStep === 'design' && designResult ? (
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="text-center">
              <h2 className="text-4xl font-bold text-promptheos-charcoal mb-6">
                Multi-Modal Design Created! 🎨
              </h2>
              <Card className="marble-texture border-promptheos-gold/20 p-8">
                <img 
                  src={designResult.asset_url} 
                  alt="Generated design"
                  className="max-w-md mx-auto rounded-xl shadow-lg ring-2 ring-promptheos-gold/20"
                />
              </Card>
            </div>
            
            <Card className="marble-texture border-promptheos-gold/20">
              <CardHeader>
                <CardTitle className="text-promptheos-charcoal">Design Analysis</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold text-promptheos-charcoal mb-2">Original Vision:</h4>
                  <p className="text-promptheos-muted-blue italic">"{designResult.original_prompt}"</p>
                </div>
                
                <div>
                  <h4 className="font-semibold text-promptheos-charcoal mb-2">AI Enhanced Prompt:</h4>
                  <p className="text-promptheos-muted-blue text-sm">"{designResult.enhanced_prompt}"</p>
                </div>
                
                {designResult.analysis.applied_styles.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-promptheos-charcoal mb-2">Applied Styles:</h4>
                    <div className="flex flex-wrap gap-2">
                      {designResult.analysis.applied_styles.map(style => (
                        <span key={style} className="px-2 py-1 bg-promptheos-gold/20 text-promptheos-charcoal rounded text-sm">
                          {style}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {designResult.analysis.color_palette.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-promptheos-charcoal mb-2">Color Palette:</h4>
                    <div className="flex gap-2">
                      {designResult.analysis.color_palette.map((color, index) => (
                        <div 
                          key={index}
                          className="w-8 h-8 rounded border border-promptheos-gold/20"
                          style={{ backgroundColor: color }}
                          title={color}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <div className="text-center">
              <h3 className="text-2xl font-bold text-promptheos-charcoal mb-6">Choose Your Product</h3>
              <ProductCatalog 
                onProductSelect={handleProductSelect}
                selectedProduct={selectedProduct}
              />
            </div>
            
            <div className="flex gap-6 justify-center">
              <Button 
                onClick={() => setCurrentStep('brief')}
                variant="outline"
                size="lg"
                className="border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10 px-8 py-3"
              >
                New Creative Brief
              </Button>
              {selectedProduct && (
                <Button 
                  onClick={() => setCurrentStep('product')}
                  size="lg"
                  className="gold-gradient hover:gold-glow text-promptheos-charcoal px-8 py-3 font-semibold"
                >
                  Create Mockup
                </Button>
              )}
            </div>
          </div>
        ) : currentStep === 'product' && designResult && selectedProduct ? (
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-4xl font-bold text-promptheos-charcoal mb-4">Create Product Mockup</h2>
              <p className="text-xl text-promptheos-muted-blue">See your design on the selected product</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card className="marble-texture border-promptheos-gold/20">
                <CardHeader>
                  <CardTitle className="text-promptheos-charcoal">Your Design</CardTitle>
                </CardHeader>
                <CardContent>
                  <img 
                    src={designResult.asset_url} 
                    alt="Generated design"
                    className="w-full max-w-sm mx-auto rounded-lg shadow-lg"
                  />
                  <div className="mt-4 text-center">
                    <p className="text-sm text-promptheos-muted-blue italic">
                      "{designResult.original_prompt}"
                    </p>
                  </div>
                </CardContent>
              </Card>

              <MockupGenerator
                designUrl={designResult.asset_url}
                productImage={selectedProduct.images[0]?.src || 'https://via.placeholder.com/400x400?text=Product'}
                productTitle={selectedProduct.title}
                onMockupGenerated={handleMockupGenerated}
              />
            </div>

            <div className="mt-8 text-center">
              <div className="flex gap-4 justify-center">
                <Button 
                  onClick={() => setCurrentStep('design')}
                  variant="outline"
                  size="lg"
                  className="border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10"
                >
                  Back to Design
                </Button>
                {mockupUrl && (
                  <Button 
                    onClick={handleProceedToPurchase}
                    size="lg"
                    className="gold-gradient hover:gold-glow text-promptheos-charcoal px-8 py-3 font-semibold"
                  >
                    Proceed to Order
                  </Button>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
      
      {showOnboarding && (
        <SimpleTooltip
          onDismiss={handleOnboardingComplete}
          onSkip={handleOnboardingSkip}
        />
      )}
      
      {!isGenerating && (
        <StickyPurchaseButton
          price={selectedProduct?.base_price || 19.99}
          onPurchase={designResult && selectedProduct ? handleProceedToPurchase : () => {}}
          disabled={!designResult || !selectedProduct}
          loading={isGenerating}
          variant={designResult && selectedProduct ? 'purchase' : 'generate'}
        />
      )}
    </div>
  );
};

export default Design;

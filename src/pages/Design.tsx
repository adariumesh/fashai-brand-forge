import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { LoadingState } from '@/components/design/LoadingState';
import { SimpleTooltip } from '@/components/design/SimpleTooltip';
import { StickyPurchaseButton } from '@/components/mobile/StickyPurchaseButton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

// Import enhanced navigation components
import { NavigationBreadcrumb, CurrentStepHeader } from '@/components/navigation/NavigationBreadcrumb';
import { FlowProgressIndicator } from '@/components/navigation/FlowProgressIndicator';
import { useDesignNavigation } from '@/hooks/useDesignNavigation';

// Import modular sections
import { SimplePromptForm } from '@/components/design/SimplePromptForm';
import { CreativeBriefSection } from '@/components/design/CreativeBriefSection';
import { ProductSelectionSection } from '@/components/design/ProductSelectionSection';
import { MockupSection } from '@/components/design/MockupSection';
import { DesignPreviewRefine } from '@/components/design/DesignPreviewRefine';
import { LoadingFallback } from '@/components/ui/LoadingFallback';
import { Suspense } from 'react';

// Lazy load heavy canvas components
const CanvasEditorSection = React.lazy(() => import('@/components/design/CanvasEditorSection').then(module => ({ default: module.CanvasEditorSection })));

// Import services
import { multiModalAI, MultiModalResponse } from '@/lib/multiModalAI';
import { CreativeBrief } from '@/components/creative/CreativeBriefBuilder';
import { logger } from '@/utils/logger';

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

type DesignStep = 'brief' | 'design' | 'refine' | 'product' | 'mockup';
type CreationMode = 'ai-brief' | 'visual-canvas';

const Design = () => {
  // Core state
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Design workflow state
  const [currentStep, setCurrentStep] = useState<DesignStep>('brief');
  const [creationMode, setCreationMode] = useState<CreationMode | null>(null);
  const [designResult, setDesignResult] = useState<MultiModalResponse | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [mockupUrl, setMockupUrl] = useState<string>('');
  
  // Canvas-specific state
  const [canvasDesignData, setCanvasDesignData] = useState<string>('');
  
  // UI state
  const [showOnboarding, setShowOnboarding] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  // Enhanced navigation system
  const { state: navState, actions: navActions, progress, getSmartSuggestions } = useDesignNavigation({
    enableAutoSave: true,
    enableAnalytics: true,
    onStepChange: (step) => {
      logger.info('📍 Navigation step changed:', step);
    }
  });

  // Authentication and onboarding setup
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
  }, []);

  // Event handlers
  const handleCreativeBriefSubmit = async (brief: CreativeBrief) => {
    setIsGenerating(true);
    setDesignResult(null);
    
    try {
      logger.info('🎨 Processing creative brief:', brief);
      
      const imageFiles = brief.uploadedImages.map(img => img.file);
      
      const result = await multiModalAI.processCreativeBrief({
        textPrompt: brief.textPrompt,
        images: imageFiles,
        styleModifiers: brief.selectedStyles,
        colorMood: brief.colorMood,
        creativeCombination: brief.creativeCombination
      });
      
      setDesignResult(result);
      setCurrentStep('refine');
      setCreationMode('ai-brief');
      
      // Update navigation context
      navActions.completeDesign({
        assetUrl: result.asset_url,
        prompt: result.original_prompt,
        designId: result.design_id
      });
      
      toast({
        title: "Design Created! 🎉",
        description: "Your multi-modal design is ready for customization.",
      });
      
    } catch (error) {
      console.error('Error processing creative brief:', error);
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      
      // Check if this is a "stock image" fallback scenario
      if (errorMessage.includes('stock image') || errorMessage.includes('temporarily unavailable')) {
        // Generate a fallback design using stock image
        const fallbackDesignResult: MultiModalResponse = {
          success: true,
          design_id: `fallback-${Date.now()}`,
          asset_url: `https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=512&h=512&fit=crop&q=80&txt=${encodeURIComponent(brief.textPrompt)}`,
          original_prompt: brief.textPrompt,
          enhanced_prompt: `${brief.textPrompt} (stock image fallback)`,
          analysis: {
            detected_elements: ['stock_image'],
            applied_styles: brief.selectedStyles || [],
            color_palette: [],
            composition_notes: 'Using stock image while AI service is unavailable'
          },
          processing_info: {
            ai_service: 'stock-fallback',
            processing_time_ms: 1000
          }
        };
        
        setDesignResult(fallbackDesignResult);
        setCurrentStep('design');
        setCreationMode('ai-brief');
        
        toast({
          title: "Design Created! 📸",
          description: "AI service is busy, so we used a stock image. You can still customize it!",
          variant: "default",
        });
      } else {
        toast({
          title: "Creation Failed",
          description: errorMessage,
          variant: "destructive",
          action: (
            <Button
              onClick={() => {
                // Retry with simpler prompt
                const simplifiedBrief = {
                  ...brief,
                  textPrompt: brief.textPrompt.split(' ').slice(0, 5).join(' ') // Take first 5 words
                };
                handleCreativeBriefSubmit(simplifiedBrief);
              }}
              size="sm"
              variant="outline"
            >
              Try Simpler
            </Button>
          ),
        });
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCanvasEditorSelect = () => {
    setCreationMode('visual-canvas');
    setCurrentStep('design');
  };

  const handleCanvasDesignChange = (designData: string) => {
    setCanvasDesignData(designData);
  };

  const handleCanvasExport = (exportUrl: string) => {
    // Create a mock design result for canvas exports
    const mockDesignResult: MultiModalResponse = {
      success: true,
      design_id: `canvas-${Date.now()}`,
      asset_url: exportUrl,
      original_prompt: 'Visual Canvas Design',
      enhanced_prompt: 'Custom design created with visual canvas editor',
      analysis: {
        detected_elements: ['canvas_design'],
        applied_styles: ['custom'],
        color_palette: [],
        composition_notes: 'Canvas-based design composition'
      },
      processing_info: {
        ai_service: 'visual-canvas',
        processing_time_ms: 0
      }
    };

    setDesignResult(mockDesignResult);
    setCurrentStep('product');
    
    toast({
      title: "Canvas Design Ready! 🎨",
      description: "Your visual design is ready for product placement.",
    });
  };

  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product);
    setCurrentStep('product');
  };

  const handleMockupGenerated = (url: string) => {
    setMockupUrl(url);
    setCurrentStep('mockup');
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

  const handleContinueFromRefine = () => {
    navigate('/catalog', {
      state: {
        designId: designResult?.design_id,
        assetUrl: designResult?.asset_url,
        prompt: designResult?.original_prompt
      }
    });
  };

  const handleRegenerateFromRefine = () => {
    setCurrentStep('brief');
    setDesignResult(null);
    setCreationMode(null);
  };

  // Navigation handlers
  const handleBackToBrief = () => {
    setCurrentStep('brief');
    setCreationMode(null);
    setDesignResult(null);
  };

  const handleBackToDesign = () => {
    setCurrentStep('design');
  };

  const handleBackToProduct = () => {
    setCurrentStep('product');
  };

  // Onboarding handlers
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
      
      {/* Enhanced Navigation */}
      <div className="border-b border-promptheos-gold/20 bg-white/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-3">
          <NavigationBreadcrumb showBackButton={true} showHomeButton={true} />
        </div>
      </div>
      
      <div className="container mx-auto px-4 py-12">
        {/* Progress and Step Header */}
        <div className="max-w-6xl mx-auto mb-8">
          <CurrentStepHeader showProgress={true} showDescription={true} />
          
          {/* Smart Suggestions */}
          {getSmartSuggestions().length > 0 && (
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h3 className="text-sm font-semibold text-blue-800 mb-2">💡 Suggested Next Steps:</h3>
              <div className="flex flex-wrap gap-2">
                {getSmartSuggestions().slice(0, 3).map((suggestion, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (suggestion.action === 'startAIBrief') navActions.startAIBrief();
                      else if (suggestion.action === 'startCanvas') navActions.startCanvas();
                      else if (suggestion.action === 'proceedToPlacement') navActions.proceedToPlacement();
                      else if (suggestion.action === 'proceedToCheckout') navActions.proceedToCheckout();
                    }}
                    className="border-blue-300 text-blue-700 hover:bg-blue-100"
                  >
                    {suggestion.title}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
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
                  <CreativeBriefSection
                    onBriefComplete={handleCreativeBriefSubmit}
                    initialPrompt={location.state?.prompt || ''}
                    isGenerating={isGenerating}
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
                    onClick={handleCanvasEditorSelect}
                    className="w-full gold-gradient hover:gold-glow text-promptheos-charcoal px-6 py-3 font-semibold"
                  >
                    Open Canvas Editor
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : currentStep === 'refine' && designResult ? (
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-promptheos-charcoal mb-4">
                Perfect Your Design ✨
              </h1>
              <p className="text-xl text-promptheos-muted-blue">
                Review your design on different backgrounds before selecting products
              </p>
            </div>
            <DesignPreviewRefine
              assetUrl={designResult.asset_url}
              prompt={designResult.original_prompt}
              onContinue={handleContinueFromRefine}
              onRegenerate={handleRegenerateFromRefine}
            />
          </div>
        ) : currentStep === 'design' && creationMode === 'visual-canvas' ? (
          <Suspense fallback={<LoadingFallback message="Loading canvas editor..." />}>
            <CanvasEditorSection
              designResult={designResult}
              onDesignChange={handleCanvasDesignChange}
              onExport={handleCanvasExport}
              onBack={handleBackToBrief}
              onContinue={() => setCurrentStep('product')}
              showContinueButton={!!designResult}
            />
          </Suspense>
        ) : currentStep === 'design' && designResult ? (
          <ProductSelectionSection
            designResult={designResult}
            selectedProduct={selectedProduct}
            onProductSelect={handleProductSelect}
            onNewBrief={handleBackToBrief}
            onCreateMockup={() => setCurrentStep('product')}
          />
        ) : currentStep === 'product' && designResult && selectedProduct ? (
          <MockupSection
            designResult={designResult}
            selectedProduct={selectedProduct}
            mockupUrl={mockupUrl}
            onMockupGenerated={handleMockupGenerated}
            onBackToDesign={handleBackToDesign}
            onProceedToOrder={handleProceedToPurchase}
          />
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
      
      {/* Floating Progress Indicator for Mobile */}
      <div className="fixed bottom-20 right-4 z-40 md:hidden">
        <FlowProgressIndicator variant="compact" className="max-w-xs" />
      </div>
    </div>
  );
};

export default Design;


// Ultra-Simple Phase 1 Design Flow - Streamlined & Clean
// AI → Canvas → Export (No complexity, maximum conversion focus)

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Sparkles, 
  Download, 
  RefreshCw, 
  Palette,
  Shirt,
  ShoppingCart,
  CheckCircle,
  Clock,
  Zap,
  Crown
} from 'lucide-react';
import { SimplePromptForm } from './SimplePromptForm';
import { PrintifyStyleCanvas } from '@/components/canvas/PrintifyStyleCanvas';
import { printifyService } from '@/services/printifyService';
import { toast } from 'sonner';
import { logger } from '@/utils/logger';

// Phase 1 Critical: Single journey state machine
type Phase1Step = 'prompt' | 'design' | 'canvas' | 'export';

interface AIGenerationResult {
  imageUrl: string;
  prompt: string;
  enhancedPrompt?: string;
  confidence?: number;
  style?: string;
}

interface Design {
  id: string;
  imageUrl: string;
  prompt: string;
  enhancedPrompt?: string;
  style?: string;
}

export const UnifiedPhase1Flow = () => {
  const [currentStep, setCurrentStep] = useState<Phase1Step>('prompt');
  const [aiResult, setAiResult] = useState<AIGenerationResult | null>(null);
  const [canvasUrl, setCanvasUrl] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [generationAttempts, setGenerationAttempts] = useState(0);

  // Phase 1 Critical: Streamlined AI generation handler
  const handleAIGeneration = useCallback(async (prompt: string, imageUrl?: string) => {
    if (!imageUrl) {
      logger.error('Phase 1: No image URL provided from AI generation');
      toast.error('Generation failed - no image received');
      return;
    }

    console.log('🎯 Phase 1 AI Generation Success:', {
      prompt,
      imageUrl,
      step: 'design',
      attempts: generationAttempts + 1
    });

    const result: AIGenerationResult = {
      imageUrl,
      prompt,
      enhancedPrompt: prompt,
      confidence: 0.9,
      style: 'digital-art'
    };

    setAiResult(result);
    setCurrentStep('design');
    setGenerationAttempts(prev => prev + 1);
    
    // Phase 1 Analytics
    logger.info('Phase 1: User generated design', {
      prompt: prompt.substring(0, 50),
      hasImage: !!imageUrl,
      attempt: generationAttempts + 1
    });
  }, [generationAttempts]);

  // Phase 1 Critical: Handle retry generation
  const handleRetryGeneration = useCallback(() => {
    console.log('🔄 Phase 1 Retry Generation');
    setAiResult(null);
    setCanvasUrl('');
    setCurrentStep('prompt');
    setGenerationAttempts(prev => prev + 1);
  }, []);

  // Phase 1 Critical: Move to canvas step
  const handleProceedToCanvas = useCallback(() => {
    if (!aiResult) {
      toast.error('No design available for canvas');
      return;
    }

    console.log('🎨 Phase 1 Moving to Canvas:', {
      imageUrl: aiResult.imageUrl,  
      step: 'canvas'
    });

    setCurrentStep('canvas');
    
    logger.info('Phase 1: User proceeded to canvas', {
      hasDesign: !!aiResult,
      imageUrl: aiResult.imageUrl.substring(0, 50)
    });
  }, [aiResult]);

  // Phase 1 Critical: Handle canvas export
  const handleCanvasExport = useCallback(async (exportedUrl: string) => {
    console.log('📤 Phase 1 Canvas Export:', {
      exportedUrl,
      step: 'export'
    });

    setCanvasUrl(exportedUrl);
    setCurrentStep('export');
    toast.success('Design exported successfully!');
    
    logger.info('Phase 1: User exported design', {
      hasExport: !!exportedUrl,
      finalStep: true
    });
  }, []);

  // Phase 1 Critical: Handle purchase flow
  const handlePurchase = useCallback(async () => {
    if (!canvasUrl) {
      toast.error('No design ready for purchase');
      return;
    }

    setIsProcessing(true);
    try {
      console.log('🛒 Phase 1 Purchase Flow Started:', {
        canvasUrl,
        step: 'purchase'
      });

      // Phase 1: Redirect to streamlined checkout
      window.location.href = `/checkout?design=${encodeURIComponent(canvasUrl)}`;
      
      logger.info('Phase 1: User initiated purchase', {
        hasDesign: !!canvasUrl,
        conversionStep: 'purchase'
      });

    } catch (error) {
      console.error('❌ Phase 1 Purchase Error:', error);
      toast.error('Purchase failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [canvasUrl]);

  // Phase 1 Critical: Render current step
  const renderCurrentStep = () => {
    switch (currentStep) {
      case 'prompt':
        return (
          <div className="space-y-8">
            <div className="text-center">
              <Badge className="mb-4 bg-promptheos-gold/20 text-promptheos-charcoal">
                <Sparkles className="w-4 h-4 mr-2" />
                Step 1: Describe Your Design
              </Badge>
              <h2 className="text-3xl font-bold text-promptheos-charcoal mb-2">
                What do you want on your t-shirt?
              </h2>
              <p className="text-promptheos-muted-blue">
                Describe your idea and our AI will create it in seconds
              </p>
            </div>
            
            <SimplePromptForm 
              onSubmit={handleAIGeneration}
              showSuccessFlow={false}
            />
          </div>
        );

      case 'design':
        return (
          <div className="space-y-8">
            <div className="text-center">
              <Badge className="mb-4 bg-green-500/20 text-green-700">
                <CheckCircle className="w-4 h-4 mr-2" />
                Step 2: Your Design is Ready!
              </Badge>
              <h2 className="text-3xl font-bold text-promptheos-charcoal mb-2">
                Beautiful Design Created
              </h2>
              <p className="text-promptheos-muted-blue">
                Perfect! Now let's customize it for your t-shirt
              </p>
            </div>

            <Card className="max-w-2xl mx-auto">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="w-5 h-5 text-promptheos-gold" />
                  Generated Design
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {aiResult && (
                  <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg overflow-hidden">
                    <img 
                      src={aiResult.imageUrl} 
                      alt={aiResult.prompt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                
                <div className="flex gap-4">
                  <Button 
                    onClick={handleProceedToCanvas}
                    size="lg"
                    className="flex-1 gold-gradient text-promptheos-charcoal hover:gold-glow"
                  >
                    <Shirt className="w-5 h-5 mr-2" />
                    Customize on T-Shirt
                  </Button>
                  
                  <Button 
                    onClick={handleRetryGeneration}
                    variant="outline"
                    size="lg"
                    className="border-promptheos-gold/30"
                  >
                    <RefreshCw className="w-5 h-5 mr-2" />
                    Try Again
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 'canvas':
        return (
          <div className="space-y-8">
            <div className="text-center">
              <Badge className="mb-4 bg-blue-500/20 text-blue-700">
                <Shirt className="w-4 h-4 mr-2" />
                Step 3: Position Your Design
              </Badge>
              <h2 className="text-3xl font-bold text-promptheos-charcoal mb-2">
                Customize Your T-Shirt
              </h2>
              <p className="text-promptheos-muted-blue">
                Position and resize your design exactly how you want it
              </p>
            </div>

            {aiResult && (
              <PrintifyStyleCanvas 
                design={{
                  id: 'current-design',
                  imageUrl: aiResult.imageUrl,
                  prompt: aiResult.prompt,
                  enhancedPrompt: aiResult.enhancedPrompt,
                  style: aiResult.style
                }}
                onExport={handleCanvasExport}
                onBack={() => setCurrentStep('design')}
              />
            )}
          </div>
        );

      case 'export':
        return (
          <div className="space-y-8">
            <div className="text-center">
              <Badge className="mb-4 bg-purple-500/20 text-purple-700">
                <Crown className="w-4 h-4 mr-2" />
                Step 4: Ready to Purchase!
              </Badge>
              <h2 className="text-3xl font-bold text-promptheos-charcoal mb-2">
                Your Design is Perfect
              </h2>
              <p className="text-promptheos-muted-blue">
                Complete your order in just a few clicks
              </p>
            </div>

            <Card className="max-w-2xl mx-auto">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  Final Design Preview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {canvasUrl && (
                  <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg overflow-hidden">
                    <img 
                      src={canvasUrl} 
                      alt="Final design"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                
                <div className="space-y-4">
                  <Button 
                    onClick={handlePurchase}
                    disabled={isProcessing}
                    size="lg"
                    className="w-full gold-gradient text-promptheos-charcoal hover:gold-glow text-lg py-4"
                  >
                    {isProcessing ? (
                      <>
                        <Clock className="w-5 h-5 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="w-5 h-5 mr-2" />
                        Buy Now - $24.99
                      </>
                    )}
                  </Button>
                  
                  <div className="flex gap-4">
                    <Button 
                      onClick={() => setCurrentStep('canvas')}
                      variant="outline"
                      size="lg"
                      className="flex-1 border-promptheos-gold/30"
                    >
                      Back to Canvas
                    </Button>
                    
                    <Button 
                      onClick={handleRetryGeneration}
                      variant="outline"
                      size="lg"
                      className="flex-1 border-promptheos-gold/30"
                    >
                      <Zap className="w-5 h-5 mr-2" />
                      New Design
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Phase 1 Progress Header */}
        <div className="mb-12">
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center space-x-4">
              {['prompt', 'design', 'canvas', 'export'].map((step, index) => (
                <div key={step} className="flex items-center">
                  <div className={`
                    w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold
                    ${currentStep === step 
                      ? 'bg-promptheos-gold text-promptheos-charcoal' 
                      : (['prompt', 'design', 'canvas', 'export'].indexOf(currentStep) > index
                        ? 'bg-green-500 text-white'
                        : 'bg-gray-200 text-gray-600'
                      )
                    }
                  `}>
                    {index + 1}
                  </div>
                  {index < 3 && (
                    <div className={`
                      w-12 h-1 mx-2
                      ${['prompt', 'design', 'canvas', 'export'].indexOf(currentStep) > index
                        ? 'bg-green-500'
                        : 'bg-gray-200'
                      }
                    `} />
                  )}
                </div>
              ))}
            </div>
          </div>
          
          <div className="text-center">
            <h1 className="text-4xl font-bold text-promptheos-charcoal mb-2">
              Create Your Perfect T-Shirt
            </h1>
            <p className="text-xl text-promptheos-muted-blue">
              From idea to purchase in under 2 minutes
            </p>
          </div>
        </div>

        {/* Current Step Content */}
        {renderCurrentStep()}
      </div>
    </div>
  );
};

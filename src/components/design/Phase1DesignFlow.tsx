
import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Download, RefreshCw, Shirt, CheckCircle } from 'lucide-react';
import { SimplePromptForm } from './SimplePromptForm';
import { DesignInsights } from './DesignInsights';
import { PrintifyStyleCanvas } from '@/components/canvas/PrintifyStyleCanvas';
import { toast } from 'sonner';
import { logger } from '@/utils/logger';

type FlowStep = 'prompt' | 'generating' | 'design' | 'canvas' | 'complete';

interface GeneratedDesign {
  imageUrl: string;
  prompt: string;
  enhancedPrompt: string;
  analysis: {
    detected_style?: string;
    detected_category?: string;
    detected_mood?: string;
    detected_colors?: string[];
    suggestions?: string[];
  };
}

export const Phase1DesignFlow = () => {
  const [currentStep, setCurrentStep] = useState<FlowStep>('prompt');
  const [generatedDesign, setGeneratedDesign] = useState<GeneratedDesign | null>(null);
  const [canvasUrl, setCanvasUrl] = useState<string>('');

  const handleAIGeneration = useCallback(async (prompt: string, imageUrl?: string) => {
    if (!imageUrl) {
      toast.error('Generation failed - no image received');
      return;
    }

    console.log('🎯 Phase 1 AI Generation Success:', { prompt, imageUrl });

    // Create simple design data
    const design: GeneratedDesign = {
      imageUrl,
      prompt,
      enhancedPrompt: prompt,
      analysis: {
        detected_style: 'digital-art',
        detected_category: 't-shirt',
        detected_mood: 'creative',
        detected_colors: ['vibrant'],
        suggestions: ['Great prompt! Ready for t-shirt printing.']
      }
    };

    setGeneratedDesign(design);
    setCurrentStep('design');
    
    logger.info('Phase 1: User generated design', {
      prompt: prompt.substring(0, 50),
      hasImage: !!imageUrl
    });
  }, []);

  const handleRetryGeneration = useCallback(() => {
    setGeneratedDesign(null);
    setCanvasUrl('');
    setCurrentStep('prompt');
  }, []);

  const handleProceedToCanvas = useCallback(() => {
    if (!generatedDesign) return;
    setCurrentStep('canvas');
  }, [generatedDesign]);

  const handleCanvasExport = useCallback(async (exportedUrl: string) => {
    setCanvasUrl(exportedUrl);
    setCurrentStep('complete');
    toast.success('Design exported successfully!');
  }, []);

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 'prompt':
        return (
          <div className="space-y-8">
            <div className="text-center">
              <Badge className="mb-4 bg-promptheos-gold/20 text-promptheos-charcoal">
                <Sparkles className="w-4 h-4 mr-2" />
                Create Your Design
              </Badge>
              <h2 className="text-3xl font-bold text-promptheos-charcoal mb-2">
                What would you like on your t-shirt?
              </h2>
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
                Design Created!
              </Badge>
              <h2 className="text-3xl font-bold text-promptheos-charcoal mb-2">
                Your Design is Ready
              </h2>
            </div>

            <div className="grid lg:grid-cols-2 gap-8">
              <Card>
                <CardHeader>
                  <CardTitle>Generated Design</CardTitle>
                </CardHeader>
                <CardContent>
                  {generatedDesign && (
                    <div className="space-y-4">
                      <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg overflow-hidden">
                        <img 
                          src={generatedDesign.imageUrl} 
                          alt={generatedDesign.prompt}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      
                      <div className="flex gap-4">
                        <Button 
                          onClick={handleProceedToCanvas}
                          size="lg"
                          className="flex-1 gold-gradient text-promptheos-charcoal"
                        >
                          <Shirt className="w-5 h-5 mr-2" />
                          Customize T-Shirt
                        </Button>
                        
                        <Button 
                          onClick={handleRetryGeneration}
                          variant="outline"
                          size="lg"
                        >
                          <RefreshCw className="w-5 h-5 mr-2" />
                          Try Again
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {generatedDesign && (
                <DesignInsights
                  analysis={generatedDesign.analysis}
                  originalPrompt={generatedDesign.prompt}
                  enhancedPrompt={generatedDesign.enhancedPrompt}
                />
              )}
            </div>
          </div>
        );

      case 'canvas':
        return (
          <div className="space-y-8">
            <div className="text-center">
              <Badge className="mb-4 bg-blue-500/20 text-blue-700">
                <Shirt className="w-4 h-4 mr-2" />
                Customize Your T-Shirt
              </Badge>
              <h2 className="text-3xl font-bold text-promptheos-charcoal mb-2">
                Position Your Design
              </h2>
            </div>

            {generatedDesign && (
              <PrintifyStyleCanvas 
                design={{
                  imageUrl: generatedDesign.imageUrl,
                  prompt: generatedDesign.prompt,
                  enhancedPrompt: generatedDesign.enhancedPrompt
                }}
                onExport={handleCanvasExport}
                onBack={() => setCurrentStep('design')}
              />
            )}
          </div>
        );

      case 'complete':
        return (
          <div className="space-y-8">
            <div className="text-center">
              <Badge className="mb-4 bg-purple-500/20 text-purple-700">
                <CheckCircle className="w-4 h-4 mr-2" />
                Design Complete!
              </Badge>
              <h2 className="text-3xl font-bold text-promptheos-charcoal mb-2">
                Ready to Order
              </h2>
            </div>

            <Card className="max-w-2xl mx-auto">
              <CardContent className="p-6">
                {canvasUrl && (
                  <div className="space-y-6">
                    <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg overflow-hidden">
                      <img 
                        src={canvasUrl} 
                        alt="Final design"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    
                    <div className="flex gap-4">
                      <Button 
                        size="lg"
                        className="flex-1 gold-gradient text-promptheos-charcoal"
                      >
                        <Download className="w-5 h-5 mr-2" />
                        Order T-Shirt - $24.99
                      </Button>
                      
                      <Button 
                        onClick={handleRetryGeneration}
                        variant="outline"
                        size="lg"
                      >
                        New Design
                      </Button>
                    </div>
                  </div>
                )}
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
        <div className="mb-12 text-center">
          <h1 className="text-4xl font-bold text-promptheos-charcoal mb-2">
            Create Your Perfect T-Shirt
          </h1>
          <p className="text-xl text-promptheos-muted-blue">
            Simple, fast, and beautiful
          </p>
        </div>

        {renderCurrentStep()}
      </div>
    </div>
  );
};

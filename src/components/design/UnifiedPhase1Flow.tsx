// Ultra-Simple Phase 1 Design Flow - Streamlined & Clean
// AI → Canvas → Export (No complexity, maximum conversion focus)

import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Sparkles, 
  ArrowLeft, 
  Download, 
  RefreshCw, 
  Palette,
  CheckCircle,
  AlertCircle,
  Smartphone,
  Monitor
} from 'lucide-react';
import { toast } from 'sonner';
import { 
  usePhase1WorkflowStore, 
  selectCurrentStep, 
  selectTimings,
  selectIsMobile,
  validatePhase1Performance,
  type Phase1Step
} from '@/stores/phase1WorkflowStore';
import { optimizedOpenAIService } from '@/lib/optimizedOpenAIService';
import { PrintifyStyleCanvas } from '@/components/canvas/PrintifyStyleCanvas';
import { MobileOptimizedWrapper } from '@/components/mobile/MobileOptimizedWrapper';
import { MobileNavigationBar } from '@/components/mobile/MobileNavigationBar';
import { MobilePerformanceMonitor } from '@/components/mobile/MobilePerformanceMonitor';

// Phase 1: Ultra-simple product data
const PHASE1_PRODUCT = {
  name: 'Unisex Ultra Cotton T-Shirt',
  type: 'T-Shirt'
};

export const UnifiedPhase1Flow = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  // Store state
  const currentStep = usePhase1WorkflowStore(selectCurrentStep);
  const timings = usePhase1WorkflowStore(selectTimings);
  const isMobile = usePhase1WorkflowStore(selectIsMobile);
  
  const {
    prompt,
    aiResult,
    aiError,
    exportUrl,
    sessionId,
    actions
  } = usePhase1WorkflowStore();
  
  // Local state (simplified)
  const [localPrompt, setLocalPrompt] = useState(searchParams.get('prompt') || prompt);
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Mobile detection
  useEffect(() => {
    const checkMobile = () => {
      const isMobileDevice = window.innerWidth < 768 || 'ontouchstart' in window;
      const touchOptimized = 'ontouchstart' in window;
      actions.setMobileOptimization(isMobileDevice, touchOptimized);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [actions]);
  
  // Initialize from URL
  useEffect(() => {
    if (searchParams.get('prompt') && !aiResult) {
      const prompt = searchParams.get('prompt')!;
      handleStartWorkflow(prompt);
    }
  }, [searchParams, aiResult]);
  
  // AI Generation (ultra-simplified and stateless)
  const handleStartWorkflow = async (promptText: string) => {
    if (!promptText.trim()) {
      toast.error('Please enter a design prompt');
      return;
    }
    
    console.log('🎯 Starting generation with prompt:', promptText);
    setIsGenerating(true);
    
    // Clear any old results first
    actions.setAIResult(null);
    actions.setAIError(null);
    actions.startWorkflow(promptText, 'default');
    
    try {
      console.log('📡 Making API call with prompt:', promptText);
      const result = await optimizedOpenAIService.generateImage({
        prompt: promptText, // Use the actual input prompt
        aspectRatio: '1:1',
        quality: 'hd',
        userId: `user_${Date.now()}` // Force fresh user ID
      });
      
      if (result.success && result.imageUrl) {
        const aiResult = {
          imageUrl: result.imageUrl,
          revisedPrompt: result.revisedPrompt || promptText,
          generationTime: result.generationTime || 25000,
          cost: result.cost || 0.05,
          model: 'dall-e-3' as const
        };
        
        actions.setAIResult(aiResult);
      } else {
        actions.setAIError(result.error || 'AI generation failed');
        toast.error('Failed to generate image. Please try again.');
      }
      
    } catch (error) {
      actions.setAIError(error instanceof Error ? error.message : 'Unknown error');
      toast.error('Failed to generate image. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };
  
  // Reset workflow
  const handleReset = () => {
    actions.resetWorkflow();
    setLocalPrompt('');
    setIsGenerating(false);
  };
  
  // Performance status
  const PerformanceStatus = () => {
    const performance = validatePhase1Performance(timings);
    
    return (
      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center gap-2 mb-2">
          {performance.isValid ? (
            <CheckCircle className="w-4 h-4 text-green-600" />
          ) : (
            <AlertCircle className="w-4 h-4 text-orange-600" />
          )}
          <span className="text-sm font-medium">
            Phase 1 Performance {performance.isValid ? 'Compliant' : 'Issues Detected'}
          </span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
          <div className="flex justify-between">
            <span>AI Generation:</span>
            <span className={timings.promptToGeneration && timings.promptToGeneration > 30000 ? 'text-red-600' : 'text-green-600'}>
              {timings.promptToGeneration ? `${(timings.promptToGeneration / 1000).toFixed(1)}s` : '-'}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Total Time:</span>
            <span className={timings.totalWorkflow && timings.totalWorkflow > 180000 ? 'text-red-600' : 'text-green-600'}>
              {timings.totalWorkflow ? `${(timings.totalWorkflow / 1000).toFixed(1)}s` : '-'}
            </span>
          </div>
        </div>
        
        {!performance.isValid && (
          <div className="mt-2 text-xs text-orange-600">
            {performance.issues.map((issue, idx) => (
              <div key={idx}>• {issue}</div>
            ))}
          </div>
        )}
      </div>
    );
  };
  
  // Step indicator (simplified)
  const StepIndicator = () => {
    const steps: { key: Phase1Step; label: string; icon: any }[] = [
      { key: 'prompt', label: 'Generate', icon: Sparkles },
      { key: 'canvas', label: 'Canvas', icon: Palette },
      { key: 'complete', label: 'Complete', icon: CheckCircle }
    ];
    
    return (
      <div className="mb-8">
        <div className="flex items-center justify-between relative">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = currentStep === step.key;
            const isComplete = steps.findIndex(s => s.key === currentStep) > index;
            
            return (
              <div key={step.key} className="flex flex-col items-center relative z-10">
                <div className={`
                  w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors
                  ${isActive ? 'bg-blue-600 text-white border-blue-600' : 
                    isComplete ? 'bg-green-600 text-white border-green-600' : 
                    'bg-white text-gray-400 border-gray-300'}
                `}>
                  <Icon className="w-4 h-4" />
                </div>
                <span className={`mt-2 text-xs ${isActive ? 'text-blue-600 font-medium' : 'text-gray-500'}`}>
                  {step.label}
                </span>
              </div>
            );
          })}
          
          {/* Progress line */}
          <div className="absolute top-5 left-5 right-5 h-0.5 bg-gray-200 -z-10">
            <div 
              className="h-full bg-blue-600 transition-all duration-500"
              style={{ 
                width: `${(steps.findIndex(s => s.key === currentStep) / (steps.length - 1)) * 100}%` 
              }}
            />
          </div>
        </div>
      </div>
    );
  };
  
  // Mobile indicator
  const MobileIndicator = () => (
    <div className="flex items-center gap-2 text-xs text-gray-500 mb-4">
      {isMobile ? <Smartphone className="w-4 h-4" /> : <Monitor className="w-4 h-4" />}
      <span>Optimized for {isMobile ? 'Mobile' : 'Desktop'}</span>
      <Badge variant="outline" className="text-xs">
        Session: {sessionId.split('_')[1]}
      </Badge>
    </div>
  );
  
  return (
    <MobileOptimizedWrapper>
      <MobilePerformanceMonitor />
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4">
        <div className="max-w-4xl mx-auto">
          <MobileIndicator />
          {!isMobile && <StepIndicator />}
        
          {/* STEP 1: Ultra-Simple Generate (Input + Preview) */}
          {currentStep === 'prompt' && (
            <Card className="p-6 max-w-2xl mx-auto">
              <div className="text-center mb-6">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  Create Your Design
                </h1>
                <p className="text-gray-600">
                  Describe your vision and we'll create it instantly
                </p>
              </div>
              
              {/* Input Section */}
              <div className="space-y-4">
                <Input
                  value={localPrompt}
                  onChange={(e) => setLocalPrompt(e.target.value)}
                  placeholder="Describe your design idea... (e.g., 'cute cat logo')"
                  className="text-lg h-12"
                  disabled={isGenerating}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && localPrompt.trim() && !isGenerating) {
                      handleStartWorkflow(localPrompt);
                    }
                  }}
                />
                
                <Button 
                  onClick={() => {
                    console.log('🚀 Generating with prompt:', localPrompt);
                    actions.clearState(); // Clear any cached state
                    handleStartWorkflow(localPrompt);
                  }}
                  disabled={!localPrompt.trim() || isGenerating}
                  className="w-full h-12 text-lg"
                  size="lg"
                >
                  {isGenerating ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      Generate Design
                    </>
                  )}
                </Button>
              </div>

              {/* Preview Section - Shows after generation (fresh results only) */}
              {aiResult && !isGenerating && (
                <div className="mt-8 p-6 border-t border-gray-200">
                  <h3 className="text-lg font-semibold text-center mb-4">Your Generated Design</h3>
                  
                  <div className="max-w-sm mx-auto">
                    <img 
                      src={aiResult.imageUrl} 
                      alt="Generated design"
                      className="w-full rounded-lg shadow-lg"
                    />
                    
                    <div className="mt-3 text-center">
                      <p className="text-sm text-gray-600">
                        "{aiResult.revisedPrompt}"
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Generated in {(aiResult.generationTime / 1000).toFixed(1)}s
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-4 justify-center mt-6">
                    <Button onClick={handleReset} variant="outline">
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Generate Again
                    </Button>
                    <Button onClick={() => actions.goToStep('canvas')}>
                      <Palette className="w-4 h-4 mr-2" />
                      Continue to Canvas
                    </Button>
                  </div>
                </div>
              )}

              {/* Error State */}
              {aiError && (
                <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-800">{aiError}</p>
                  <Button 
                    onClick={handleReset}
                    variant="outline" 
                    className="mt-2"
                  >
                    Try Again
                  </Button>
                </div>
              )}
            </Card>
          )}
          
          {/* STEP 2: Canvas Editor (PrintifyStyleCanvas as Primary) */}
          {currentStep === 'canvas' && (
            <div className="fixed inset-0 z-50 bg-white">
              <PrintifyStyleCanvas
                aiImageUrl={aiResult?.imageUrl || ''}
                onExport={(exportUrl) => {
                  actions.setExportUrl(exportUrl);
                  actions.goToStep('complete');
                  toast.success('Design exported successfully!');
                }}
                onBack={() => {
                  actions.goToStep('prompt');
                }}
              />
            </div>
          )}

          {/* STEP 3: Complete */}
          {currentStep === 'complete' && (
            <Card className="p-6">
              <div className="text-center space-y-4">
                <CheckCircle className="w-16 h-16 text-green-600 mx-auto" />
                <h2 className="text-2xl font-bold">Design Complete!</h2>
                <p className="text-gray-600">Your professional design is ready</p>
                
                {exportUrl && (
                  <div className="max-w-md mx-auto">
                    <img 
                      src={exportUrl} 
                      alt="Final design on product"
                      className="w-full rounded-lg shadow-lg"
                    />
                    <p className="text-sm text-gray-500 mt-2 text-center">
                      Your design on {PHASE1_PRODUCT.name}
                    </p>
                  </div>
                )}
                
                <div className="flex gap-4 justify-center">
                  <Button onClick={handleReset} variant="outline">
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Create Another
                  </Button>
                  <Button onClick={() => window.open(exportUrl || '', '_blank')}>
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            </Card>
          )}
          
          {/* Performance tracking (only show after first step) */}
          {(currentStep !== 'prompt') && <PerformanceStatus />}
          
          {/* Mobile Navigation Bar */}
          {isMobile && (
            <MobileNavigationBar
              onBack={() => {
                if (currentStep === 'canvas') actions.goToStep('prompt');
                if (currentStep === 'complete') actions.goToStep('canvas');
              }}
              onReset={handleReset}
              onExport={currentStep === 'canvas' || currentStep === 'complete' ? undefined : undefined}
              onHome={() => navigate('/')}
              showProgress={currentStep !== 'prompt'}
            />
          )}
        </div>
      </div>
    </MobileOptimizedWrapper>
  );
};
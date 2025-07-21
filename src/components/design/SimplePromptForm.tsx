import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Sparkles, Zap, Shuffle, AlertCircle, Clock, Wifi, WifiOff } from 'lucide-react';
import { InstantPreview } from './InstantPreview';
import { DesignSuccessFlow } from './DesignSuccessFlow';
import { openaiService } from '@/lib/openaiService';
import { advancedPromptEnhancer, type CommercialStyle } from '@/lib/advancedPromptEnhancer';
import { useAuth } from '@/hooks/useAuth';
import { designService } from '@/lib/designService';
import { toast } from 'sonner';

interface StyleOption {
  id: string;
  name: string;
  emoji: string;
  prompt: string;
}

const STYLE_OPTIONS: StyleOption[] = [
  { id: 'photorealistic', name: 'Photo', emoji: '📸', prompt: 'photorealistic, hyperdetailed' },
  { id: 'anime-pop', name: 'Anime', emoji: '🎌', prompt: 'anime style, vibrant pop art' },
  { id: 'street-art', name: 'Street', emoji: '🎨', prompt: 'urban street art, graffiti style' },
  { id: 'minimalist-luxury', name: 'Luxury', emoji: '✨', prompt: 'minimalist luxury design' },
  { id: 'vintage-retro', name: 'Retro', emoji: '📻', prompt: 'vintage retro style' },
  { id: 'cyberpunk-neon', name: 'Cyber', emoji: '💎', prompt: 'cyberpunk neon aesthetic' },
  { id: 'watercolor-artistic', name: 'Paint', emoji: '🖌️', prompt: 'watercolor artistic style' },
  { id: 'vector-clean', name: 'Vector', emoji: '📐', prompt: 'vector art, clean geometric' }
];

const SAMPLE_PROMPTS = [
  'Majestic dragon with fiery breath',
  'Cool cat with designer sunglasses', 
  'Sacred geometry mandala',
  'Mystical forest guardian',
  'Minimalist zen mountain',
  'Neon skull and roses',
  'Fierce lion street art',
  'Cosmic wolf howling at moon',
  'Vintage anchor nautical',
  'Japanese cherry blossom',
  'Electric guitar on fire',
  'Motivational quote typography'
];

interface SimplePromptFormProps {
  onSubmit: (prompt: string, imageUrl?: string) => void;
  initialPrompt?: string;
  showSuccessFlow?: boolean;
}

interface DesignData {
  prompt: string;
  enhancedPrompt: string;
  imageUrl: string;
  style: CommercialStyle;
  confidence: number;
  marketingTags: string[];
  id?: string;
}

export const SimplePromptForm = ({ onSubmit, initialPrompt = '', showSuccessFlow = false }: SimplePromptFormProps) => {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [selectedStyle, setSelectedStyle] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [usageStatus, setUsageStatus] = useState<any>(null);
  const [generatedDesign, setGeneratedDesign] = useState<DesignData | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [generationProgress, setGenerationProgress] = useState('');
  const { user } = useAuth();

  // Enhanced URL parameter handling
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const urlPrompt = urlParams.get('prompt');
    if (urlPrompt) {
      const decodedPrompt = decodeURIComponent(urlPrompt.replace(/\+/g, ' '));
      console.log('🔗 Loading prompt from URL:', {
        raw: urlPrompt,
        decoded: decodedPrompt,
        currentPrompt: prompt
      });
      setPrompt(decodedPrompt);
    }
  }, []);

  // Load usage status on mount
  useEffect(() => {
    const loadUsageStatus = async () => {
      if (user?.id && openaiService.isConfigured()) {
        try {
          const status = await openaiService.getUserUsageStatus(user.id);
          setUsageStatus(status);
        } catch (error) {
          console.error('Failed to load usage status:', error);
        }
      }
    };

    loadUsageStatus();
  }, [user?.id]);

  const handleSurpriseMe = () => {
    const randomPrompt = SAMPLE_PROMPTS[Math.floor(Math.random() * SAMPLE_PROMPTS.length)];
    const randomStyle = STYLE_OPTIONS[Math.floor(Math.random() * STYLE_OPTIONS.length)];
    setPrompt(randomPrompt);
    setSelectedStyle(randomStyle ? randomStyle.id : '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!prompt.trim()) {
      document.getElementById('simple-prompt-input')?.focus();
      return;
    }

    console.log('🎨 Starting ENHANCED prompt processing with timeout protection:', { 
      originalPrompt: prompt.trim(),
      selectedStyle,
      timestamp: new Date().toISOString(),
      userId: user?.id || 'anonymous'
    });

    setIsGenerating(true);
    setGenerationProgress('Preparing your design...');

    try {
      // Progress indicator
      setGenerationProgress('Enhancing your prompt with AI...');
      
      // Use advanced prompt enhancer for beautiful results
      const enhancementResult = await advancedPromptEnhancer.enhancePrompt({
        userPrompt: prompt.trim(),
        style: selectedStyle as CommercialStyle || 'digital-art',
        target: 'millennials',
        viralBoost: true,
        qualityLevel: 'premium'
      });

      console.log('✨ Prompt enhancement completed:', { 
        enhancedPrompt: enhancementResult.enhancedPrompt,
        confidenceScore: enhancementResult.confidenceScore,
        marketingTags: enhancementResult.marketingTags
      });
      
      setGenerationProgress('Generating your design with AI (this may take up to 60 seconds)...');
      console.log('🚀 Calling OpenAI service for ENHANCED image generation...');
      
      const result = await openaiService.generateImage({
        prompt: enhancementResult.enhancedPrompt,
        userId: user?.id || 'anonymous',
        size: enhancementResult.suggestedParams?.size || '1024x1024',
        quality: enhancementResult.suggestedParams?.quality || 'standard',
        style: enhancementResult.suggestedParams?.style || 'vivid'
      });

      console.log('📦 OpenAI service result with enhanced details:', {
        success: result.success,
        hasImageUrl: !!result.imageUrl,
        errorMessage: result.errorMessage,
        cost: result.cost,
        remainingRequests: result.remainingRequests,
        usageInfo: result.usageInfo
      });

      // Update usage status
      if (user?.id) {
        const status = await openaiService.getUserUsageStatus(user.id);
        setUsageStatus(status);
      }

      if (result.success && result.imageUrl) {
        // Enhanced success message with configuration awareness
        const isMockImage = result.imageUrl.includes('picsum.photos') || result.cost === 0;
        
        if (isMockImage) {
          toast.warning(`🎭 Placeholder image created! Configure OpenAI API key for real AI generation. ${result.remainingRequests} generations remaining today.`);
          console.warn('⚠️ Mock/placeholder image returned - API key may not be configured');
        } else {
          toast.success(`✨ Beautiful design created! ${result.remainingRequests} generations remaining today. Confidence: ${Math.round(enhancementResult.confidenceScore * 100)}%`);
          console.log('✅ Real AI image generated successfully');
        }
        
        // Create design object for success flow
        const designData: DesignData = {
          prompt: prompt.trim(),
          enhancedPrompt: enhancementResult.enhancedPrompt,
          imageUrl: result.imageUrl,
          style: selectedStyle as CommercialStyle || 'digital-art',
          confidence: enhancementResult.confidenceScore,
          marketingTags: enhancementResult.marketingTags
        };
        
        // Auto-save design for authenticated users (only if not a mock response)
        if (user && designData.imageUrl && !isMockImage) {
          try {
            const savedDesign = await designService.saveDesign(user, {
              prompt: designData.prompt,
              enhancedPrompt: designData.enhancedPrompt,
              imageUrl: designData.imageUrl,
              style: designData.style,
              confidence: designData.confidence,
              marketingTags: designData.marketingTags
            });
            
            if (savedDesign) {
              designData.id = savedDesign.id;
              console.log('✅ Design auto-saved to library:', { designId: savedDesign.id });
            }
          } catch (error) {
            console.warn('Failed to auto-save design:', error);
          }
        }
        
        setGeneratedDesign(designData);
        
        if (showSuccessFlow) {
          setShowSuccess(true);
        } else {
          onSubmit(enhancementResult.enhancedPrompt, result.imageUrl);
        }
      } else {
        const errorMessage = result.errorMessage || 'Generation failed. Please try again.';
        
        // Enhanced error handling with better user feedback
        if (errorMessage.includes('timeout')) {
          toast.error('⏱️ Generation timed out. The AI service is busy. Please try again in a moment.');
        } else if (errorMessage.includes('limit')) {
          toast.error('📊 Daily generation limit reached. Please try again tomorrow.');
        } else if (errorMessage.includes('API key')) {
          toast.error('🔑 API configuration issue. Please contact support.');
        } else {
          toast.error(`❌ ${errorMessage}`);
        }
        
        console.error('❌ Generation failed with enhanced error details:', {
          result,
          originalPrompt: prompt.trim(),
          enhancedPrompt: enhancementResult.enhancedPrompt,
          errorMessage,
          usageInfo: result.usageInfo
        });
      }

    } catch (error) {
      console.error('❌ Unexpected generation error with enhanced details:', {
        error,
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : 'No stack trace',
        prompt: prompt.trim(),
        userId: user?.id || 'anonymous'
      });
      
      if (error instanceof Error && error.message.includes('timeout')) {
        toast.error('⏱️ Generation timed out after 60 seconds. Please try again.');
      } else {
        toast.error('❌ Something went wrong. Please try again.');
      }
    } finally {
      setIsGenerating(false);
      setGenerationProgress('');
    }
  };

  const handleRetryGeneration = () => {
    setShowSuccess(false);
    setGeneratedDesign(null);
    setIsGenerating(false);
  };

  // Show success flow if enabled and design is generated
  if (showSuccessFlow && showSuccess && generatedDesign) {
    return (
      <div className="max-w-4xl mx-auto">
        <DesignSuccessFlow
          design={generatedDesign}
          onRetry={handleRetryGeneration}
          showProductRecommendations={true}
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="grid md:grid-cols-2 gap-8">
        {/* Left Column - Form */}
        <Card className="p-6 md:p-8 border-2 border-promptheos-gold/30 bg-white/95 backdrop-blur-sm divine-shadow">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Header */}
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Sparkles className="w-6 h-6 text-promptheos-gold" />
              <h2 className="text-2xl font-bold text-promptheos-charcoal">
                Create Your Design
              </h2>
            </div>
            <p className="text-promptheos-muted-blue">
              Describe what you want and pick a style
            </p>
          </div>

          {/* Enhanced Service Status Indicator */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-center gap-2 text-blue-800">
              <Wifi className="w-4 h-4" />
              <span className="text-sm font-medium">Enhanced AI Service Active</span>
            </div>
            <p className="text-xs text-blue-700 mt-1">
              ⚡ 60-second timeout protection • 🎯 Enhanced error handling • 📊 Real-time progress tracking
            </p>
          </div>

          {/* Progress Indicator */}
          {isGenerating && generationProgress && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <div className="flex items-center gap-2 text-amber-800">
                <Clock className="w-4 h-4 animate-spin" />
                <span className="text-sm font-medium">AI Generation in Progress</span>
              </div>
              <p className="text-xs text-amber-700 mt-1">
                {generationProgress}
              </p>
            </div>
          )}

          {/* Configuration Status Indicator */}
          {!openaiService.isConfigured() && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <div className="flex items-center gap-2 text-amber-800">
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm font-medium">Demo Mode Active</span>
              </div>
              <p className="text-xs text-amber-700 mt-1">
                You'll see placeholder images. Configure OpenAI API key for real AI generation.
              </p>
            </div>
          )}

          {/* Prompt input */}
          <div className="space-y-2">
            <label htmlFor="simple-prompt-input" className="text-sm font-medium text-promptheos-charcoal block text-left">
              What do you want on your t-shirt?
            </label>
            <Input
              id="simple-prompt-input"
              type="text"
              placeholder="e.g., cool dragon, vintage sunset, geometric pattern..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="text-lg py-4 bg-white border-2 border-promptheos-gold/20 focus:border-promptheos-gold"
              maxLength={200}
            />
            <div className="text-right text-xs text-promptheos-muted-blue">
              {prompt.length}/200 characters
            </div>
          </div>

          {/* Style selection */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-promptheos-charcoal block text-left">
              Choose AI Style (recommended for better results)
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 style-grid">
              {STYLE_OPTIONS.map((style) => (
                <Button
                  key={style.id}
                  type="button"
                  variant={selectedStyle === style.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedStyle(selectedStyle === style.id ? '' : style.id)}
                  className={`h-auto py-2 px-2 flex flex-col items-center gap-1 transition-all ${
                    selectedStyle === style.id 
                      ? 'bg-promptheos-gold/20 border-promptheos-gold text-promptheos-charcoal ring-2 ring-promptheos-gold/50' 
                      : 'border-promptheos-gold/20 hover:border-promptheos-gold/40 hover:bg-promptheos-gold/5'
                  }`}
                >
                  <span className="text-lg">{style.emoji}</span>
                  <span className="text-xs font-medium">{style.name}</span>
                </Button>
              ))}
            </div>
            {selectedStyle && (
              <div className="text-xs text-promptheos-muted-blue bg-blue-50 border border-blue-200 rounded p-2">
                <span className="font-medium">✨ Enhancement Active:</span> Your prompt will be optimized for {STYLE_OPTIONS.find(s => s.id === selectedStyle)?.name.toLowerCase()} style with professional-grade quality modifiers.
              </div>
            )}
          </div>

          {/* Sample prompts */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-promptheos-charcoal block text-left">
              Try these viral-worthy prompts:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {SAMPLE_PROMPTS.slice(0, 6).map((samplePrompt, index) => (
                <Button
                  key={index}
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPrompt(samplePrompt)}
                  className="text-xs text-promptheos-muted-blue hover:text-promptheos-gold hover:bg-promptheos-gold/10 px-2 py-1 h-auto text-left justify-start"
                >
                  "{samplePrompt}"
                </Button>
              ))}
            </div>
          </div>

          {/* Usage Status */}
          {usageStatus && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-blue-700">
                  Today: {usageStatus.requestsUsed}/{usageStatus.requestsUsed + usageStatus.requestsRemaining} generations
                </span>
                <span className="text-blue-600">
                  {usageStatus.percentage}% used
                </span>
              </div>
              <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all" 
                  style={{ width: `${usageStatus.percentage}%` }}
                ></div>
              </div>
            </div>
          )}

          {/* Enhanced Action buttons */}
          <div className="space-y-3">
            <Button
              type="submit"
              disabled={!prompt.trim() || isGenerating}
              size="lg"
              className="w-full gold-gradient text-promptheos-charcoal font-semibold py-4 text-lg generate-button"
            >
              {isGenerating ? (
                <>
                  <Clock className="w-5 h-5 mr-2 animate-spin" />
                  Generating... (max 60s)
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5 mr-2" />
                  Generate My Design
                </>
              )}
            </Button>

            <Button
              type="button"
              onClick={handleSurpriseMe}
              variant="outline"
              size="lg"
              className="w-full border-promptheos-gold/30 text-promptheos-gold hover:bg-promptheos-gold/10"
              disabled={isGenerating}
            >
              <Shuffle className="w-5 h-5 mr-2" />
              Surprise Me!
            </Button>
          </div>

          {/* Enhanced Quick tips */}
          <div className="text-center text-xs text-promptheos-muted-blue space-y-1">
            <p>💡 <strong>Tip:</strong> Simple prompts work great! Our AI enhances them into beautiful, commercial-quality designs</p>
            <p>⚡ Enhanced AI service with 60-second timeout protection and better error handling</p>
            <p>🎯 Real-time generation tracking with clear progress updates</p>
          </div>
        </form>
        </Card>

        {/* Right Column - Instant Preview */}
        <div className="space-y-4">
          <InstantPreview
            prompt={prompt}
            style={selectedStyle}
            onPreviewReady={() => {}}
          />
          
          {/* Enhanced Preview Tips */}
          <div className="bg-promptheos-gold/5 border border-promptheos-gold/20 rounded-lg p-4">
            <h4 className="font-medium text-promptheos-charcoal mb-2">Enhanced AI Features</h4>
            <ul className="text-sm text-promptheos-muted-blue space-y-1">
              <li>• ⚡ 60-second timeout protection</li>
              <li>• 🔍 Enhanced error detection and reporting</li>
              <li>• 📊 Real-time generation progress tracking</li>
              <li>• 🎯 Improved success rate with better handling</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

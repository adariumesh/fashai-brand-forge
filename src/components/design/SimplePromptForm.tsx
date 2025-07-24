
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Sparkles, Zap, Shuffle, AlertCircle, Clock, Wifi } from 'lucide-react';
// MVP: Removed complex preview components - using simple workflow
import { openaiService } from '@/lib/openaiService';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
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
  style: string;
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
      setPrompt(decodedPrompt || '');
    }
  }, []);

  // Load usage status on mount
  useEffect(() => {
    const loadUsageStatus = async () => {
      if (user?.id && openaiService.isConfiguredSync()) {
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

    // Prevent double submissions in React StrictMode
    if (isGenerating) {
      console.log('🚫 Generation already in progress, ignoring duplicate call');
      return;
    }

    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    console.log('🎨 Starting streamlined DALL-E generation:', { 
      originalPrompt: prompt.trim(),
      selectedStyle,
      requestId,
      timestamp: new Date().toISOString(),
      userId: user?.id || 'anonymous'
    });

    setIsGenerating(true);
    setGenerationProgress('Preparing your design...');

    try {
      // Build enhanced prompt with style if selected
      let enhancedPrompt = prompt.trim();
      
      if (selectedStyle) {
        const styleOption = STYLE_OPTIONS.find(s => s.id === selectedStyle);
        if (styleOption) {
          enhancedPrompt = `${prompt.trim()}, ${styleOption.prompt}`;
        }
      }
      
      // Research-optimized prompt enhancement for DALL-E 3
      // Using positive tags proven effective: flat vector design generates cleanest graphics, 
      // simple isolated graphic prevents complex scenes, transparent background works better than negatives
      enhancedPrompt += ', flat vector design, simple isolated graphic, transparent background';

      console.log('✨ Enhanced prompt:', { 
        original: prompt.trim(),
        enhanced: enhancedPrompt,
        style: selectedStyle
      });
      
      setGenerationProgress('Generating your design with AI (this may take up to 60 seconds)...');
      console.log('🚀 Calling OpenAI service for image generation...');
      
      const result = await openaiService.generateImage({
        prompt: enhancedPrompt,
        userId: user?.id || 'anonymous',
        size: '1024x1024',
        quality: 'standard',
        style: 'vivid'
      });

      console.log('📦 OpenAI service result:', {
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
        // Check for mock/placeholder images and block workflow
        const isMockImage = result.imageUrl.includes('picsum.photos') || result.cost === 0;
        
        if (isMockImage) {
          toast.error(`❌ Mock image detected! Cannot proceed with placeholder content. Please configure OpenAI API key for real AI generation.`);
          console.error('🚫 Mock/placeholder image blocked - workflow cannot continue');
          // Do not proceed with workflow when mock image detected
          return;
        }
        
        toast.success(`✨ Beautiful design created! ${result.remainingRequests} generations remaining today.`);
        console.log('✅ Real AI image generated successfully');
        
        // Create design object for success flow (only for real images)
        const designData: DesignData = {
          prompt: prompt.trim(),
          enhancedPrompt: enhancedPrompt,
          imageUrl: result.imageUrl,
          style: selectedStyle || 'digital-art',
          confidence: 0.9,
          marketingTags: ['t-shirt', 'design', selectedStyle || 'custom'].filter(Boolean)
        };
        
        setGeneratedDesign(designData);
        
        if (showSuccessFlow) {
          setShowSuccess(true);
        } else {
          onSubmit(enhancedPrompt, result.imageUrl);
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
        
        console.error('❌ Generation failed:', {
          result,
          originalPrompt: prompt.trim(),
          enhancedPrompt: enhancedPrompt,
          errorMessage,
          usageInfo: result.usageInfo
        });
      }

    } catch (error) {
      console.error('❌ Unexpected generation error:', {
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

  // MVP: Removed complex success flow - using simple callback pattern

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

          {/* Service Status Indicator */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-center gap-2 text-blue-800">
              <Wifi className="w-4 h-4" />
              <span className="text-sm font-medium">Streamlined AI Service Active</span>
            </div>
            <p className="text-xs text-blue-700 mt-1">
              ⚡ Direct DALL-E generation • 🎯 60-second timeout protection • 📊 Simple workflow
            </p>
          </div>

          {/* Simplified Progress Indicator */}
          {isGenerating && generationProgress && (
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-lg p-4">
              <div className="flex items-center gap-2 text-amber-800 mb-2">
                <Clock className="w-4 h-4 animate-spin" />
                <span className="text-sm font-medium">AI Generation in Progress</span>
              </div>
              <p className="text-xs text-amber-700">
                {generationProgress}
              </p>
            </div>
          )}

          {/* Configuration Status Indicator */}
          {!openaiService.isConfiguredSync() && (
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
              Choose AI Style (optional)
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
                <span className="font-medium">✨ Style Selected:</span> Your prompt will be enhanced with {STYLE_OPTIONS.find(s => s.id === selectedStyle)?.name.toLowerCase()} styling.
              </div>
            )}
          </div>

          {/* Sample prompts */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-promptheos-charcoal block text-left">
              Try these popular prompts:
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

          {/* Action buttons */}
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

          {/* Quick tips */}
          <div className="text-center text-xs text-promptheos-muted-blue space-y-1">
            <p>💡 <strong>Tip:</strong> Simple prompts work great! Our streamlined system creates beautiful designs</p>
            <p>⚡ Direct DALL-E generation with 60-second timeout protection</p>
            <p>🎯 Clean, simple workflow - no complex enhancement needed</p>
          </div>
        </form>
        </Card>

        {/* Right Column - MVP Tips */}
        <div className="space-y-4">
          <Card className="p-6 border-2 border-promptheos-gold/30 bg-white/95 backdrop-blur-sm">
            <h3 className="font-semibold text-promptheos-charcoal mb-4">Pure Design Tips</h3>
            <ul className="text-sm text-promptheos-muted-blue space-y-2">
              <li>• 🎨 Describe the design you want (dragon, logo, pattern)</li>
              <li>• ✨ Keep prompts simple and creative</li>
              <li>• 🖼️ AI creates pure design concepts</li>
              <li>• 💾 Save to library for canvas layering</li>
            </ul>
          </Card>
          
          <Card className="bg-promptheos-gold/5 border-promptheos-gold/20 p-4">
            <h4 className="font-medium text-promptheos-charcoal mb-2">MVP Features</h4>
            <ul className="text-sm text-promptheos-muted-blue space-y-1">
              <li>• ⚡ Direct DALL-E generation</li>
              <li>• 🔍 60-second timeout protection</li>
              <li>• 🎨 Automatic background removal</li>
              <li>• 📊 Real-time progress tracking</li>
              <li>• 🎯 Simple, clean workflow</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
};

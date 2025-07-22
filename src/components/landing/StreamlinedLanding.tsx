// PHASE 1: Single-page workflow - Generate and display on same page
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Sparkles, Zap, ArrowRight, Star, Shirt } from 'lucide-react';
import { SimplePromptForm } from '@/components/design/SimplePromptForm';
import { toast } from 'sonner';

// Phase 1: Self-contained landing page - no external props needed
interface StreamlinedLandingProps {
  // No props needed - fully self-contained
}

const TRENDING_PROMPTS = [
  'Minimalist geometric wolf',
  'Vintage mountain sunset',
  'Neon cyberpunk cat',
  'Abstract watercolor splash',
  'Retro 80s palm trees',
  'Sacred geometry mandala'
];

export const StreamlinedLanding = ({}: StreamlinedLandingProps = {}) => {
  const [currentTrending, setCurrentTrending] = useState(0);
  const [showDesignForm, setShowDesignForm] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string>('');
  const [generatedPrompt, setGeneratedPrompt] = useState<string>('');

  useEffect(() => {
    // Check for URL prompt parameter
    const urlParams = new URLSearchParams(window.location.search);
    const urlPrompt = urlParams.get('prompt');
    if (urlPrompt) {
      console.log('🔗 URL prompt detected, showing design form');
      setShowDesignForm(true);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTrending((prev) => (prev + 1) % TRENDING_PROMPTS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Phase 1: Handle getting started - show design form
  const handleGetStarted = () => {
    console.log('🎯 Phase 1: User clicked Get Started');
    setShowDesignForm(true);
    
    // Smooth scroll to design form
    setTimeout(() => {
      const designSection = document.getElementById('design-form-section');
      if (designSection) {
        designSection.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  // Phase 1: Handle trending prompt click
  const handleTrendingClick = (prompt: string) => {
    console.log('✨ Trending prompt selected:', prompt);
    setShowDesignForm(true);
    
    // Pre-fill the form with trending prompt
    setTimeout(() => {
      const promptInput = document.getElementById('simple-prompt-input') as HTMLInputElement;
      if (promptInput) {
        promptInput.value = prompt;
        promptInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      // Scroll to design form
      const designSection = document.getElementById('design-form-section');
      if (designSection) {
        designSection.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  // Phase 1: Handle AI generation completion - DISPLAY ON SAME PAGE
  const handleAIGeneration = (prompt: string, imageUrl?: string) => {
    if (!imageUrl) {
      toast.error('Generation failed - no image received');
      return;
    }

    console.log('🎨 AI Generation Success - Displaying on same page:', { prompt, imageUrl });
    setGeneratedImage(imageUrl);
    setGeneratedPrompt(prompt);
    
    toast.success('🎯 Design created! See your result below');
    
    // Scroll to generated image
    setTimeout(() => {
      const resultSection = document.getElementById('generated-result-section');
      if (resultSection) {
        resultSection.scrollIntoView({ behavior: 'smooth' });
      }
    }, 500);
  };

  // Phase 1: Handle canvas customization
  const handleCustomizeDesign = () => {
    if (!generatedImage) {
      toast.error('No design available for customization');
      return;
    }

    console.log('🎨 Moving to canvas customization');
    // Navigate to design page with generated image
    window.location.href = `/design?imageUrl=${encodeURIComponent(generatedImage)}&prompt=${encodeURIComponent(generatedPrompt)}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto space-y-12">
        
        {/* Hero Section */}
        <div className={`text-center space-y-8 ${showDesignForm ? 'pt-8' : 'min-h-screen flex flex-col justify-center'}`}>
          <div className="space-y-6">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Sparkles className="w-8 h-8 text-promptheos-gold animate-pulse" />
              <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-promptheos-charcoal to-promptheos-gold bg-clip-text text-transparent">
                Promptheos
              </h1>
              <Sparkles className="w-8 h-8 text-promptheos-gold animate-pulse" />
            </div>
            
            <h2 className="text-3xl md:text-4xl font-bold text-promptheos-charcoal max-w-4xl mx-auto leading-tight">
              Turn Any Idea Into
              <span className="text-promptheos-gold"> Custom T-Shirts</span>
              <br />In 30 Seconds
            </h2>
            
            <p className="text-xl text-promptheos-muted-blue max-w-2xl mx-auto">
              Just describe what you want. Our AI creates it. You customize it. We print it. 
              <span className="font-semibold text-promptheos-gold"> Pure magic.</span>
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-promptheos-muted-blue">
              <span>✨ AI-powered design</span>
              <span>•</span>
              <span>⚡ 30-second creation</span>
              <span>•</span>
              <span>🎯 Instant preview</span>
              <span>•</span>
              <span>💳 One-click purchase</span>
            </div>
          </div>

          {/* Quick Start CTA */}
          {!showDesignForm && (
            <Card className="bg-white/80 backdrop-blur-sm border-2 border-promptheos-gold/30 shadow-lg max-w-2xl mx-auto">
              <div className="p-6 space-y-4 text-center">
                <h3 className="text-xl font-semibold text-promptheos-charcoal mb-4">
                  Ready to create your perfect t-shirt?
                </h3>
                
                <Button
                  onClick={handleGetStarted}
                  size="lg"
                  className="w-full gold-gradient text-promptheos-charcoal font-semibold py-4 text-lg rounded-lg"
                >
                  <Zap className="w-5 h-5 mr-2" />
                  Start Creating Now
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
                
                <p className="text-sm text-promptheos-muted-blue mt-2">
                  ⚡ AI-powered design in 30 seconds • 🎯 See instant preview • 💳 One-click purchase
                </p>
              </div>
            </Card>
          )}

          {/* Trending Prompts */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-promptheos-charcoal">
              ✨ Trending Designs:
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-w-3xl mx-auto">
              {TRENDING_PROMPTS.map((prompt, index) => (
                <Button
                  key={index}
                  variant="ghost"
                  size="sm"
                  onClick={() => handleTrendingClick(prompt)}
                  className={`text-sm text-promptheos-muted-blue hover:text-promptheos-gold hover:bg-promptheos-gold/10 px-3 py-2 h-auto transition-all cursor-pointer ${
                    index === currentTrending ? 'ring-2 ring-promptheos-gold/50 bg-promptheos-gold/5' : ''
                  }`}
                >
                  "{prompt}"
                </Button>
              ))}
            </div>
            <p className="text-xs text-promptheos-muted-blue">
              👆 Click any prompt to start creating instantly
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto pt-8">
            <div className="text-center space-y-3">
              <div className="w-12 h-12 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6 text-promptheos-gold" />
              </div>
              <h5 className="font-semibold text-promptheos-charcoal">AI-Powered</h5>
              <p className="text-sm text-promptheos-muted-blue">Advanced DALL-E 3 creates unique designs from your ideas</p>
            </div>
            
            <div className="text-center space-y-3">
              <div className="w-12 h-12 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto">
                <Zap className="w-6 h-6 text-promptheos-gold" />
              </div>
              <h5 className="font-semibold text-promptheos-charcoal">Lightning Fast</h5>
              <p className="text-sm text-promptheos-muted-blue">From idea to purchase in under 60 seconds</p>
            </div>
            
            <div className="text-center space-y-3">
              <div className="w-12 h-12 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto">
                <Star className="w-6 h-6 text-promptheos-gold" />
              </div>
              <h5 className="font-semibold text-promptheos-charcoal">Premium Quality</h5>
              <p className="text-sm text-promptheos-muted-blue">Professional-grade printing on premium apparel</p>
            </div>
          </div>
        </div>
        
        {/* Phase 1: Design Form Section - Shows when user clicks Get Started */}
        {showDesignForm && (
          <div id="design-form-section" className="space-y-8">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-promptheos-charcoal mb-2">
                🎨 Create Your Design
              </h2>
              <p className="text-promptheos-muted-blue">
                Describe your idea and our AI will create it instantly
              </p>
            </div>
            
            <SimplePromptForm 
              onSubmit={handleAIGeneration}
              showSuccessFlow={false}
            />
          </div>
        )}
        
        {/* Phase 1: Generated Image Result - Shows after successful generation ON SAME PAGE */}
        {generatedImage && (
          <div id="generated-result-section" className="space-y-8">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-promptheos-charcoal mb-2">
                ✨ Your Design is Ready!
              </h2>
              <p className="text-promptheos-muted-blue">
                Perfect! Now customize it on your t-shirt
              </p>
            </div>
            
            <Card className="bg-white/95 backdrop-blur-sm border-2 border-promptheos-gold/30 shadow-lg max-w-2xl mx-auto">
              <div className="p-6 space-y-6">
                <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg overflow-hidden">
                  <img 
                    src={generatedImage} 
                    alt={generatedPrompt}
                    className="w-full h-full object-cover"
                  />
                </div>
                
                <div className="space-y-4">
                  <div className="text-center">
                    <p className="text-sm text-promptheos-muted-blue">
                      <strong>Prompt:</strong> {generatedPrompt}
                    </p>
                  </div>
                  
                  <Button 
                    onClick={handleCustomizeDesign}
                    size="lg"
                    className="w-full gold-gradient text-promptheos-charcoal font-semibold py-4 text-lg"
                  >
                    <Shirt className="w-5 h-5 mr-2" />
                    Customize on T-Shirt
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                  
                  <div className="text-center">
                    <Button 
                      onClick={() => {
                        setGeneratedImage(''); 
                        setGeneratedPrompt('');
                        // Scroll back to form
                        setTimeout(() => {
                          const formSection = document.getElementById('design-form-section');
                          if (formSection) {
                            formSection.scrollIntoView({ behavior: 'smooth' });
                          }
                        }, 100);
                      }}
                      variant="outline"
                      size="sm"
                      className="border-promptheos-gold/30 text-promptheos-muted-blue"
                    >
                      Try Different Design
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};
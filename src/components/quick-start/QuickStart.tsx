import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Clock, Zap, Shuffle } from 'lucide-react';
import { PricingBanner } from '@/components/home/PricingBanner';
import { StickyPurchaseButton } from '@/components/mobile/StickyPurchaseButton';
import { SocialProof } from '@/components/conversion/SocialProof';
import { useABTest, trackABConversion } from '@/utils/abTesting';

interface StyleOption {
  id: string;
  name: string;
  emoji: string;
  example: string;
}

const STYLE_OPTIONS: StyleOption[] = [
  { id: 'bold', name: 'Bold & Bright', emoji: '🔥', example: 'neon colors, bold graphics' },
  { id: 'minimal', name: 'Minimal', emoji: '✨', example: 'clean lines, simple' },
  { id: 'vintage', name: 'Vintage', emoji: '📻', example: 'retro 80s style' },
  { id: 'neon', name: 'Neon', emoji: '💎', example: 'glowing cyberpunk' },
  { id: 'artistic', name: 'Artistic', emoji: '🎨', example: 'watercolor, creative' },
  { id: 'street', name: 'Street', emoji: '🌆', example: 'urban graffiti style' }
];

const SAMPLE_PROMPTS = [
  'Cool dragon breathing fire',
  'Cute cat wearing sunglasses',
  'Abstract geometric pattern',
  'Vintage sunset landscape',
  'Minimalist mountain silhouette'
];

export const QuickStart = () => {
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // A/B testing variants
  const ctaVariant = useABTest('landing_page_cta');
  const pricingVariant = useABTest('pricing_display');

  const handleSurpriseMe = () => {
    const randomPrompt = SAMPLE_PROMPTS[Math.floor(Math.random() * SAMPLE_PROMPTS.length)];
    const randomStyle = STYLE_OPTIONS[Math.floor(Math.random() * STYLE_OPTIONS.length)];
    setPrompt(randomPrompt);
    setSelectedStyle(randomStyle.id);
  };

  const handleStartCreating = () => {
    if (!prompt.trim()) {
      // Focus the input if empty
      document.getElementById('prompt-input')?.focus();
      return;
    }

    // Track A/B test conversion
    trackABConversion('landing_page_cta', 'start_creation');
    if (pricingVariant) {
      trackABConversion('pricing_display', 'start_creation');
    }

    setLoading(true);
    
    // Build full prompt with style
    let finalPrompt = prompt.trim();
    if (selectedStyle) {
      const style = STYLE_OPTIONS.find(s => s.id === selectedStyle);
      if (style) {
        finalPrompt += `, ${style.example}`;
      }
    }

    // Navigate to design page with prompt
    navigate('/design', { 
      state: { 
        autoGenerate: true, 
        prompt: finalPrompt 
      } 
    });
  };

  const handlePromptChange = (value: string) => {
    setPrompt(value);
  };

  return (
    <div className="min-h-screen marble-texture divine-pattern">
      {/* Mobile-optimized hero section */}
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto text-center space-y-6">
          
          {/* Main headline - mobile optimized */}
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Clock className="w-6 h-6 text-promptheos-gold" />
              <Badge className="bg-promptheos-gold/20 text-promptheos-gold border-promptheos-gold/30">
                60 Second Creation
              </Badge>
            </div>
            
            <h1 className="text-3xl md:text-5xl font-bold text-promptheos-charcoal leading-tight">
              Get AI Streetwear in
              <span className="text-promptheos-gold block">60 Seconds</span>
            </h1>
            
            <p className="text-lg md:text-xl text-promptheos-muted-blue max-w-lg mx-auto">
              Just describe what you want. Our AI creates a unique t-shirt design instantly.
            </p>
          </div>

          {/* Pricing transparency */}
          <PricingBanner />

          {/* Social Proof */}
          <div className="max-w-md mx-auto">
            <SocialProof />
          </div>

          {/* Quick start form */}
          <Card className="p-6 md:p-8 border-2 border-promptheos-gold/30 bg-white/95 backdrop-blur-sm">
            <div className="space-y-6">
              
              {/* Prompt input */}
              <div className="space-y-2">
                <label htmlFor="prompt-input" className="text-sm font-medium text-promptheos-charcoal block text-left">
                  What do you want on your t-shirt?
                </label>
                <Input
                  id="prompt-input"
                  type="text"
                  placeholder="e.g., cool dragon, vintage sunset, geometric pattern..."
                  value={prompt}
                  onChange={(e) => handlePromptChange(e.target.value)}
                  className="text-lg py-4 bg-white border-2 border-promptheos-gold/20 focus:border-promptheos-gold"
                  onKeyPress={(e) => e.key === 'Enter' && handleStartCreating()}
                />
              </div>

              {/* Style selection */}
              <div className="space-y-3">
                <label className="text-sm font-medium text-promptheos-charcoal block text-left">
                  Pick a style (optional)
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {STYLE_OPTIONS.map((style) => (
                    <Button
                      key={style.id}
                      variant={selectedStyle === style.id ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedStyle(selectedStyle === style.id ? '' : style.id)}
                      className={`h-auto py-3 px-3 flex flex-col items-center gap-1 ${
                        selectedStyle === style.id 
                          ? 'bg-promptheos-gold/20 border-promptheos-gold text-promptheos-charcoal' 
                          : 'border-promptheos-gold/20 hover:border-promptheos-gold/40'
                      }`}
                    >
                      <span className="text-xl">{style.emoji}</span>
                      <span className="text-xs font-medium">{style.name}</span>
                    </Button>
                  ))}
                </div>
              </div>

              {/* Action buttons */}
              <div className="space-y-3">
                <Button
                  onClick={handleStartCreating}
                  disabled={loading || !prompt.trim()}
                  size="lg"
                  className="w-full gold-gradient text-promptheos-charcoal font-semibold py-4 text-lg"
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-promptheos-charcoal"></div>
                      Creating Your Design...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Zap className="w-5 h-5" />
                      {ctaVariant?.config.ctaText || 'Create My T-Shirt Design'}
                    </div>
                  )}
                </Button>

                <Button
                  onClick={handleSurpriseMe}
                  variant="outline"
                  size="lg"
                  className="w-full border-promptheos-gold/30 text-promptheos-gold hover:bg-promptheos-gold/10"
                  disabled={loading}
                >
                  <Shuffle className="w-5 h-5 mr-2" />
                  Surprise Me!
                </Button>
              </div>
            </div>
          </Card>

          {/* Social proof */}
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center gap-4 text-sm text-promptheos-muted-blue">
              <div className="flex items-center gap-1">
                <Sparkles className="w-4 h-4 text-promptheos-gold" />
                <span>No design skills needed</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4 text-promptheos-gold" />
                <span>Ships in 3-5 days</span>
              </div>
            </div>

            {/* Example designs */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-promptheos-charcoal">
                Popular ideas to try:
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {SAMPLE_PROMPTS.slice(0, 3).map((samplePrompt, index) => (
                  <Button
                    key={index}
                    variant="ghost"
                    size="sm"
                    onClick={() => setPrompt(samplePrompt)}
                    className="text-xs text-promptheos-muted-blue hover:text-promptheos-gold hover:bg-promptheos-gold/10 px-3 py-1"
                  >
                    "{samplePrompt}"
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Trust indicators */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
            <div className="text-center p-4 bg-white/50 rounded-lg">
              <div className="text-2xl mb-2">⚡</div>
              <div className="text-sm font-medium text-promptheos-charcoal">Instant AI</div>
              <div className="text-xs text-promptheos-muted-blue">30-second generation</div>
            </div>
            <div className="text-center p-4 bg-white/50 rounded-lg">
              <div className="text-2xl mb-2">💯</div>
              <div className="text-sm font-medium text-promptheos-charcoal">Quality Guarantee</div>
              <div className="text-xs text-promptheos-muted-blue">Love it or money back</div>
            </div>
            <div className="text-center p-4 bg-white/50 rounded-lg">
              <div className="text-2xl mb-2">🚚</div>
              <div className="text-sm font-medium text-promptheos-charcoal">Fast Shipping</div>
              <div className="text-xs text-promptheos-muted-blue">3-5 business days</div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Sticky Purchase Button */}
      <StickyPurchaseButton
        price={19.99}
        onPurchase={handleStartCreating}
        disabled={loading || !prompt.trim()}
        loading={loading}
        variant="generate"
      />
    </div>
  );
};
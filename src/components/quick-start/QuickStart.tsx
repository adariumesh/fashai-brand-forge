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
    <div className="min-h-screen bg-[var(--color-background)]">
      {/* Mobile-optimized hero section */}
      <div className="container mx-auto px-[var(--space-6)] py-[var(--space-16)]">
        <div className="max-w-3xl mx-auto text-center space-y-[var(--space-12)]">
          
          {/* Main headline - mobile optimized */}
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-[var(--space-3)] mb-[var(--space-6)]">
              <Clock className="w-5 h-5 text-[var(--color-accent-600)]" />
              <Badge className="bg-[var(--color-accent-100)] text-[var(--color-accent-700)] border-[var(--color-accent-300)] text-caption">
                60 Second Creation
              </Badge>
            </div>
            
            <h1 className="text-display text-[var(--color-text-primary)] font-[var(--font-weight-bold)] leading-[var(--leading-tight)] tracking-[var(--tracking-tight)]">
              AI-Powered Design Platform
              <span className="text-[var(--color-accent-600)] block">Create. Perfect. Print.</span>
            </h1>
            
            <p className="text-body-large text-[var(--color-text-secondary)] max-w-2xl mx-auto leading-[var(--leading-relaxed)]">
              Professional design tools with AI intelligence. Create vector graphics, get real-time design critiques, and export print-ready designs on any device.
            </p>
          </div>

          {/* Pricing transparency */}
          <PricingBanner />

          {/* Social Proof */}
          <div className="max-w-md mx-auto">
            <SocialProof />
          </div>

          {/* Quick start form */}
          <Card className="p-[var(--space-10)] border-2 border-[var(--color-accent-200)] bg-[var(--color-background)] shadow-[var(--shadow-lg)]">
            <div className="space-y-[var(--space-8)]">
              
              {/* Prompt input */}
              <div className="space-y-2">
                <label htmlFor="prompt-input" className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)] block text-left">
                  What do you want on your t-shirt?
                </label>
                <Input
                  id="prompt-input"
                  type="text"
                  placeholder="e.g., cool dragon, vintage sunset, geometric pattern..."
                  value={prompt}
                  onChange={(e) => handlePromptChange(e.target.value)}
                  className="text-body-large py-[var(--space-4)] bg-[var(--color-background)] border-2 border-[var(--color-border)] focus:border-[var(--color-accent-500)] rounded-[var(--radius-lg)] focus-ring transition-confident"
                  onKeyPress={(e) => e.key === 'Enter' && handleStartCreating()}
                />
              </div>

              {/* Style selection */}
              <div className="space-y-3">
                <label className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)] block text-left">
                  Pick a style (optional)
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-[var(--space-3)]">
                  {STYLE_OPTIONS.map((style) => (
                    <Button
                      key={style.id}
                      variant={selectedStyle === style.id ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedStyle(selectedStyle === style.id ? '' : style.id)}
                      className={`h-auto py-[var(--space-4)] px-[var(--space-4)] flex flex-col items-center gap-[var(--space-1)] transition-confident ${
                        selectedStyle === style.id 
                          ? 'bg-[var(--color-accent-100)] border-[var(--color-accent-500)] text-[var(--color-text-primary)]' 
                          : 'border-[var(--color-border)] hover:border-[var(--color-accent-300)] hover:bg-[var(--color-surface)]'
                      }`}
                    >
                      <span className="text-2xl">{style.emoji}</span>
                      <span className="text-small font-[var(--font-weight-medium)]">{style.name}</span>
                    </Button>
                  ))}
                </div>
              </div>

              {/* Action buttons */}
              <div className="space-y-[var(--space-4)]">
                <Button
                  onClick={handleStartCreating}
                  disabled={loading || !prompt.trim()}
                  size="lg"
                  className="w-full font-[var(--font-weight-semibold)]"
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
                  className="w-full border-[var(--color-accent-300)] text-[var(--color-accent-600)] hover:bg-[var(--color-accent-50)]"
                  disabled={loading}
                >
                  <Shuffle className="w-5 h-5 mr-2" />
                  Surprise Me!
                </Button>
              </div>
            </div>
          </Card>

          {/* Social proof */}
          <div className="text-center space-y-[var(--space-6)]">
            <div className="flex items-center justify-center gap-[var(--space-6)] text-body text-[var(--color-text-muted)]">
              <div className="flex items-center gap-[var(--space-2)]">
                <Sparkles className="w-4 h-4 text-[var(--color-accent-600)]" />
                <span>AI-assisted design</span>
              </div>
              <div className="flex items-center gap-[var(--space-2)]">
                <Clock className="w-4 h-4 text-[var(--color-accent-600)]" />
                <span>Print-ready guaranteed</span>
              </div>
            </div>

            {/* Example designs */}
            <div className="space-y-2">
              <p className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">
                Popular ideas to try:
              </p>
              <div className="flex flex-wrap justify-center gap-[var(--space-2)]">
                {SAMPLE_PROMPTS.slice(0, 3).map((samplePrompt, index) => (
                  <Button
                    key={index}
                    variant="ghost"
                    size="sm"
                    onClick={() => setPrompt(samplePrompt)}
                    className="text-small text-[var(--color-text-muted)] hover:text-[var(--color-accent-600)] hover:bg-[var(--color-accent-50)] px-[var(--space-3)] py-[var(--space-1)] transition-confident"
                  >
                    "{samplePrompt}"
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Trust indicators */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-[var(--space-6)] mt-[var(--space-12)]">
            <div className="text-center p-[var(--space-6)] bg-[var(--color-surface)] rounded-[var(--radius-xl)] transition-smooth hover:shadow-[var(--shadow-md)]">
              <div className="text-3xl mb-[var(--space-3)]">🎨</div>
              <div className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">Vector Graphics</div>
              <div className="text-small text-[var(--color-text-muted)]">Professional scalable designs</div>
            </div>
            <div className="text-center p-[var(--space-6)] bg-[var(--color-surface)] rounded-[var(--radius-xl)] transition-smooth hover:shadow-[var(--shadow-md)]">
              <div className="text-3xl mb-[var(--space-3)]">🧠</div>
              <div className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">AI Intelligence</div>
              <div className="text-small text-[var(--color-text-muted)]">Real-time design critique</div>
            </div>
            <div className="text-center p-[var(--space-6)] bg-[var(--color-surface)] rounded-[var(--radius-xl)] transition-smooth hover:shadow-[var(--shadow-md)]">
              <div className="text-3xl mb-[var(--space-3)]">📱</div>
              <div className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">Works Everywhere</div>
              <div className="text-small text-[var(--color-text-muted)]">Desktop, tablet, phone</div>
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
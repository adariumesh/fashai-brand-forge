
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Zap, Crown, ArrowRight, Palette, Shirt } from 'lucide-react';

const STYLE_OPTIONS = [
  { id: 'photorealistic', name: 'Photo', emoji: '📸' },
  { id: 'anime-pop', name: 'Anime', emoji: '🎌' },
  { id: 'street-art', name: 'Street', emoji: '🎨' },
  { id: 'minimalist-luxury', name: 'Luxury', emoji: '✨' },
  { id: 'vintage-retro', name: 'Retro', emoji: '📻' },
  { id: 'cyberpunk-neon', name: 'Cyber', emoji: '💎' }
];

export const StreamlinedLanding = () => {
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('');

  const handleGetStarted = () => {
    const urlParams = new URLSearchParams();
    if (prompt) urlParams.set('prompt', prompt);
    if (selectedStyle) {
      const style = STYLE_OPTIONS.find(s => s.id === selectedStyle);
      if (style) urlParams.set('style', style.name);
    }
    
    const url = `/design${urlParams.toString() ? '?' + urlParams.toString() : ''}`;
    window.location.href = url;
  };

  const handleSurpriseMe = () => {
    const samplePrompts = [
      'Majestic dragon with golden scales',
      'Vintage sunset over mountains',
      'Cool cat wearing sunglasses',
      'Sacred geometry mandala',
      'Cyberpunk cityscape at night',
      'Japanese cherry blossom tree'
    ];
    
    const randomPrompt = samplePrompts[Math.floor(Math.random() * samplePrompts.length)];
    const randomStyle = STYLE_OPTIONS[Math.floor(Math.random() * STYLE_OPTIONS.length)];
    
    setPrompt(randomPrompt || '');
    setSelectedStyle(randomStyle?.id || '');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex items-center justify-center mb-6">
            <Crown className="w-12 h-12 text-promptheos-gold mr-4" />
            <h1 className="text-5xl font-bold text-promptheos-charcoal">
              Promptheos
            </h1>
          </div>
          
          <h2 className="text-4xl font-bold text-promptheos-charcoal mb-6">
            Create Perfect T-Shirts with AI
          </h2>
          
          <p className="text-xl text-promptheos-muted-blue mb-12 max-w-2xl mx-auto">
            From idea to purchase in under 60 seconds. Just describe what you want, 
            and our AI creates beautiful, print-ready designs for your custom t-shirts.
          </p>

          {/* Quick Start Form */}
          <Card className="max-w-3xl mx-auto mb-12 bg-white/95 backdrop-blur-sm border-2 border-promptheos-gold/30">
            <CardContent className="p-8">
              <div className="space-y-6">
                <div>
                  <label className="block text-lg font-semibold text-promptheos-charcoal mb-3 text-left">
                    What do you want on your t-shirt?
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g., cool dragon, vintage sunset, geometric pattern..."
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className="text-lg py-4 bg-white border-2 border-promptheos-gold/20 focus:border-promptheos-gold"
                    maxLength={200}
                  />
                </div>

                <div>
                  <label className="block text-lg font-semibold text-promptheos-charcoal mb-3 text-left">
                    Choose a style (optional)
                  </label>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                    {STYLE_OPTIONS.map((style) => (
                      <Button
                        key={style.id}
                        type="button"
                        variant={selectedStyle === style.id ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedStyle(selectedStyle === style.id ? '' : style.id)}
                        className={`h-auto py-3 flex flex-col items-center gap-2 ${
                          selectedStyle === style.id 
                            ? 'bg-promptheos-gold/20 border-promptheos-gold text-promptheos-charcoal' 
                            : 'border-promptheos-gold/20 hover:border-promptheos-gold/40'
                        }`}
                      >
                        <span className="text-2xl">{style.emoji}</span>
                        <span className="text-xs font-medium">{style.name}</span>
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-4">
                  <Button
                    onClick={handleGetStarted}
                    size="lg"
                    className="flex-1 gold-gradient text-promptheos-charcoal font-semibold py-4 text-lg"
                  >
                    <Zap className="w-5 h-5 mr-2" />
                    Create My Design
                  </Button>
                  
                  <Button
                    onClick={handleSurpriseMe}
                    variant="outline"
                    size="lg"
                    className="border-promptheos-gold/30 text-promptheos-gold hover:bg-promptheos-gold/10 py-4"
                  >
                    <Sparkles className="w-5 h-5 mr-2" />
                    Surprise Me
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Benefits */}
          <div className="grid md:grid-cols-3 gap-6 mb-12">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-8 h-8 text-promptheos-gold" />
              </div>
              <h3 className="text-xl font-semibold text-promptheos-charcoal mb-2">AI-Powered</h3>
              <p className="text-promptheos-muted-blue">Advanced AI creates stunning, unique designs from your simple descriptions</p>
            </div>
            
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Zap className="w-8 h-8 text-promptheos-gold" />
              </div>
              <h3 className="text-xl font-semibold text-promptheos-charcoal mb-2">Lightning Fast</h3>
              <p className="text-promptheos-muted-blue">From concept to checkout in under 60 seconds - no design skills needed</p>
            </div>
            
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shirt className="w-8 h-8 text-promptheos-gold" />
              </div>
              <h3 className="text-xl font-semibold text-promptheos-charcoal mb-2">Print-Ready</h3>
              <p className="text-promptheos-muted-blue">High-quality designs optimized for professional t-shirt printing</p>
            </div>
          </div>

          {/* CTA */}
          <div className="text-center">
            <Badge className="mb-4 bg-green-500/20 text-green-700 px-4 py-2">
              <Crown className="w-4 h-4 mr-2" />
              Free to try - No account required
            </Badge>
            
            <Button
              onClick={() => window.location.href = '/design'}
              size="lg"
              className="gold-gradient text-promptheos-charcoal font-semibold px-8 py-4 text-lg"
            >
              Start Creating Now
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

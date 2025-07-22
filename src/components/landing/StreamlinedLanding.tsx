
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Sparkles, 
  Zap, 
  Clock, 
  Star, 
  ArrowRight, 
  CheckCircle,
  TrendingUp,
  Crown,
  Heart
} from 'lucide-react';

const QUICK_PROMPTS = [
  'Majestic dragon breathing fire',
  'Cool cat with sunglasses',
  'Vintage sunset landscape',
  'Abstract geometric pattern',
  'Minimalist mountain silhouette',
  'Neon cyberpunk skull'
];

const STYLE_OPTIONS = [
  { id: 'photorealistic', name: 'Photo', emoji: '📸' },
  { id: 'anime', name: 'Anime', emoji: '🎌' },
  { id: 'vintage', name: 'Vintage', emoji: '📻' },
  { id: 'minimalist', name: 'Minimal', emoji: '✨' },
  { id: 'street-art', name: 'Street', emoji: '🎨' },
  { id: 'cyberpunk', name: 'Cyber', emoji: '💎' }
];

export const StreamlinedLanding = () => {
  const [heroPrompt, setHeroPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('');

  useEffect(() => {
    // Cycle through sample prompts
    const interval = setInterval(() => {
      const randomPrompt = QUICK_PROMPTS[Math.floor(Math.random() * QUICK_PROMPTS.length)];
      const randomStyle = STYLE_OPTIONS[Math.floor(Math.random() * STYLE_OPTIONS.length)];
      setHeroPrompt(randomPrompt || '');
      setSelectedStyle(randomStyle?.id || '');
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const handleGetStarted = () => {
    const params = new URLSearchParams();
    if (heroPrompt) params.set('prompt', heroPrompt);
    if (selectedStyle) params.set('style', selectedStyle);
    
    window.location.href = `/design${params.toString() ? '?' + params.toString() : ''}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 py-20">
          <div className="text-center space-y-8">
            
            {/* Main Headline */}
            <div className="space-y-4">
              <Badge className="bg-promptheos-gold/20 text-promptheos-charcoal border-promptheos-gold/30 mb-4">
                <Sparkles className="w-4 h-4 mr-2" />
                AI-Powered T-Shirt Design
              </Badge>
              
              <h1 className="text-5xl md:text-7xl font-bold text-promptheos-charcoal leading-tight">
                Create Amazing
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-promptheos-gold to-purple-600">
                  T-Shirt Designs
                </span>
                in Seconds
              </h1>
              
              <p className="text-xl md:text-2xl text-promptheos-muted-blue max-w-3xl mx-auto">
                Just describe your idea and watch our AI create beautiful, print-ready designs instantly
              </p>
            </div>

            {/* Quick Start Form */}
            <Card className="max-w-2xl mx-auto border-2 border-promptheos-gold/30 bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6 space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-promptheos-charcoal block text-left">
                      What do you want on your t-shirt?
                    </label>
                    <Input
                      placeholder="e.g., cool dragon, vintage sunset, geometric pattern..."
                      value={heroPrompt}
                      onChange={(e) => setHeroPrompt(e.target.value)}
                      className="text-lg py-4 border-2 border-promptheos-gold/20 focus:border-promptheos-gold"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-promptheos-charcoal block text-left">
                      Choose a style (optional)
                    </label>
                    <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                      {STYLE_OPTIONS.map((style) => (
                        <Button
                          key={style.id}
                          type="button"
                          variant={selectedStyle === style.id ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedStyle(selectedStyle === style.id ? '' : style.id)}
                          className={`h-auto py-3 flex flex-col items-center gap-1 ${
                            selectedStyle === style.id 
                              ? 'bg-promptheos-gold/20 border-promptheos-gold text-promptheos-charcoal' 
                              : 'border-promptheos-gold/20 hover:border-promptheos-gold/40'
                          }`}
                        >
                          <span className="text-lg">{style.emoji}</span>
                          <span className="text-xs">{style.name}</span>
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleGetStarted}
                  size="lg"
                  className="w-full gold-gradient text-promptheos-charcoal font-bold py-4 text-lg hover:gold-glow"
                >
                  <Zap className="w-6 h-6 mr-2" />
                  Create My Design Now
                  <ArrowRight className="w-6 h-6 ml-2" />
                </Button>

                <div className="flex items-center justify-center gap-6 text-sm text-promptheos-muted-blue">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    <span>30 seconds</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>Free to try</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-yellow-500" />
                    <span>AI-powered</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-promptheos-charcoal mb-4">
            Why Choose Our AI Designer?
          </h2>
          <p className="text-xl text-promptheos-muted-blue">
            The fastest way to create professional t-shirt designs
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardContent className="p-8">
              <div className="w-16 h-16 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Zap className="w-8 h-8 text-promptheos-gold" />
              </div>
              <h3 className="text-xl font-bold text-promptheos-charcoal mb-2">
                Lightning Fast
              </h3>
              <p className="text-promptheos-muted-blue">
                Generate professional designs in under 30 seconds with our advanced AI
              </p>
            </CardContent>
          </Card>

          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardContent className="p-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Crown className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-promptheos-charcoal mb-2">
                Professional Quality
              </h3>
              <p className="text-promptheos-muted-blue">
                Print-ready designs optimized for t-shirts with perfect resolution
              </p>
            </CardContent>
          </Card>

          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardContent className="p-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Heart className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-promptheos-charcoal mb-2">
                Easy to Use
              </h3>
              <p className="text-promptheos-muted-blue">
                No design skills needed. Just describe your idea and let AI do the work
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Social Proof */}
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center space-y-8">
          <div className="flex items-center justify-center gap-8 text-promptheos-muted-blue">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              <span className="font-semibold">50K+ designs created</span>
            </div>
            <div className="flex items-center gap-2">
              <Star className="w-5 h-5 text-yellow-500" />
              <span className="font-semibold">4.9/5 rating</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <span className="font-semibold">100% satisfaction</span>
            </div>
          </div>

          <Button
            onClick={handleGetStarted}
            size="lg"
            className="gold-gradient text-promptheos-charcoal font-bold px-8 py-4 text-lg hover:gold-glow"
          >
            <Sparkles className="w-6 h-6 mr-2" />
            Start Creating Now
          </Button>
        </div>
      </div>
    </div>
  );
};

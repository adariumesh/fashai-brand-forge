
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Sparkles, 
  Zap, 
  Shirt, 
  Star,
  ArrowRight,
  Shuffle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const STYLE_OPTIONS = [
  { id: 'photorealistic', name: 'Photo', emoji: '📸' },
  { id: 'anime-pop', name: 'Anime', emoji: '🎌' },
  { id: 'street-art', name: 'Street', emoji: '🎨' },
  { id: 'minimalist-luxury', name: 'Luxury', emoji: '✨' },
  { id: 'vintage-retro', name: 'Retro', emoji: '📻' },
  { id: 'cyberpunk-neon', name: 'Cyber', emoji: '💎' }
];

const SAMPLE_PROMPTS = [
  'Majestic dragon with fiery breath',
  'Cool cat with designer sunglasses',
  'Sacred geometry mandala', 
  'Mystical forest guardian',
  'Minimalist zen mountain',
  'Neon skull and roses'
];

export const StreamlinedLanding = () => {
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('');
  const navigate = useNavigate();

  // Handle URL parameters
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const urlPrompt = urlParams.get('prompt');
    if (urlPrompt) {
      const decodedPrompt = decodeURIComponent(urlPrompt.replace(/\+/g, ' '));
      setPrompt(decodedPrompt || '');
    }
  }, []);

  const handleSurpriseMe = () => {
    const randomPrompt = SAMPLE_PROMPTS[Math.floor(Math.random() * SAMPLE_PROMPTS.length)];
    const randomStyle = STYLE_OPTIONS[Math.floor(Math.random() * STYLE_OPTIONS.length)];
    setPrompt(randomPrompt);
    setSelectedStyle(randomStyle?.id || '');
  };

  const handleStartDesigning = () => {
    if (!prompt.trim()) {
      document.getElementById('hero-prompt-input')?.focus();
      return;
    }

    const params = new URLSearchParams();
    params.set('prompt', prompt);
    if (selectedStyle) {
      params.set('style', selectedStyle);
    }
    
    navigate(`/design?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-promptheos-gold/5">
      {/* Hero Section */}
      <div className="relative py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <Badge className="mb-6 bg-promptheos-gold/20 text-promptheos-charcoal">
            <Sparkles className="w-4 h-4 mr-2" />
            AI-Powered T-Shirt Design
          </Badge>
          
          <h1 className="text-5xl md:text-6xl font-bold text-promptheos-charcoal mb-6 leading-tight">
            Turn Your Ideas Into
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-promptheos-gold to-yellow-500 block">
              Amazing T-Shirts
            </span>
          </h1>
          
          <p className="text-xl text-promptheos-muted-blue mb-8 max-w-2xl mx-auto">
            Just describe what you want, and our AI creates a beautiful design in seconds. 
            Then customize and order your perfect t-shirt.
          </p>

          {/* Quick Start Form */}
          <Card className="p-8 border-2 border-promptheos-gold/30 bg-white/95 backdrop-blur-sm max-w-2xl mx-auto">
            <div className="space-y-6">
              <div className="text-left">
                <label htmlFor="hero-prompt-input" className="text-sm font-medium text-promptheos-charcoal block mb-2">
                  What do you want on your t-shirt?
                </label>
                <Input
                  id="hero-prompt-input"
                  placeholder="e.g., cool dragon, vintage sunset, abstract pattern..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="text-lg py-4 border-2 border-promptheos-gold/20 focus:border-promptheos-gold"
                  maxLength={200}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleStartDesigning();
                    }
                  }}
                />
              </div>

              {/* Style Selection */}
              <div className="text-left">
                <label className="text-sm font-medium text-promptheos-charcoal block mb-3">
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
                      className={`h-auto py-2 px-2 flex flex-col items-center gap-1 ${
                        selectedStyle === style.id 
                          ? 'bg-promptheos-gold/20 border-promptheos-gold text-promptheos-charcoal' 
                          : 'border-promptheos-gold/20 hover:border-promptheos-gold/40'
                      }`}
                    >
                      <span className="text-lg">{style.emoji}</span>
                      <span className="text-xs font-medium">{style.name}</span>
                    </Button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <Button
                  onClick={handleStartDesigning}
                  disabled={!prompt.trim()}
                  size="lg"
                  className="w-full gold-gradient text-promptheos-charcoal font-semibold py-4 text-lg"
                >
                  <Zap className="w-5 h-5 mr-2" />
                  Create My Design
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>

                <Button
                  onClick={handleSurpriseMe}
                  variant="outline"
                  size="lg"
                  className="w-full border-promptheos-gold/30 text-promptheos-gold hover:bg-promptheos-gold/10"
                >
                  <Shuffle className="w-5 h-5 mr-2" />
                  Surprise Me!
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-16 px-4 bg-white/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-promptheos-charcoal mb-4">
              How It Works
            </h2>
            <p className="text-promptheos-muted-blue text-lg">
              From idea to awesome t-shirt in just a few clicks
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="text-center p-6 border-2 border-promptheos-gold/20">
              <CardContent className="pt-6">
                <div className="w-16 h-16 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-8 h-8 text-promptheos-gold" />
                </div>
                <h3 className="text-xl font-semibold text-promptheos-charcoal mb-2">
                  1. Describe Your Idea
                </h3>
                <p className="text-promptheos-muted-blue">
                  Just tell us what you want on your t-shirt. Our AI understands natural language perfectly.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center p-6 border-2 border-promptheos-gold/20">
              <CardContent className="pt-6">
                <div className="w-16 h-16 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Zap className="w-8 h-8 text-promptheos-gold" />
                </div>
                <h3 className="text-xl font-semibold text-promptheos-charcoal mb-2">
                  2. AI Creates Your Design
                </h3>
                <p className="text-promptheos-muted-blue">
                  Watch as our advanced AI generates a unique, beautiful design just for you in seconds.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center p-6 border-2 border-promptheos-gold/20">
              <CardContent className="pt-6">
                <div className="w-16 h-16 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Shirt className="w-8 h-8 text-promptheos-gold" />
                </div>
                <h3 className="text-xl font-semibold text-promptheos-charcoal mb-2">
                  3. Customize & Order
                </h3>
                <p className="text-promptheos-muted-blue">
                  Position your design, choose colors and sizes, then order your perfect custom t-shirt.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Social Proof */}
      <div className="py-12 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex items-center justify-center gap-8 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="flex">
                {[1,2,3,4,5].map((star) => (
                  <Star key={star} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
              <span className="text-promptheos-charcoal font-medium">5.0 stars</span>
            </div>
            <div className="text-promptheos-muted-blue">
              <span className="font-semibold text-promptheos-charcoal">10,000+</span> designs created
            </div>
            <div className="text-promptheos-muted-blue">
              <span className="font-semibold text-promptheos-charcoal">98%</span> customer satisfaction
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

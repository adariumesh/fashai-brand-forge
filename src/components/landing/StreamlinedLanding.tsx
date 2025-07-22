
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Sparkles, Zap, ArrowRight, Star } from 'lucide-react';

interface StreamlinedLandingProps {
  onGetStarted: (prompt: string) => void;
}

const TRENDING_PROMPTS = [
  'Minimalist geometric wolf',
  'Vintage mountain sunset',
  'Neon cyberpunk cat',
  'Abstract watercolor splash',
  'Retro 80s palm trees',
  'Sacred geometry mandala'
];

export const StreamlinedLanding = ({ onGetStarted }: StreamlinedLandingProps) => {
  const [quickPrompt, setQuickPrompt] = useState('');
  const [currentTrending, setCurrentTrending] = useState(0);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const urlPrompt = urlParams.get('prompt');
    if (urlPrompt) {
      const decodedPrompt = decodeURIComponent(urlPrompt.replace(/\+/g, ' '));
      setQuickPrompt(decodedPrompt || '');
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTrending((prev) => (prev + 1) % TRENDING_PROMPTS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleQuickStart = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (quickPrompt.trim()) {
      onGetStarted(quickPrompt.trim());
    }
  };

  const handleTrendingClick = (prompt: string) => {
    setQuickPrompt(prompt);
    onGetStarted(prompt);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-4xl mx-auto text-center space-y-8">
        
        {/* Hero Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Sparkles className="w-8 h-8 text-promptheos-gold animate-pulse" />
            <h1 className="text-4xl md:text-6xl font-bold text-promptheos-charcoal">
              PromptHeos
            </h1>
          </div>
          
          <p className="text-xl md:text-2xl text-promptheos-muted-blue max-w-2xl mx-auto">
            Create stunning AI-powered t-shirt designs in seconds. Just describe your idea and watch it come to life!
          </p>

          {/* Social Proof */}
          <div className="flex items-center justify-center gap-4 text-sm text-promptheos-muted-blue">
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
              ))}
              <span className="ml-1">4.9/5 rating</span>
            </div>
            <span>•</span>
            <span>10,000+ designs created</span>
            <span>•</span>
            <span>No design skills needed</span>
          </div>
        </div>

        {/* Quick Start Form */}
        <Card className="p-8 border-2 border-promptheos-gold/30 bg-white/95 backdrop-blur-sm shadow-2xl max-w-2xl mx-auto">
          <form onSubmit={handleQuickStart} className="space-y-6">
            <div className="space-y-3">
              <h3 className="text-2xl font-bold text-promptheos-charcoal">
                Start Creating Now
              </h3>
              <p className="text-promptheos-muted-blue">
                Describe your t-shirt design idea in simple words
              </p>
            </div>

            <div className="space-y-4">
              <Input
                type="text"
                placeholder="e.g., cool dragon breathing fire, vintage sunset landscape..."
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                className="text-lg py-4 px-6 bg-white border-2 border-promptheos-gold/20 focus:border-promptheos-gold rounded-lg"
                maxLength={200}
              />
              
              <Button
                type="submit"
                disabled={!quickPrompt.trim()}
                size="lg"
                className="w-full gold-gradient text-promptheos-charcoal font-semibold py-4 text-lg rounded-lg"
              >
                <Zap className="w-5 h-5 mr-2" />
                Create My Design Now
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </form>
        </Card>

        {/* Trending Prompts */}
        <div className="space-y-4">
          <h4 className="text-lg font-semibold text-promptheos-charcoal">
            Trending Right Now:
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-w-3xl mx-auto">
            {TRENDING_PROMPTS.map((prompt, index) => (
              <Button
                key={index}
                variant="ghost"
                size="sm"
                onClick={() => handleTrendingClick(prompt)}
                className={`text-sm text-promptheos-muted-blue hover:text-promptheos-gold hover:bg-promptheos-gold/10 px-3 py-2 h-auto transition-all ${
                  index === currentTrending ? 'ring-2 ring-promptheos-gold/50 bg-promptheos-gold/5' : ''
                }`}
              >
                "{prompt}"
              </Button>
            ))}
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto pt-8">
          <div className="text-center space-y-3">
            <div className="w-12 h-12 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6 text-promptheos-gold" />
            </div>
            <h5 className="font-semibold text-promptheos-charcoal">AI-Powered</h5>
            <p className="text-sm text-promptheos-muted-blue">
              Advanced AI creates professional designs from your simple descriptions
            </p>
          </div>
          
          <div className="text-center space-y-3">
            <div className="w-12 h-12 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto">
              <Zap className="w-6 h-6 text-promptheos-gold" />
            </div>
            <h5 className="font-semibold text-promptheos-charcoal">Lightning Fast</h5>
            <p className="text-sm text-promptheos-muted-blue">
              Get your custom t-shirt design in under 60 seconds
            </p>
          </div>
          
          <div className="text-center space-y-3">
            <div className="w-12 h-12 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto">
              <ArrowRight className="w-6 h-6 text-promptheos-gold" />
            </div>
            <h5 className="font-semibold text-promptheos-charcoal">Print Ready</h5>
            <p className="text-sm text-promptheos-muted-blue">
              High-quality designs ready for professional printing
            </p>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="pt-8">
          <p className="text-sm text-promptheos-muted-blue">
            🚀 Join thousands of creators making amazing t-shirt designs with AI
          </p>
        </div>

      </div>
    </div>
  );
};

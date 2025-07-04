import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Sparkles, Zap, Shuffle } from 'lucide-react';
import { InstantPreview } from './InstantPreview';

interface StyleOption {
  id: string;
  name: string;
  emoji: string;
  prompt: string;
}

const STYLE_OPTIONS: StyleOption[] = [
  { id: 'bold', name: 'Bold', emoji: '🔥', prompt: 'bold colors, vibrant, high contrast' },
  { id: 'minimal', name: 'Minimal', emoji: '✨', prompt: 'minimalist, clean lines, simple design' },
  { id: 'vintage', name: 'Vintage', emoji: '📻', prompt: 'retro style, vintage aesthetic, classic' },
  { id: 'neon', name: 'Neon', emoji: '💎', prompt: 'neon colors, glowing effects, cyberpunk' },
  { id: 'artistic', name: 'Artistic', emoji: '🎨', prompt: 'artistic style, creative, painterly' },
  { id: 'street', name: 'Street', emoji: '🌆', prompt: 'urban style, graffiti, street art' }
];

const SAMPLE_PROMPTS = [
  'Cool dragon breathing fire',
  'Cute cat wearing sunglasses', 
  'Abstract geometric pattern',
  'Vintage sunset landscape',
  'Minimalist mountain silhouette',
  'Neon skull with roses',
  'Street art lion',
  'Galaxy wolf howling'
];

interface SimplePromptFormProps {
  onSubmit: (prompt: string) => void;
  initialPrompt?: string;
}

export const SimplePromptForm = ({ onSubmit, initialPrompt = '' }: SimplePromptFormProps) => {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [selectedStyle, setSelectedStyle] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string>('');

  const handleSurpriseMe = () => {
    const randomPrompt = SAMPLE_PROMPTS[Math.floor(Math.random() * SAMPLE_PROMPTS.length)];
    const randomStyle = STYLE_OPTIONS[Math.floor(Math.random() * STYLE_OPTIONS.length)];
    setPrompt(randomPrompt);
    setSelectedStyle(randomStyle.id);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!prompt.trim()) {
      document.getElementById('simple-prompt-input')?.focus();
      return;
    }

    // Build final prompt with style
    let finalPrompt = prompt.trim();
    if (selectedStyle) {
      const style = STYLE_OPTIONS.find(s => s.id === selectedStyle);
      if (style) {
        finalPrompt += `, ${style.prompt}`;
      }
    }

    onSubmit(finalPrompt);
  };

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
              Pick a style (optional)
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 style-grid">
              {STYLE_OPTIONS.map((style) => (
                <Button
                  key={style.id}
                  type="button"
                  variant={selectedStyle === style.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedStyle(selectedStyle === style.id ? '' : style.id)}
                  className={`h-auto py-3 px-3 flex flex-col items-center gap-1 transition-all ${
                    selectedStyle === style.id 
                      ? 'bg-promptheos-gold/20 border-promptheos-gold text-promptheos-charcoal ring-2 ring-promptheos-gold/50' 
                      : 'border-promptheos-gold/20 hover:border-promptheos-gold/40 hover:bg-promptheos-gold/5'
                  }`}
                >
                  <span className="text-xl">{style.emoji}</span>
                  <span className="text-xs font-medium">{style.name}</span>
                </Button>
              ))}
            </div>
          </div>

          {/* Sample prompts */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-promptheos-charcoal block text-left">
              Or try these popular ideas:
            </label>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PROMPTS.slice(0, 4).map((samplePrompt, index) => (
                <Button
                  key={index}
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPrompt(samplePrompt)}
                  className="text-xs text-promptheos-muted-blue hover:text-promptheos-gold hover:bg-promptheos-gold/10 px-3 py-1 h-auto"
                >
                  "{samplePrompt}"
                </Button>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="space-y-3">
            <Button
              type="submit"
              disabled={!prompt.trim()}
              size="lg"
              className="w-full gold-gradient text-promptheos-charcoal font-semibold py-4 text-lg generate-button"
            >
              <Zap className="w-5 h-5 mr-2" />
              Generate My Design
            </Button>

            <Button
              type="button"
              onClick={handleSurpriseMe}
              variant="outline"
              size="lg"
              className="w-full border-promptheos-gold/30 text-promptheos-gold hover:bg-promptheos-gold/10"
            >
              <Shuffle className="w-5 h-5 mr-2" />
              Surprise Me!
            </Button>
          </div>

          {/* Quick tips */}
          <div className="text-center text-xs text-promptheos-muted-blue space-y-1">
            <p>💡 <strong>Tip:</strong> Be specific! "Fierce dragon with blue flames" works better than just "dragon"</p>
            <p>⚡ Generation takes about 30 seconds</p>
          </div>
        </form>
        </Card>

        {/* Right Column - Instant Preview */}
        <div className="space-y-4">
          <InstantPreview
            prompt={prompt}
            style={selectedStyle}
            onPreviewReady={setPreviewUrl}
          />
          
          {/* Preview Tips */}
          <div className="bg-promptheos-gold/5 border border-promptheos-gold/20 rounded-lg p-4">
            <h4 className="font-medium text-promptheos-charcoal mb-2">Preview Features</h4>
            <ul className="text-sm text-promptheos-muted-blue space-y-1">
              <li>• See your design concept instantly</li>
              <li>• Preview updates as you type</li>
              <li>• Style effects shown in real-time</li>
              <li>• Final AI design may vary</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
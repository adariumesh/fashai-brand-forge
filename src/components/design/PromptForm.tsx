
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Crown, Palette, X, RefreshCw } from 'lucide-react';
import { StyleGrid } from './StyleExamples';
import { InspirationGallery } from './InspirationGallery';

interface PromptFormProps {
  onSubmit: (prompt: string) => void;
}

export const PromptForm = ({ onSubmit }: PromptFormProps) => {
  const [mainSubject, setMainSubject] = useState('');
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [negativePrompt, setNegativePrompt] = useState('');
  const [customStyle, setCustomStyle] = useState('');

  // Enhanced style options with visual examples
  const styleOptions = [
    { 
      name: 'Vector Art', 
      description: 'Clean geometric shapes',
      imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&h=120&fit=crop'
    },
    { 
      name: 'Photorealistic', 
      description: 'Lifelike detailed imagery',
      imageUrl: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=120&h=120&fit=crop'
    },
    { 
      name: 'Line Art', 
      description: 'Minimalist line drawings',
      imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=120&h=120&fit=crop'
    },
    { 
      name: 'Watercolor', 
      description: 'Soft artistic blends',
      imageUrl: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=120&h=120&fit=crop'
    },
    { 
      name: 'Minimalist', 
      description: 'Clean simple designs',
      imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&h=120&fit=crop'
    },
    { 
      name: 'Abstract', 
      description: 'Non-representational art',
      imageUrl: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=120&h=120&fit=crop'
    },
    { 
      name: 'Vintage', 
      description: 'Classic retro aesthetics',
      imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=120&h=120&fit=crop'
    },
    { 
      name: 'Digital Art', 
      description: 'Modern digital creation',
      imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&h=120&fit=crop'
    },
    { 
      name: 'Hand Drawn', 
      description: 'Authentic sketch style',
      imageUrl: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=120&h=120&fit=crop'
    },
    { 
      name: 'Geometric', 
      description: 'Mathematical patterns',
      imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=120&h=120&fit=crop'
    },
    { 
      name: 'Retro', 
      description: 'Nostalgic throwback',
      imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&h=120&fit=crop'
    },
    { 
      name: 'Modern', 
      description: 'Contemporary aesthetics',
      imageUrl: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=120&h=120&fit=crop'
    },
    { 
      name: 'Gothic', 
      description: 'Dark dramatic style',
      imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=120&h=120&fit=crop'
    },
    { 
      name: 'Cyberpunk', 
      description: 'Futuristic neon tech',
      imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&h=120&fit=crop'
    },
    { 
      name: 'Art Nouveau', 
      description: 'Elegant organic curves',
      imageUrl: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=120&h=120&fit=crop'
    },
    { 
      name: 'Grunge', 
      description: 'Raw textured aesthetic',
      imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=120&h=120&fit=crop'
    }
  ];

  // Enhanced inspiration prompts with visual examples
  const inspirationPrompts = [
    {
      id: '1',
      subject: "An Athenian owl made of polished obsidian and glowing gold circuitry",
      style: "minimalist vector",
      category: "Mythic Tech",
      imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=200&fit=crop",
      variations: ['cyberpunk', 'steampunk', 'bio-tech']
    },
    {
      id: '2',
      subject: "Icarus with wings made of shattered solar panels",
      style: "detailed illustration", 
      category: "Divine Fusion",
      imageUrl: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300&h=200&fit=crop",
      variations: ['neon', 'watercolor', 'sketch']
    },
    {
      id: '3',
      subject: "A single, perfect olive branch where the leaves are liquid gold",
      style: "hyperrealistic",
      category: "Sacred Nature",
      imageUrl: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=300&h=200&fit=crop",
      variations: ['minimalist', 'abstract', 'vintage']
    },
    {
      id: '4',
      subject: "Ancient Greek column with modern circuit patterns carved into marble",
      style: "architectural line art",
      category: "Classical Tech",
      imageUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=300&h=200&fit=crop",
      variations: ['geometric', 'gothic', 'modern']
    },
    {
      id: '5',
      subject: "Phoenix rising with feathers made of fiber optic cables",
      style: "cyberpunk art",
      category: "Digital Mythology",
      imageUrl: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=200&fit=crop",
      variations: ['neon', 'holographic', 'retro-future']
    },
    {
      id: '6',
      subject: "Geometric mandala with cosmic energy flowing through golden spirals", 
      style: "sacred geometry",
      category: "Cosmic Harmony",
      imageUrl: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=300&h=200&fit=crop",
      variations: ['mandala', 'fractal', 'symmetrical']
    }
  ];

  const toggleStyle = (styleName: string) => {
    setSelectedStyles(prev => 
      prev.includes(styleName) 
        ? prev.filter(s => s !== styleName)
        : [...prev, styleName]
    );
  };

  const addCustomStyle = () => {
    if (customStyle.trim() && !selectedStyles.includes(customStyle.trim())) {
      setSelectedStyles(prev => [...prev, customStyle.trim()]);
      setCustomStyle('');
    }
  };

  const removeStyle = (style: string) => {
    setSelectedStyles(prev => prev.filter(s => s !== style));
  };

  const buildPrompt = () => {
    let prompt = mainSubject.trim();
    if (selectedStyles.length > 0) {
      prompt += `, ${selectedStyles.join(', ')}`;
    }
    return prompt;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalPrompt = buildPrompt();
    if (finalPrompt.trim()) {
      onSubmit(finalPrompt);
    }
  };

  const loadInspiration = (inspiration: typeof inspirationPrompts[0]) => {
    setMainSubject(inspiration.subject);
    setSelectedStyles([inspiration.style]);
  };

  const generateVariation = (inspirationId: string) => {
    const inspiration = inspirationPrompts.find(i => i.id === inspirationId);
    if (inspiration && inspiration.variations) {
      const randomVariation = inspiration.variations[Math.floor(Math.random() * inspiration.variations.length)];
      setMainSubject(inspiration.subject);
      setSelectedStyles([randomVariation]);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center mb-12">
        <div className="flex items-center justify-center mb-6">
          <Crown className="h-12 w-12 text-promptheos-gold mr-4" />
          <h1 className="text-5xl font-bold text-promptheos-charcoal">
            Prompt Builder Pro
          </h1>
        </div>
        <p className="text-xl text-promptheos-muted-blue max-w-3xl mx-auto">
          Craft your perfect streetwear design with our intelligent prompt builder. 
          Describe your vision, select styles, and let our AI bring it to life.
        </p>
      </div>

      {/* Main Prompt Builder */}
      <Card className="marble-texture border-promptheos-gold/20 divine-shadow">
        <CardHeader>
          <CardTitle className="text-promptheos-charcoal flex items-center text-xl">
            <Sparkles className="h-6 w-6 mr-3 text-promptheos-gold" />
            Design Your Vision
          </CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Main Subject */}
            <div className="space-y-3">
              <label className="text-lg font-semibold text-promptheos-charcoal block">
                Main Subject
              </label>
              <Textarea
                placeholder="Describe your streetwear design... e.g., 'A majestic lion wearing a crown of stars' or 'Abstract geometric patterns flowing like water'"
                value={mainSubject}
                onChange={(e) => setMainSubject(e.target.value)}
                className="min-h-24 bg-white/80 border-promptheos-gold/30 text-promptheos-charcoal placeholder:text-promptheos-muted-blue/60 resize-none focus:ring-promptheos-gold"
                maxLength={3000}
              />
              <div className="text-right text-sm text-promptheos-muted-blue">
                {mainSubject.length}/3000 characters
              </div>
            </div>

            {/* Style Modifiers with Visual Examples */}
            <div className="space-y-4">
              <label className="text-lg font-semibold text-promptheos-charcoal block">
                Style Modifiers
              </label>
              
              {/* Selected Styles */}
              {selectedStyles.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {selectedStyles.map((style) => (
                    <Badge 
                      key={style}
                      variant="secondary"
                      className="bg-promptheos-gold/20 text-promptheos-charcoal hover:bg-promptheos-gold/30 px-3 py-1"
                    >
                      {style}
                      <X 
                        className="h-3 w-3 ml-2 cursor-pointer hover:text-red-600" 
                        onClick={() => removeStyle(style)}
                      />
                    </Badge>
                  ))}
                </div>
              )}

              {/* Visual Style Grid */}
              <StyleGrid 
                styles={styleOptions}
                selectedStyles={selectedStyles}
                onStyleToggle={toggleStyle}
              />

              {/* Custom Style Input */}
              <div className="flex gap-2">
                <Input
                  placeholder="Add custom style..."
                  value={customStyle}
                  onChange={(e) => setCustomStyle(e.target.value)}
                  className="bg-white/80 border-promptheos-gold/30 focus:ring-promptheos-gold"
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomStyle())}
                />
                <Button 
                  type="button" 
                  onClick={addCustomStyle}
                  variant="outline"
                  className="border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10"
                >
                  Add
                </Button>
              </div>
            </div>

            {/* Negative Prompt */}
            <div className="space-y-3">
              <label className="text-lg font-semibold text-promptheos-charcoal block">
                Negative Prompt <span className="text-sm font-normal text-promptheos-muted-blue">(Optional)</span>
              </label>
              <Input
                placeholder="Elements to exclude... e.g., 'blurry, low quality, text, watermarks'"
                value={negativePrompt}
                onChange={(e) => setNegativePrompt(e.target.value)}
                className="bg-white/80 border-promptheos-gold/30 focus:ring-promptheos-gold"
                maxLength={500}
              />
            </div>

            {/* Preview */}
            <div className="bg-promptheos-cloud-grey/50 rounded-lg p-4 border border-promptheos-gold/20">
              <h4 className="font-semibold text-promptheos-charcoal mb-2">Generated Prompt:</h4>
              <p className="text-promptheos-muted-blue italic">
                {buildPrompt() || "Your prompt will appear here as you build it..."}
              </p>
            </div>
            
            <Button
              type="submit"
              disabled={!mainSubject.trim()}
              className="w-full gold-gradient hover:gold-glow text-promptheos-charcoal py-4 text-lg font-semibold transition-all duration-300"
            >
              <Crown className="mr-3 h-5 w-5" />
              Generate Divine Design
              <Sparkles className="ml-3 h-5 w-5" />
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Enhanced Divine Inspiration Gallery */}
      <Card className="marble-texture border-promptheos-gold/20 marble-shadow">
        <CardHeader>
          <CardTitle className="text-promptheos-charcoal flex items-center justify-between text-xl">
            <div className="flex items-center">
              <Palette className="h-6 w-6 mr-3 text-promptheos-gold" />
              Divine Inspiration
            </div>
            <Button
              variant="outline"
              size="sm"
              className="border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10"
              onClick={() => {
                // Shuffle inspirations for variety
                const randomInspiration = inspirationPrompts[Math.floor(Math.random() * inspirationPrompts.length)];
                generateVariation(randomInspiration.id);
              }}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Random
            </Button>
          </CardTitle>
        </CardHeader>
        
        <CardContent>
          <InspirationGallery
            inspirations={inspirationPrompts}
            onLoadInspiration={loadInspiration}
            onGenerateVariation={generateVariation}
          />
        </CardContent>
      </Card>
    </div>
  );
};

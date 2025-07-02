
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Crown, Palette, X } from 'lucide-react';

interface PromptFormProps {
  onSubmit: (prompt: string) => void;
}

export const PromptForm = ({ onSubmit }: PromptFormProps) => {
  const [mainSubject, setMainSubject] = useState('');
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [negativePrompt, setNegativePrompt] = useState('');
  const [customStyle, setCustomStyle] = useState('');

  const styleOptions = [
    'Vector Art', 'Photorealistic', 'Line Art', 'Watercolor', 
    'Minimalist', 'Abstract', 'Vintage', 'Digital Art',
    'Hand Drawn', 'Geometric', 'Retro', 'Modern',
    'Gothic', 'Cyberpunk', 'Art Nouveau', 'Grunge'
  ];

  const inspirationPrompts = [
    {
      subject: "An Athenian owl made of polished obsidian and glowing gold circuitry",
      style: "minimalist vector",
      category: "Mythic Tech"
    },
    {
      subject: "Icarus with wings made of shattered solar panels",
      style: "detailed illustration", 
      category: "Divine Fusion"
    },
    {
      subject: "A single, perfect olive branch where the leaves are liquid gold",
      style: "hyperrealistic",
      category: "Sacred Nature"
    },
    {
      subject: "Ancient Greek column with modern circuit patterns carved into marble",
      style: "architectural line art",
      category: "Classical Tech"
    },
    {
      subject: "Phoenix rising with feathers made of fiber optic cables",
      style: "cyberpunk art",
      category: "Digital Mythology"
    },
    {
      subject: "Geometric mandala with cosmic energy flowing through golden spirals", 
      style: "sacred geometry",
      category: "Cosmic Harmony"
    }
  ];

  const toggleStyle = (style: string) => {
    setSelectedStyles(prev => 
      prev.includes(style) 
        ? prev.filter(s => s !== style)
        : [...prev, style]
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

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center mb-12">
        <div className="flex items-center justify-center mb-6">
          <Crown className="h-12 w-12 text-promptheos-gold mr-4" />
          <h1 className="text-5xl font-bold text-promptheos-charcoal">
            Prompt Builder Pro
          </h1>
        </div>
        <p className="text-xl text-promptheos-muted-blue max-w-2xl mx-auto">
          Craft your perfect design with our intelligent prompt builder. 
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
                placeholder="Describe your main design element... e.g., 'A majestic lion wearing a crown of stars' or 'Abstract geometric patterns flowing like water'"
                value={mainSubject}
                onChange={(e) => setMainSubject(e.target.value)}
                className="min-h-24 bg-white/80 border-promptheos-gold/30 text-promptheos-charcoal placeholder:text-promptheos-muted-blue/60 resize-none focus:ring-promptheos-gold"
                maxLength={3000}
              />
              <div className="text-right text-sm text-promptheos-muted-blue">
                {mainSubject.length}/3000 characters
              </div>
            </div>

            {/* Style Modifiers */}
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

              {/* Style Options */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {styleOptions.map((style) => (
                  <Button
                    key={style}
                    type="button"
                    variant={selectedStyles.includes(style) ? "default" : "outline"}
                    size="sm"
                    onClick={() => toggleStyle(style)}
                    className={selectedStyles.includes(style) 
                      ? "bg-promptheos-gold hover:bg-promptheos-gold-dark text-promptheos-charcoal" 
                      : "border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10"
                    }
                  >
                    {style}
                  </Button>
                ))}
              </div>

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

      {/* Inspiration Carousel */}
      <Card className="marble-texture border-promptheos-gold/20 marble-shadow">
        <CardHeader>
          <CardTitle className="text-promptheos-charcoal flex items-center text-xl">
            <Palette className="h-6 w-6 mr-3 text-promptheos-gold" />
            Divine Inspiration
          </CardTitle>
        </CardHeader>
        
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {inspirationPrompts.map((inspiration, index) => (
              <div
                key={index}
                onClick={() => loadInspiration(inspiration)}
                className="cursor-pointer p-4 bg-white/60 hover:bg-white/80 border border-promptheos-gold/20 hover:border-promptheos-gold/40 rounded-lg transition-all duration-200 group"
              >
                <div className="flex items-start justify-between mb-2">
                  <Badge variant="outline" className="text-xs text-promptheos-gold border-promptheos-gold/30">
                    {inspiration.category}
                  </Badge>
                  <Sparkles className="h-4 w-4 text-promptheos-gold/60 group-hover:text-promptheos-gold transition-colors" />
                </div>
                <p className="text-promptheos-charcoal font-medium mb-1 text-sm leading-relaxed">
                  {inspiration.subject}
                </p>
                <p className="text-promptheos-muted-blue text-xs">
                  Style: {inspiration.style}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

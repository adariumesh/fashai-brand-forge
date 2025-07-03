
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Crown, RefreshCw, Shuffle, Lightbulb } from 'lucide-react';

interface InspirationPrompt {
  id: string;
  subject: string;
  style: string;
  category: string;
  imageUrl: string;
  variations: string[];
  tags: string[];
}

interface InspirationGalleryProps {
  onSelectInspiration: (prompt: string) => void;
  onVariationGenerate?: (basePrompt: string, variation: string) => void;
}

const DIVINE_INSPIRATIONS: InspirationPrompt[] = [
  {
    id: 'athena-tech',
    subject: "Athena's owl with circuit board wings and glowing amber eyes",
    style: "cyberpunk minimalism",
    category: "Divine Tech",
    imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=300&fit=crop",
    variations: ["neon synthwave", "watercolor splash", "hand-drawn sketch"],
    tags: ["wisdom", "technology", "mythology"]
  },
  {
    id: 'icarus-solar',
    subject: "Icarus with wings made of shattered solar panels, ascending toward a digital sun",
    style: "dramatic realism",
    category: "Mythic Rebellion",
    imageUrl: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop",
    variations: ["grunge gothic", "pop art", "abstract geometric"],
    tags: ["rebellion", "technology", "freedom"]
  },
  {
    id: 'olive-gold',
    subject: "A single olive branch where each leaf transforms into liquid gold drops",
    style: "hyper realism",
    category: "Sacred Nature",
    imageUrl: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400&h=300&fit=crop",
    variations: ["minimalist zen", "vintage retro", "psychedelic"],
    tags: ["peace", "prosperity", "nature"]
  },
  {
    id: 'column-circuit',
    subject: "Ancient Greek column with modern circuit patterns carved into marble",
    style: "architectural line art",
    category: "Classical Fusion",
    imageUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&h=300&fit=crop",
    variations: ["vector art", "gothic dark", "techno futurism"],
    tags: ["architecture", "history", "future"]
  },
  {
    id: 'phoenix-fiber',
    subject: "Phoenix rising with feathers made of fiber optic cables, spreading digital flames",
    style: "energy dynamics",
    category: "Rebirth Tech",
    imageUrl: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=400&h=300&fit=crop",
    variations: ["cyberpunk neon", "street art", "anime pop"],
    tags: ["rebirth", "energy", "transformation"]
  },
  {
    id: 'medusa-code',
    subject: "Medusa with hair made of flowing code streams, eyes reflecting binary",
    style: "digital mythology",
    category: "Code Goddess",
    imageUrl: "https://images.unsplash.com/photo-1541963463532-d68292c34d19?w=400&h=300&fit=crop",
    variations: ["matrix green", "purple synthwave", "holographic"],
    tags: ["power", "transformation", "digital"]
  },
  {
    id: 'zeus-lightning',
    subject: "Zeus's lightning bolt made of pure electrical energy and USB connectors",
    style: "electric power",
    category: "Divine Authority",
    imageUrl: "https://images.unsplash.com/photo-1618556450994-a6a128ef0d9d?w=400&h=300&fit=crop",
    variations: ["electric blue", "storm clouds", "minimal geometric"],
    tags: ["power", "authority", "energy"]
  },
  {
    id: 'pandora-algorithm',
    subject: "Pandora's box opening to release glowing algorithms and data streams",
    style: "mystical technology",
    category: "Digital Curiosity",
    imageUrl: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop",
    variations: ["data visualization", "cosmic", "glitch art"],
    tags: ["curiosity", "consequences", "knowledge"]
  }
];

interface InspirationItem {
  id: string;
  subject: string;
  style: string;
  category: string;
  imageUrl: string;
  variations?: string[];
}

export const InspirationGallery = ({ onSelectInspiration, onVariationGenerate }: InspirationGalleryProps) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [generatingVariation, setGeneratingVariation] = useState<string | null>(null);

  const categories = ['all', ...new Set(DIVINE_INSPIRATIONS.map(p => p.category))];
  
  const filteredPrompts = selectedCategory === 'all' 
    ? DIVINE_INSPIRATIONS 
    : DIVINE_INSPIRATIONS.filter(p => p.category === selectedCategory);

  const handleUseInspiration = (inspiration: InspirationPrompt) => {
    const fullPrompt = `${inspiration.subject}, ${inspiration.style} style`;
    onSelectInspiration(fullPrompt);
  };

  const handleGenerateVariation = async (inspiration: InspirationPrompt) => {
    if (!onVariationGenerate) return;
    
    setGeneratingVariation(inspiration.id);
    
    setTimeout(() => {
      const randomVariation = inspiration.variations[Math.floor(Math.random() * inspiration.variations.length)];
      const variationPrompt = `${inspiration.subject}, ${randomVariation} style`;
      onVariationGenerate(inspiration.subject, variationPrompt);
      setGeneratingVariation(null);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-2xl font-bold text-promptheos-charcoal mb-2 flex items-center justify-center gap-2">
          <Crown className="w-6 h-6 text-promptheos-gold" />
          Divine Inspirations
        </h3>
        <p className="text-promptheos-muted-blue">
          Mythic concepts fused with modern technology. Click to use as inspiration.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {categories.map((category) => (
          <Button
            key={category}
            variant={selectedCategory === category ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(category)}
            className={selectedCategory === category ? "gold-gradient text-promptheos-charcoal" : ""}
          >
            {category === 'all' ? 'All Inspirations' : category}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredPrompts.map((inspiration) => (
          <Card 
            key={inspiration.id}
            className="marble-texture border-promptheos-gold/20 hover:border-promptheos-gold/50 transition-all duration-300 divine-shadow"
          >
            <div className="relative">
              <img 
                src={inspiration.imageUrl} 
                alt={inspiration.category}
                className="w-full h-48 object-cover rounded-t-lg"
              />
              <div className="absolute top-4 left-4">
                <Badge className="bg-promptheos-gold/90 text-promptheos-charcoal font-semibold">
                  {inspiration.category}
                </Badge>
              </div>
            </div>
            
            <CardHeader className="pb-3">
              <CardTitle className="text-promptheos-charcoal text-lg leading-tight">
                {inspiration.subject}
              </CardTitle>
            </CardHeader>
            
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-1">
                {inspiration.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>

              <p className="text-sm text-promptheos-muted-blue">
                <span className="font-medium">Style:</span> {inspiration.style}
              </p>

              <div className="flex gap-2">
                <Button
                  onClick={() => handleUseInspiration(inspiration)}
                  size="sm"
                  className="flex-1 gold-gradient text-promptheos-charcoal font-semibold"
                >
                  <Lightbulb className="w-4 h-4 mr-2" />
                  Use Inspiration
                </Button>
                
                <Button
                  onClick={() => handleGenerateVariation(inspiration)}
                  disabled={generatingVariation === inspiration.id}
                  size="sm"
                  variant="outline"
                  className="border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10"
                >
                  {generatingVariation === inspiration.id ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Shuffle className="w-4 h-4" />
                  )}
                </Button>
              </div>

              <div className="pt-2 border-t border-promptheos-gold/20">
                <p className="text-xs text-promptheos-muted-blue mb-2">Style variations:</p>
                <div className="flex flex-wrap gap-1">
                  {inspiration.variations.map((variation, idx) => (
                    <Badge 
                      key={idx} 
                      variant="secondary" 
                      className="text-xs cursor-pointer hover:bg-promptheos-gold/20"
                      onClick={() => onVariationGenerate?.(inspiration.subject, `${inspiration.subject}, ${variation} style`)}
                    >
                      {variation}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredPrompts.length === 0 && (
        <div className="text-center py-12">
          <Crown className="w-12 h-12 text-promptheos-gold/50 mx-auto mb-4" />
          <p className="text-promptheos-muted-blue">
            No inspirations found for this category.
          </p>
        </div>
      )}
    </div>
  );
};

export { DIVINE_INSPIRATIONS };
export type { InspirationPrompt };

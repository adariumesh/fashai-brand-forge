
import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Check, Eye, Sparkles } from 'lucide-react';

interface StyleExample {
  id: string;
  name: string;
  description: string;
  exampleImage: string;
  tags: string[];
  prompt: string;
}

const STYLE_EXAMPLES: StyleExample[] = [
  {
    id: 'vector-art',
    name: 'Vector Art',
    description: 'Clean geometric shapes and bold colors',
    exampleImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=300&h=300&fit=crop',
    tags: ['geometric', 'clean', 'bold'],
    prompt: 'vector art style, geometric shapes, clean lines, bold colors, Adobe Illustrator style'
  },
  {
    id: 'grunge-gothic',
    name: 'Grunge Gothic',
    description: 'Dark textures with rebellious edge',
    exampleImage: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300&h=300&fit=crop',
    tags: ['dark', 'textured', 'rebellious'],
    prompt: 'grunge gothic style, dark textures, distressed elements, gothic aesthetics, rebellious edge'
  },
  {
    id: 'anime-pop',
    name: 'Anime Pop',
    description: 'Vibrant Japanese animation style',
    exampleImage: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=300&h=300&fit=crop',
    tags: ['vibrant', 'anime', 'pop'],
    prompt: 'anime pop art style, vibrant colors, Japanese animation influence, pop culture elements'
  },
  {
    id: 'hyper-realism',
    name: 'Hyper Realism',
    description: 'Ultra-detailed photorealistic imagery',
    exampleImage: 'https://images.unsplash.com/photo-1618556450994-a6a128ef0d9d?w=300&h=300&fit=crop',
    tags: ['realistic', 'detailed', 'photo'],
    prompt: 'hyper realistic style, ultra detailed, photorealistic rendering, high definition'
  },
  {
    id: 'cyberpunk-neon',
    name: 'Cyberpunk Neon',
    description: 'Futuristic with glowing neon accents',
    exampleImage: 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=300&fit=crop',
    tags: ['futuristic', 'neon', 'cyberpunk'],
    prompt: 'cyberpunk style, neon lights, futuristic elements, glowing accents, tech noir'
  },
  {
    id: 'vintage-retro',
    name: 'Vintage Retro',
    description: 'Classic 70s-80s throwback aesthetics',
    exampleImage: 'https://images.unsplash.com/photo-1541963463532-d68292c34d19?w=300&h=300&fit=crop',
    tags: ['vintage', 'retro', 'classic'],
    prompt: 'vintage retro style, 70s 80s aesthetics, classic design elements, nostalgic feel'
  },
  {
    id: 'watercolor-splash',
    name: 'Watercolor Splash',
    description: 'Soft artistic paint bleeds and flows',
    exampleImage: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300&h=300&fit=crop',
    tags: ['artistic', 'soft', 'flowing'],
    prompt: 'watercolor style, paint splashes, soft bleeds, artistic flows, organic textures'
  },
  {
    id: 'minimalist-zen',
    name: 'Minimalist Zen',
    description: 'Clean simple lines with zen philosophy',
    exampleImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=300&h=300&fit=crop',
    tags: ['minimal', 'clean', 'zen'],
    prompt: 'minimalist zen style, clean simple lines, zen philosophy, peaceful simplicity'
  },
  {
    id: 'street-art',
    name: 'Street Art',
    description: 'Urban graffiti and spray paint style',
    exampleImage: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=300&h=300&fit=crop',
    tags: ['urban', 'graffiti', 'street'],
    prompt: 'street art style, urban graffiti, spray paint effects, street culture'
  },
  {
    id: 'psychedelic',
    name: 'Psychedelic',
    description: 'Trippy patterns and surreal colors',
    exampleImage: 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=300&fit=crop',
    tags: ['trippy', 'surreal', 'colorful'],
    prompt: 'psychedelic style, trippy patterns, surreal colors, kaleidoscopic effects'
  },
  {
    id: 'abstract-geometric',
    name: 'Abstract Geometric',
    description: 'Non-representational shapes and forms',
    exampleImage: 'https://images.unsplash.com/photo-1541963463532-d68292c34d19?w=300&h=300&fit=crop',
    tags: ['abstract', 'geometric', 'modern'],
    prompt: 'abstract geometric style, non-representational shapes, modern geometric forms'
  },
  {
    id: 'pop-art',
    name: 'Pop Art',
    description: 'Bold Andy Warhol inspired designs',
    exampleImage: 'https://images.unsplash.com/photo-1618556450994-a6a128ef0d9d?w=300&h=300&fit=crop',
    tags: ['bold', 'pop', 'iconic'],
    prompt: 'pop art style, Andy Warhol inspired, bold colors, iconic imagery'
  },
  {
    id: 'gothic-dark',
    name: 'Gothic Dark',
    description: 'Dark medieval inspired aesthetics',
    exampleImage: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300&h=300&fit=crop',
    tags: ['dark', 'gothic', 'medieval'],
    prompt: 'gothic dark style, medieval inspired, dark aesthetics, ornate details'
  },
  {
    id: 'techno-futurism',
    name: 'Techno Futurism',
    description: 'High-tech digital future concepts',
    exampleImage: 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=300&fit=crop',
    tags: ['futuristic', 'tech', 'digital'],
    prompt: 'techno futurism style, high-tech elements, digital future concepts, advanced technology'
  },
  {
    id: 'hand-drawn',
    name: 'Hand Drawn',
    description: 'Organic sketched illustration style',
    exampleImage: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=300&h=300&fit=crop',
    tags: ['organic', 'sketched', 'illustration'],
    prompt: 'hand drawn style, organic sketches, illustration techniques, artistic imperfections'
  },
  {
    id: 'neon-synthwave',
    name: 'Neon Synthwave',
    description: 'Retro-futuristic 80s inspired neon',
    exampleImage: 'https://images.unsplash.com/photo-1541963463532-d68292c34d19?w=300&h=300&fit=crop',
    tags: ['neon', 'synthwave', '80s'],
    prompt: 'neon synthwave style, retro-futuristic 80s, glowing neon colors, synthwave aesthetics'
  }
];

interface StyleExampleProps {
  name: string;
  description: string;
  imageUrl: string;
  isSelected: boolean;
  onClick: () => void;
}

export const StyleExample = ({ name, description, imageUrl, isSelected, onClick }: StyleExampleProps) => {
  return (
    <Card 
      className={`cursor-pointer transition-all duration-200 hover:scale-105 ${
        isSelected 
          ? 'ring-2 ring-promptheos-gold border-promptheos-gold shadow-lg' 
          : 'border-promptheos-gold/20 hover:border-promptheos-gold/40'
      }`}
      onClick={onClick}
    >
      <CardContent className="p-3">
        <div className="aspect-square mb-2 rounded-lg overflow-hidden bg-promptheos-cloud-grey/20">
          <img 
            src={imageUrl} 
            alt={name}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = `https://via.placeholder.com/120x120/E5E7EB/6B7280?text=${name.split(' ')[0]}`;
            }}
          />
        </div>
        <h4 className="font-semibold text-sm text-promptheos-charcoal mb-1">{name}</h4>
        <p className="text-xs text-promptheos-muted-blue">{description}</p>
      </CardContent>
    </Card>
  );
};

interface StyleGridProps {
  selectedStyles: string[];
  onStyleToggle: (styleId: string) => void;
  onPreview?: (style: StyleExample) => void;
}

export const StyleGrid = ({ selectedStyles, onStyleToggle, onPreview }: StyleGridProps) => {
  const [hoveredStyle, setHoveredStyle] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-2xl font-bold text-promptheos-charcoal mb-2 flex items-center justify-center gap-2">
          <Sparkles className="w-6 h-6 text-promptheos-gold" />
          AI Style Presets
        </h3>
        <p className="text-promptheos-muted-blue">
          Choose visual styles to enhance your design. See examples of each style below.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {STYLE_EXAMPLES.map((style) => {
          const isSelected = selectedStyles.includes(style.id);
          
          return (
            <Card 
              key={style.id}
              className={`cursor-pointer transition-all duration-300 ${
                isSelected 
                  ? 'ring-2 ring-promptheos-gold border-promptheos-gold bg-promptheos-gold/5' 
                  : 'border-promptheos-gold/20 hover:border-promptheos-gold/50'
              }`}
              onClick={() => onStyleToggle(style.id)}
              onMouseEnter={() => setHoveredStyle(style.id)}
              onMouseLeave={() => setHoveredStyle(null)}
            >
              <CardContent className="p-3">
                <div className="relative">
                  <div className="aspect-square rounded-lg overflow-hidden mb-3 bg-gray-100">
                    <img 
                      src={style.exampleImage} 
                      alt={style.name}
                      className="w-full h-full object-cover"
                    />
                    
                    {isSelected && (
                      <div className="absolute inset-0 bg-promptheos-gold/20 flex items-center justify-center">
                        <div className="bg-promptheos-gold rounded-full p-2">
                          <Check className="w-4 h-4 text-white" />
                        </div>
                      </div>
                    )}

                    {hoveredStyle === style.id && onPreview && (
                      <div className="absolute top-2 right-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          className="p-2 h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPreview(style);
                          }}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="text-center">
                    <h4 className="font-semibold text-promptheos-charcoal text-sm mb-1">
                      {style.name}
                    </h4>
                    <p className="text-xs text-promptheos-muted-blue mb-2">
                      {style.description}
                    </p>
                    
                    <div className="flex flex-wrap gap-1 justify-center">
                      {style.tags.slice(0, 2).map((tag) => (
                        <Badge 
                          key={tag} 
                          variant="outline" 
                          className="text-xs px-1 py-0.5"
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {selectedStyles.length > 0 && (
        <Card className="bg-promptheos-gold/5 border-promptheos-gold/30">
          <CardContent className="p-4">
            <h4 className="font-semibold text-promptheos-charcoal mb-2">
              Selected Styles ({selectedStyles.length})
            </h4>
            <div className="flex flex-wrap gap-2">
              {selectedStyles.map((styleId) => {
                const style = STYLE_EXAMPLES.find(s => s.id === styleId);
                if (!style) return null;
                
                return (
                  <Badge 
                    key={styleId}
                    className="bg-promptheos-gold text-promptheos-charcoal"
                  >
                    {style.name}
                  </Badge>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export { STYLE_EXAMPLES };
export type { StyleExample };

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Check, Sparkles, TrendingUp, Crown, Zap } from 'lucide-react';
import type { CommercialStyle } from '@/lib/advancedPromptEnhancer';

interface StyleShowcase {
  id: CommercialStyle;
  name: string;
  description: string;
  emoji: string;
  tags: string[];
  conversionRate: number; // Simulated conversion rate
  popularity: 'trending' | 'popular' | 'premium' | 'new';
  beforeExample: string;
  afterExample: string;
  targetAudience: string[];
}

const STYLE_SHOWCASE: StyleShowcase[] = [
  {
    id: 'photorealistic',
    name: 'Photo Realistic',
    description: 'Ultra-detailed, lifelike designs that look like professional photography',
    emoji: '📸',
    tags: ['professional', 'detailed', 'realistic'],
    conversionRate: 23.5,
    popularity: 'premium',
    beforeExample: 'cat',
    afterExample: 'Photorealistic portrait of a majestic cat, studio lighting, ultra-detailed fur texture, professional photography',
    targetAudience: ['Adults', 'Professionals', 'Pet Lovers']
  },
  {
    id: 'anime-pop',
    name: 'Anime Pop',
    description: 'Vibrant Japanese animation style with pop culture appeal',
    emoji: '🎌',
    tags: ['vibrant', 'anime', 'pop culture'],
    conversionRate: 31.2,
    popularity: 'trending',
    beforeExample: 'dragon',
    afterExample: 'Anime-style dragon, vibrant colors, dynamic pose, cel shading, trending on social media',
    targetAudience: ['Gen-Z', 'Teens', 'Gamers']
  },
  {
    id: 'street-art',
    name: 'Street Art',
    description: 'Urban graffiti style with rebellious edge and cultural relevance',
    emoji: '🎨',
    tags: ['urban', 'edgy', 'cultural'],
    conversionRate: 28.7,
    popularity: 'popular',
    beforeExample: 'lion',
    afterExample: 'Street art lion, spray paint style, urban culture, graffiti aesthetic, wall mural quality',
    targetAudience: ['Young Adults', 'Artists', 'Urban Culture']
  },
  {
    id: 'minimalist-luxury',
    name: 'Luxury Minimal',
    description: 'Clean, elegant designs with premium appeal and sophisticated simplicity',
    emoji: '✨',
    tags: ['elegant', 'premium', 'clean'],
    conversionRate: 19.8,
    popularity: 'premium',
    beforeExample: 'mountain',
    afterExample: 'Minimalist luxury mountain design, clean lines, elegant composition, premium aesthetic',
    targetAudience: ['Professionals', 'Luxury Buyers', 'Minimalists']
  },
  {
    id: 'vintage-retro',
    name: 'Vintage Retro',
    description: 'Nostalgic 70s-80s throwback with classic design elements',
    emoji: '📻',
    tags: ['nostalgic', 'classic', 'timeless'],
    conversionRate: 25.1,
    popularity: 'popular',
    beforeExample: 'sunset',
    afterExample: 'Vintage retro sunset, 70s 80s aesthetic, warm colors, nostalgic feel, classic design',
    targetAudience: ['Millennials', 'Gen-X', 'Vintage Lovers']
  },
  {
    id: 'cyberpunk-neon',
    name: 'Cyberpunk Neon',
    description: 'Futuristic designs with glowing neon effects and tech aesthetics',
    emoji: '💎',
    tags: ['futuristic', 'neon', 'tech'],
    conversionRate: 26.9,
    popularity: 'trending',
    beforeExample: 'skull',
    afterExample: 'Cyberpunk neon skull, glowing effects, futuristic design, tech noir aesthetic, electric blue',
    targetAudience: ['Gamers', 'Tech Enthusiasts', 'Sci-Fi Fans']
  },
  {
    id: 'watercolor-artistic',
    name: 'Watercolor Art',
    description: 'Soft artistic paint effects with organic textures and flowing colors',
    emoji: '🖌️',
    tags: ['artistic', 'soft', 'organic'],
    conversionRate: 21.3,
    popularity: 'popular',
    beforeExample: 'flower',
    afterExample: 'Watercolor artistic flower, soft paint bleeds, organic textures, artistic expression',
    targetAudience: ['Artists', 'Women', 'Creative Types']
  },
  {
    id: 'vector-clean',
    name: 'Vector Clean',
    description: 'Crisp geometric designs with clean lines and scalable graphics',
    emoji: '📐',
    tags: ['geometric', 'clean', 'modern'],
    conversionRate: 18.4,
    popularity: 'new',
    beforeExample: 'logo',
    afterExample: 'Vector clean logo design, geometric precision, scalable graphics, modern aesthetic',
    targetAudience: ['Designers', 'Professionals', 'Tech Workers']
  },
  {
    id: 'fantasy-mystical',
    name: 'Fantasy Mystical',
    description: 'Magical and enchanted designs with otherworldly beauty',
    emoji: '🧙‍♂️',
    tags: ['magical', 'mystical', 'fantasy'],
    conversionRate: 24.6,
    popularity: 'popular',
    beforeExample: 'wizard',
    afterExample: 'Fantasy mystical wizard, magical effects, enchanted atmosphere, otherworldly beauty',
    targetAudience: ['Fantasy Fans', 'Gamers', 'Young Adults']
  },
  {
    id: 'pop-art-bold',
    name: 'Pop Art Bold',
    description: 'Andy Warhol inspired bold colors with iconic imagery',
    emoji: '🎭',
    tags: ['bold', 'iconic', 'colorful'],
    conversionRate: 22.8,
    popularity: 'popular',
    beforeExample: 'portrait',
    afterExample: 'Pop art bold portrait, Andy Warhol style, vibrant colors, iconic imagery, mass appeal',
    targetAudience: ['Art Lovers', 'Millennials', 'Pop Culture Fans']
  },
  {
    id: 'synthwave-80s',
    name: 'Synthwave 80s',
    description: 'Retro-futuristic 80s with neon grids and electronic music vibes',
    emoji: '🌆',
    tags: ['80s', 'synthwave', 'retro-future'],
    conversionRate: 29.4,
    popularity: 'trending',
    beforeExample: 'car',
    afterExample: 'Synthwave 80s car, neon grid, retro-futuristic, Miami Vice aesthetic, electronic music vibe',
    targetAudience: ['80s Fans', 'Gamers', 'Music Lovers']
  },
  {
    id: 'grunge-edgy',
    name: 'Grunge Edgy',
    description: 'Rebellious style with distressed textures and alternative culture',
    emoji: '⚡',
    tags: ['edgy', 'rebellious', 'grunge'],
    conversionRate: 20.7,
    popularity: 'popular',
    beforeExample: 'band logo',
    afterExample: 'Grunge edgy band logo, distressed textures, rebellious spirit, alternative culture aesthetic',
    targetAudience: ['Alternative Music', 'Young Adults', 'Rebels']
  }
];

interface AdvancedStyleGalleryProps {
  selectedStyle?: CommercialStyle;
  onStyleSelect: (style: CommercialStyle) => void;
  showMetrics?: boolean;
}

export const AdvancedStyleGallery = ({ 
  selectedStyle, 
  onStyleSelect, 
  showMetrics = true 
}: AdvancedStyleGalleryProps) => {
  const [hoveredStyle, setHoveredStyle] = useState<CommercialStyle | null>(null);
  const [showBeforeAfter, setShowBeforeAfter] = useState<CommercialStyle | null>(null);

  const getPopularityIcon = (popularity: StyleShowcase['popularity']) => {
    switch (popularity) {
      case 'trending': return <TrendingUp className="w-3 h-3 text-orange-500" />;
      case 'premium': return <Crown className="w-3 h-3 text-purple-500" />;
      case 'new': return <Zap className="w-3 h-3 text-green-500" />;
      default: return null;
    }
  };

  const getPopularityColor = (popularity: StyleShowcase['popularity']) => {
    switch (popularity) {
      case 'trending': return 'border-orange-200 bg-orange-50';
      case 'premium': return 'border-purple-200 bg-purple-50';
      case 'new': return 'border-green-200 bg-green-50';
      default: return 'border-blue-200 bg-blue-50';
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-2xl font-bold text-promptheos-charcoal mb-2 flex items-center justify-center gap-2">
          <Sparkles className="w-6 h-6 text-promptheos-gold" />
          Advanced AI Styles
        </h3>
        <p className="text-promptheos-muted-blue">
          Choose from commercial-grade styles that convert visitors into customers
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {STYLE_SHOWCASE.map((style) => {
          const isSelected = selectedStyle === style.id;
          const isHovered = hoveredStyle === style.id;
          
          return (
            <Card 
              key={style.id}
              className={`cursor-pointer transition-all duration-300 ${
                isSelected 
                  ? 'ring-2 ring-promptheos-gold border-promptheos-gold bg-promptheos-gold/5 scale-105' 
                  : `border-promptheos-gold/20 hover:border-promptheos-gold/50 hover:scale-102 ${getPopularityColor(style.popularity)}`
              }`}
              onClick={() => onStyleSelect(style.id)}
              onMouseEnter={() => setHoveredStyle(style.id)}
              onMouseLeave={() => setHoveredStyle(null)}
            >
              <CardContent className="p-4">
                <div className="space-y-3">
                  {/* Header with emoji and popularity indicator */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{style.emoji}</span>
                      <div>
                        <h4 className="font-semibold text-promptheos-charcoal text-sm">
                          {style.name}
                        </h4>
                        {showMetrics && (
                          <div className="flex items-center gap-1 text-xs text-green-600">
                            <span>{style.conversionRate}% conversion</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {getPopularityIcon(style.popularity)}
                      {isSelected && (
                        <div className="bg-promptheos-gold rounded-full p-1">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-promptheos-muted-blue leading-relaxed">
                    {style.description}
                  </p>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1">
                    {style.tags.map((tag) => (
                      <Badge 
                        key={tag} 
                        variant="outline" 
                        className="text-xs px-1.5 py-0.5 bg-white/50"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>

                  {/* Target Audience */}
                  <div className="text-xs text-promptheos-muted-blue">
                    <span className="font-medium">Popular with:</span> {style.targetAudience.join(', ')}
                  </div>

                  {/* Before/After Example Toggle */}
                  {isHovered && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="w-full text-xs p-1 h-6"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowBeforeAfter(showBeforeAfter === style.id ? null : style.id);
                      }}
                    >
                      {showBeforeAfter === style.id ? 'Hide Enhancement' : 'Show Enhancement'}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Before/After Enhancement Display */}
      {showBeforeAfter && (
        <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-200">
          <CardContent className="p-6">
            <div className="space-y-4">
              <h4 className="font-semibold text-promptheos-charcoal flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-500" />
                Prompt Enhancement Example
              </h4>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-sm font-medium text-red-600">❌ Basic Prompt:</div>
                  <div className="bg-red-50 border border-red-200 rounded p-3 text-sm">
                    "{STYLE_SHOWCASE.find(s => s.id === showBeforeAfter)?.beforeExample}"
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="text-sm font-medium text-green-600">✨ Enhanced Prompt:</div>
                  <div className="bg-green-50 border border-green-200 rounded p-3 text-sm">
                    "{STYLE_SHOWCASE.find(s => s.id === showBeforeAfter)?.afterExample}"
                  </div>
                </div>
              </div>
              
              <div className="text-xs text-promptheos-muted-blue text-center bg-white/50 rounded p-2">
                💡 Our AI automatically transforms simple prompts into detailed, commercially optimized descriptions for stunning results
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Selected Style Summary */}
      {selectedStyle && (
        <Card className="bg-promptheos-gold/5 border-promptheos-gold/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl">
                {STYLE_SHOWCASE.find(s => s.id === selectedStyle)?.emoji}
              </span>
              <div>
                <h4 className="font-semibold text-promptheos-charcoal">
                  {STYLE_SHOWCASE.find(s => s.id === selectedStyle)?.name} Selected
                </h4>
                <p className="text-sm text-promptheos-muted-blue">
                  Your designs will use {STYLE_SHOWCASE.find(s => s.id === selectedStyle)?.description.toLowerCase()}
                </p>
              </div>
              {showMetrics && (
                <div className="ml-auto text-right">
                  <div className="text-sm font-medium text-green-600">
                    {STYLE_SHOWCASE.find(s => s.id === selectedStyle)?.conversionRate}%
                  </div>
                  <div className="text-xs text-promptheos-muted-blue">conversion rate</div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export { STYLE_SHOWCASE };
export type { StyleShowcase };
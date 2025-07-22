
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Heart, 
  Eye, 
  Sparkles, 
  TrendingUp, 
  Palette, 
  Zap,
  Crown,
  Star
} from 'lucide-react';

interface InspirationDesign {
  id: string;
  title: string;
  imageUrl: string;
  category: string;
  style: string;
  likes: number;
  views: number;
  trending: boolean;
  prompt?: string;
}

const INSPIRATION_DESIGNS: InspirationDesign[] = [
  {
    id: 'cosmic-wolf',
    title: 'Cosmic Wolf Howling',
    imageUrl: '/api/placeholder/300/300',
    category: 'Animals',
    style: 'Digital Art',
    likes: 2847,
    views: 12340,
    trending: true,
    prompt: 'Majestic wolf howling at cosmic moon with nebula background'
  },
  {
    id: 'vintage-sunset',
    title: 'Retro Sunset Vibes',
    imageUrl: '/api/placeholder/300/300',
    category: 'Vintage',
    style: 'Retro',
    likes: 1923,
    views: 8765,
    trending: false,
    prompt: 'Vintage sunset with palm trees in retro synthwave style'
  },
  {
    id: 'geometric-mandala',
    title: 'Sacred Geometry',
    imageUrl: '/api/placeholder/300/300',
    category: 'Abstract',
    style: 'Geometric',
    likes: 3456,
    views: 15678,
    trending: true,
    prompt: 'Intricate mandala with sacred geometry patterns'
  },
  {
    id: 'street-art-skull',
    title: 'Urban Skull Art',
    imageUrl: '/api/placeholder/300/300',
    category: 'Street Art',
    style: 'Grunge',
    likes: 2134,
    views: 9876,
    trending: false,
    prompt: 'Graffiti style skull with urban street art elements'
  },
  {
    id: 'minimalist-mountain',
    title: 'Mountain Silhouette',
    imageUrl: '/api/placeholder/300/300',
    category: 'Nature',
    style: 'Minimalist',
    likes: 1789,
    views: 7654,
    trending: false,
    prompt: 'Minimalist mountain landscape silhouette'
  },
  {
    id: 'cyber-dragon',
    title: 'Neon Dragon',
    imageUrl: '/api/placeholder/300/300',
    category: 'Fantasy',
    style: 'Cyberpunk',
    likes: 4521,
    views: 18903,
    trending: true,
    prompt: 'Cyberpunk dragon with neon lights and futuristic elements'
  }
];

interface InspirationGalleryProps {
  onDesignSelect?: (design: InspirationDesign) => void;
}

export const InspirationGallery = ({ onDesignSelect }: InspirationGalleryProps) => {
  const handleUsePrompt = (design: InspirationDesign) => {
    if (design.prompt && onDesignSelect) {
      onDesignSelect(design);
    } else if (design.prompt) {
      // Navigate to design page with prompt
      window.location.href = `/design?prompt=${encodeURIComponent(design.prompt)}`;
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-promptheos-charcoal mb-2">
          Design Inspiration
        </h2>
        <p className="text-promptheos-muted-blue">
          Discover trending designs and get inspired for your next creation
        </p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {INSPIRATION_DESIGNS.map((design) => (
          <Card key={design.id} className="group hover:shadow-xl transition-all duration-300 overflow-hidden">
            <div className="relative">
              <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden">
                <img 
                  src={design.imageUrl} 
                  alt={design.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              
              {design.trending && (
                <Badge className="absolute top-3 left-3 bg-red-500 text-white">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  Trending
                </Badge>
              )}
              
              <div className="absolute top-3 right-3">
                <Button
                  size="sm"
                  variant="secondary"
                  className="bg-white/90 hover:bg-white text-gray-700"
                >
                  <Heart className="w-4 h-4" />
                </Button>
              </div>

              {/* Hover overlay */}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 flex items-center justify-center">
                <Button
                  onClick={() => handleUsePrompt(design)}
                  className="opacity-0 group-hover:opacity-100 transition-all duration-300 gold-gradient text-promptheos-charcoal font-semibold"
                  disabled={!design.prompt}
                >
                  <Zap className="w-4 h-4 mr-2" />
                  Use This Prompt
                </Button>
              </div>
            </div>

            <CardContent className="p-4 space-y-3">
              <div>
                <h3 className="font-bold text-lg text-promptheos-charcoal mb-1">
                  {design.title}
                </h3>
                
                <div className="flex items-center gap-2 mb-2">
                  <Badge className="text-xs bg-blue-100 text-blue-800">
                    {design.category}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    <Palette className="w-3 h-3 mr-1" />
                    {design.style}
                  </Badge>
                </div>

                {design.prompt && (
                  <p className="text-xs text-gray-600 italic">
                    "{design.prompt}"
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between text-sm text-gray-500 pt-2 border-t">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    <Heart className="w-4 h-4" />
                    <span>{design.likes.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Eye className="w-4 h-4" />
                    <span>{design.views.toLocaleString()}</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-1 text-yellow-500">
                  <Star className="w-4 h-4 fill-current" />
                  <span className="text-xs">4.8</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="text-center pt-6">
        <Button 
          size="lg"
          className="gold-gradient text-promptheos-charcoal font-semibold"
        >
          <Crown className="w-5 h-5 mr-2" />
          Create Your Own Design
        </Button>
      </div>
    </div>
  );
};

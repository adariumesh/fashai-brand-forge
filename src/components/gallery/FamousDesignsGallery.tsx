
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heart, Eye, Download, Sparkles } from 'lucide-react';

interface FamousDesign {
  id: string;
  title: string;
  designer: string;
  imageUrl: string;
  category: string;
  year: number;
  description: string;
  likes: number;
  views: number;
  isIconic: boolean;
}

const FAMOUS_DESIGNS: FamousDesign[] = [
  {
    id: 'i-love-ny',
    title: 'I ❤ NY',
    designer: 'Milton Glaser',
    imageUrl: '/api/placeholder/300/300',
    category: 'Typography',
    year: 1977,
    description: 'The iconic tourism campaign that became a cultural phenomenon',
    likes: 15420,
    views: 89234,
    isIconic: true
  },
  {
    id: 'che-guevara',
    title: 'Che Guevara Portrait',
    designer: 'Jim Fitzpatrick',
    imageUrl: '/api/placeholder/300/300',
    category: 'Portrait',
    year: 1968,
    description: 'Revolutionary portrait that became a symbol of rebellion',
    likes: 12890,
    views: 67543,
    isIconic: true
  },
  {
    id: 'smiley-face',
    title: 'Smiley Face',
    designer: 'Harvey Ball',
    imageUrl: '/api/placeholder/300/300',
    category: 'Icon',
    year: 1963,
    description: 'Simple design that spread happiness worldwide',
    likes: 18750,
    views: 95632,
    isIconic: true
  },
  {
    id: 'keep-calm',
    title: 'Keep Calm and Carry On',
    designer: 'British Government',
    imageUrl: '/api/placeholder/300/300',
    category: 'Motivational',
    year: 1939,
    description: 'WWII poster that became a modern meme template',
    likes: 9876,
    views: 54321,
    isIconic: true
  },
  {
    id: 'rolling-stones',
    title: 'Rolling Stones Tongue',
    designer: 'John Pasche',
    imageUrl: '/api/placeholder/300/300',
    category: 'Band Merch',
    year: 1970,
    description: 'Rock and roll logo that defined music merchandise',
    likes: 14235,
    views: 76543,
    isIconic: true
  },
  {
    id: 'obama-hope',
    title: 'Obama Hope Poster',
    designer: 'Shepard Fairey',
    imageUrl: '/api/placeholder/300/300',
    category: 'Political',
    year: 2008,
    description: 'Campaign poster that became a political art icon',
    likes: 11567,
    views: 63289,
    isIconic: true
  }
];

export const FamousDesignsGallery = () => {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-promptheos-charcoal mb-2">
          Iconic T-Shirt Designs
        </h2>
        <p className="text-promptheos-muted-blue">
          Learn from the greatest designs in history
        </p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {FAMOUS_DESIGNS.map((design) => (
          <Card key={design.id} className="group hover:shadow-xl transition-all duration-300 overflow-hidden">
            <div className="relative">
              <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden">
                <img 
                  src={design.imageUrl} 
                  alt={design.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              
              {design.isIconic && (
                <Badge className="absolute top-3 left-3 bg-promptheos-gold/90 text-promptheos-charcoal">
                  <Sparkles className="w-3 h-3 mr-1" />
                  Iconic
                </Badge>
              )}
              
              <div className="absolute top-3 right-3 flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  className="bg-white/90 hover:bg-white text-gray-700"
                >
                  <Heart className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="bg-white/90 hover:bg-white text-gray-700"
                >
                  <Download className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <CardContent className="p-6 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-lg text-promptheos-charcoal">
                    {design.title}
                  </h3>
                  <Badge variant="outline" className="text-xs">
                    {design.year}
                  </Badge>
                </div>
                
                <p className="text-sm text-promptheos-muted-blue mb-2">
                  by {design.designer}
                </p>
                
                <Badge className="text-xs bg-blue-100 text-blue-800 mb-3">
                  {design.category}
                </Badge>
                
                <p className="text-sm text-gray-600 leading-relaxed">
                  {design.description}
                </p>
              </div>

              <div className="flex items-center justify-between text-sm text-gray-500 pt-3 border-t">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <Heart className="w-4 h-4" />
                    <span>{design.likes.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Eye className="w-4 h-4" />
                    <span>{design.views.toLocaleString()}</span>
                  </div>
                </div>
                
                <Button 
                  size="sm" 
                  variant="outline"
                  className="border-promptheos-gold/30 text-promptheos-gold hover:bg-promptheos-gold/10"
                >
                  Inspire Me
                </Button>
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
          <Sparkles className="w-5 h-5 mr-2" />
          Create Your Iconic Design
        </Button>
      </div>
    </div>
  );
};

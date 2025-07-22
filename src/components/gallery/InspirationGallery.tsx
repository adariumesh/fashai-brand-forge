
import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface InspirationDesign {
  id: string;
  title: string;
  imageUrl: string;
  tags: string[];
  category: string;
  likes: number;
}

const MOCK_INSPIRATION_DESIGNS: InspirationDesign[] = [
  {
    id: '1',
    title: 'Vintage Dragon',
    imageUrl: '/api/placeholder/300/300',
    tags: ['dragon', 'vintage', 'fire'],
    category: 'Fantasy',
    likes: 234
  },
  {
    id: '2',
    title: 'Minimalist Mountain',
    imageUrl: '/api/placeholder/300/300',
    tags: ['mountain', 'minimalist', 'nature'],
    category: 'Nature',
    likes: 189
  },
  {
    id: '3',
    title: 'Neon Skull',
    imageUrl: '/api/placeholder/300/300',
    tags: ['skull', 'neon', 'cyberpunk'],
    category: 'Dark',
    likes: 456
  }
];

export const InspirationGallery = () => {
  const [designs, setDesigns] = useState<InspirationDesign[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    setDesigns(MOCK_INSPIRATION_DESIGNS);
  }, []);

  const categories = ['All', 'Fantasy', 'Nature', 'Dark', 'Abstract'];

  const filteredDesigns = selectedCategory === 'All' 
    ? designs 
    : designs.filter(design => design.category === selectedCategory);

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-promptheos-charcoal mb-2">
          Get Inspired
        </h2>
        <p className="text-promptheos-muted-blue">
          Browse popular designs and trending styles
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex justify-center gap-2 flex-wrap">
        {categories.map((category) => (
          <Button
            key={category}
            variant={selectedCategory === category ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(category)}
            className="text-sm"
          >
            {category}
          </Button>
        ))}
      </div>

      {/* Design Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDesigns.map((design) => (
          <Card key={design.id} className="overflow-hidden hover:shadow-lg transition-shadow">
            <div className="aspect-square bg-gray-100">
              <img 
                src={design.imageUrl} 
                alt={design.title}
                className="w-full h-full object-cover"
              />
            </div>
            <CardContent className="p-4">
              <h3 className="font-semibold text-promptheos-charcoal mb-2">
                {design.title}
              </h3>
              <div className="flex flex-wrap gap-1 mb-3">
                {design.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="text-xs">
                  {design.category}
                </Badge>
                <span className="text-sm text-gray-500">
                  ❤️ {design.likes}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

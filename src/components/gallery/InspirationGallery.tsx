import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  Sparkles, 
  TrendingUp, 
  Heart, 
  Eye, 
  Download,
  RefreshCw,
  Search,
  Filter,
  Star,
  Zap,
  ArrowRight,
  Users,
  Clock,
  Shuffle
} from 'lucide-react';
import { logger } from '@/utils/logger';
import { supabase } from '@/integrations/supabase/client';

interface InspirationItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  tags: string[];
  likes: number;
  views: number;
  category: 'trending' | 'featured' | 'recent' | 'popular';
  prompt?: string;
  style?: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

// Mock data for inspiration items
const INSPIRATION_ITEMS: InspirationItem[] = [
  {
    id: '1',
    title: 'Cosmic Galaxy Tee',
    description: 'Dreamy space-themed design with vibrant nebula colors',
    imageUrl: 'https://images.unsplash.com/photo-1446776877081-d282a0f896e2?w=400&h=400&fit=crop',
    tags: ['space', 'galaxy', 'cosmic', 'vibrant'],
    likes: 234,
    views: 1250,
    category: 'trending',
    prompt: 'cosmic galaxy with swirling nebula colors, dreamy space theme',
    style: 'artistic',
    difficulty: 'intermediate'
  },
  {
    id: '2',
    title: 'Retro Sunset Vibes',
    description: 'Vintage-inspired design with warm sunset colors and palm trees',
    imageUrl: 'https://images.unsplash.com/photo-1501630834273-4b56042d2667?w=400&h=400&fit=crop',
    tags: ['retro', 'sunset', 'vintage', 'palm trees'],
    likes: 187,
    views: 980,
    category: 'featured',
    prompt: 'retro sunset with palm trees and warm colors, vintage style',
    style: 'vintage',
    difficulty: 'beginner'
  },
  {
    id: '3',
    title: 'Minimalist Mountain Logo',
    description: 'Clean and simple mountain logo design for outdoor enthusiasts',
    imageUrl: 'https://images.unsplash.com/photo-1470770841072-f978cf4aa3eb?w=400&h=400&fit=crop',
    tags: ['minimalist', 'mountain', 'logo', 'outdoor'],
    likes: 312,
    views: 1520,
    category: 'recent',
    prompt: 'minimalist mountain logo, clean and simple design',
    style: 'minimal',
    difficulty: 'beginner'
  },
  {
    id: '4',
    title: 'Cyberpunk Cityscape',
    description: 'Futuristic cityscape design with neon lights and cyberpunk elements',
    imageUrl: 'https://images.unsplash.com/photo-1542398122-5c90975ca592?w=400&h=400&fit=crop',
    tags: ['cyberpunk', 'cityscape', 'neon', 'futuristic'],
    likes: 289,
    views: 1400,
    category: 'popular',
    prompt: 'cyberpunk cityscape with neon lights and futuristic elements',
    style: 'neon',
    difficulty: 'advanced'
  },
  {
    id: '5',
    title: 'Abstract Geometric Art',
    description: 'Modern abstract art design with geometric shapes and vibrant colors',
    imageUrl: 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?w=400&h=400&fit=crop',
    tags: ['abstract', 'geometric', 'art', 'vibrant'],
    likes: 256,
    views: 1300,
    category: 'trending',
    prompt: 'abstract geometric art with vibrant colors and modern shapes',
    style: 'artistic',
    difficulty: 'intermediate'
  },
  {
    id: '6',
    title: 'Street Art Graffiti',
    description: 'Edgy street art design with graffiti elements and urban vibes',
    imageUrl: 'https://images.unsplash.com/photo-1543337444-72c99ca961c5?w=400&h=400&fit=crop',
    tags: ['street art', 'graffiti', 'urban', 'edgy'],
    likes: 211,
    views: 1100,
    category: 'featured',
    prompt: 'street art graffiti with urban vibes and edgy elements',
    style: 'street',
    difficulty: 'intermediate'
  },
  {
    id: '7',
    title: 'Nature Landscape Illustration',
    description: 'Beautiful nature landscape illustration with mountains, trees, and a serene lake',
    imageUrl: 'https://images.unsplash.com/photo-144197423157e-5c4f686e102c?w=400&h=400&fit=crop',
    tags: ['nature', 'landscape', 'illustration', 'serene'],
    likes: 198,
    views: 1020,
    category: 'recent',
    prompt: 'nature landscape illustration with mountains, trees, and a serene lake',
    style: 'artistic',
    difficulty: 'beginner'
  },
  {
    id: '8',
    title: 'Tech Futuristic Design',
    description: 'Sleek and modern tech-inspired design with futuristic elements',
    imageUrl: 'https://images.unsplash.com/photo-1485827404703-87b9841704cd?w=400&h=400&fit=crop',
    tags: ['tech', 'futuristic', 'modern', 'sleek'],
    likes: 275,
    views: 1350,
    category: 'popular',
    prompt: 'tech futuristic design with sleek and modern elements',
    style: 'minimal',
    difficulty: 'advanced'
  }
];

export const InspirationGallery: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'trending' | 'featured' | 'recent' | 'popular'>('all');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [filteredItems, setFilteredItems] = useState<InspirationItem[]>(INSPIRATION_ITEMS);
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    // Filter items based on selected category and tags
    let filtered = INSPIRATION_ITEMS;

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(item => item.category === selectedCategory);
    }

    if (selectedTags.length > 0) {
      filtered = filtered.filter(item =>
        item.tags.some(tag => selectedTags.includes(tag))
      );
    }

    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase();
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(lowerSearchTerm) ||
        item.description.toLowerCase().includes(lowerSearchTerm) ||
        item.tags.some(tag => tag.toLowerCase().includes(lowerSearchTerm))
      );
    }

    setFilteredItems(filtered);
  }, [selectedCategory, selectedTags, searchTerm]);

  const handleUsePrompt = (item: InspirationItem) => {
    if (item.prompt) {
      // Navigate to design page with the prompt pre-filled
      window.location.href = `/design?prompt=${encodeURIComponent(item.prompt)}&style=${item.style || ''}`;
    } else {
      toast({
        title: "Prompt not available",
        description: "This inspiration doesn't have a prompt available to use.",
        variant: "destructive"
      });
    }
  };

  const handleLike = async (itemId: string) => {
    // Simulate liking functionality
    toast({
      title: "Liked! ❤️",
      description: "Added to your favorites",
    });
    
    logger.info('User liked inspiration item', { itemId });
  };

  const categoryIcons = {
    all: Sparkles,
    trending: TrendingUp,
    featured: Star,
    recent: Clock,
    popular: Zap
  };

  const difficultyColors = {
    beginner: 'bg-green-100 text-green-800',
    intermediate: 'bg-yellow-100 text-yellow-800',
    advanced: 'bg-red-100 text-red-800'
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="text-center mb-8">
        <h2 className="text-4xl font-bold text-promptheos-charcoal mb-4">
          Design Inspiration Gallery
        </h2>
        <p className="text-xl text-promptheos-muted-blue">
          Discover trending designs and get inspired for your next creation
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap justify-center gap-3 mb-8">
        {(['all', 'trending', 'featured', 'recent', 'popular'] as const).map((category) => {
          const IconComponent = categoryIcons[category];
          return (
            <Button
              key={category}
              variant={selectedCategory === category ? "default" : "outline"}
              onClick={() => setSelectedCategory(category)}
              className={`flex items-center gap-2 ${
                selectedCategory === category 
                  ? 'gold-gradient text-promptheos-charcoal' 
                  : 'hover:bg-promptheos-gold/10'
              }`}
            >
              <IconComponent className="w-4 h-4" />
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </Button>
          );
        })}
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-promptheos-muted-blue w-4 h-4" />
          <input
            type="text"
            placeholder="Search designs, styles, or tags..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-promptheos-gold/20 rounded-lg focus:ring-2 focus:ring-promptheos-gold/30 focus:border-promptheos-gold/50"
          />
        </div>
        
        <Button variant="outline" className="flex items-center gap-2">
          <Filter className="w-4 h-4" />
          Advanced Filters
        </Button>
        
        <Button variant="outline" className="flex items-center gap-2">
          <Shuffle className="w-4 h-4" />
          Surprise Me
        </Button>
      </div>

      {/* Inspiration Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredItems.map((item) => (
          <Card key={item.id} className="group hover:shadow-lg transition-all duration-300 border-promptheos-gold/20 overflow-hidden">
            <div className="relative">
              <img 
                src={item.imageUrl} 
                alt={item.title}
                className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
              />
              
              {/* Overlay with stats */}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                <div className="flex gap-4 text-white">
                  <div className="flex items-center gap-1">
                    <Heart className="w-4 h-4" />
                    <span className="text-sm">{item.likes}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Eye className="w-4 h-4" />
                    <span className="text-sm">{item.views}</span>
                  </div>
                </div>
              </div>

              {/* Category badge */}
              <Badge 
                className={`absolute top-2 right-2 ${
                  item.category === 'trending' ? 'bg-orange-500' :
                  item.category === 'featured' ? 'bg-purple-500' :
                  item.category === 'popular' ? 'bg-blue-500' :
                  'bg-gray-500'
                } text-white`}
              >
                {item.category}
              </Badge>
            </div>

            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold text-promptheos-charcoal group-hover:text-promptheos-gold transition-colors">
                  {item.title}
                </h3>
                <Badge className={difficultyColors[item.difficulty]}>
                  {item.difficulty}
                </Badge>
              </div>
              
              <p className="text-sm text-promptheos-muted-blue mb-3 line-clamp-2">
                {item.description}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap gap-1 mb-4">
                {item.tags.slice(0, 3).map(tag => (
                  <Badge 
                    key={tag} 
                    variant="outline" 
                    className="text-xs px-2 py-1 border-promptheos-gold/30 text-promptheos-muted-blue hover:bg-promptheos-gold/10 cursor-pointer"
                    onClick={() => {
                      if (!selectedTags.includes(tag)) {
                        setSelectedTags([...selectedTags, tag]);
                      }
                    }}
                  >
                    {tag}
                  </Badge>
                ))}
                {item.tags.length > 3 && (
                  <Badge variant="outline" className="text-xs px-2 py-1 border-promptheos-gold/30 text-promptheos-muted-blue">
                    +{item.tags.length - 3}
                  </Badge>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Button 
                  size="sm" 
                  onClick={() => handleUsePrompt(item)}
                  className="flex-1 gold-gradient hover:gold-glow text-promptheos-charcoal"
                >
                  Use Prompt
                  <ArrowRight className="w-3 h-3 ml-1" />
                </Button>
                
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => handleLike(item.id)}
                  className="border-promptheos-gold/30 hover:bg-promptheos-gold/10"
                >
                  <Heart className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Load More */}
      <div className="text-center mt-12">
        <Button 
          variant="outline" 
          size="lg"
          className="border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Load More Inspiration
        </Button>
      </div>
    </div>
  );
};

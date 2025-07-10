import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { 
  TrendingUp, 
  Fire, 
  Star, 
  Eye, 
  Heart, 
  Share2, 
  ShoppingCart, 
  Clock, 
  Users, 
  Zap,
  Search,
  Filter,
  Grid,
  List,
  Play,
  Crown,
  Award,
  ThumbsUp,
  MessageCircle,
  Bookmark,
  ArrowUp,
  Calendar,
  Target,
  Sparkles
} from 'lucide-react';

interface TrendingDesign {
  id: string;
  title: string;
  description: string;
  prompt: string;
  assetUrl: string;
  mockupUrl: string;
  creator: {
    id: string;
    name: string;
    avatar?: string;
    verified: boolean;
    followerCount: number;
  };
  stats: {
    views: number;
    likes: number;
    shares: number;
    purchases: number;
    comments: number;
    saves: number;
  };
  tags: string[];
  category: string;
  price: number;
  createdAt: string;
  trendingScore: number;
  trendingRank: number;
  isNew: boolean;
  isFeatured: boolean;
  growthRate: number;
}

interface TrendingCategory {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  designCount: number;
  growthRate: number;
  color: string;
}

export const Trending = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [trendingDesigns, setTrendingDesigns] = useState<TrendingDesign[]>([]);
  const [filteredDesigns, setFilteredDesigns] = useState<TrendingDesign[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<'day' | 'week' | 'month'>('week');
  const [sortBy, setSortBy] = useState<'trending' | 'new' | 'popular' | 'sales'>('trending');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showOnlyNew, setShowOnlyNew] = useState(false);

  const navigate = useNavigate();
  const { toast } = useToast();

  // Sample trending categories
  const trendingCategories: TrendingCategory[] = [
    {
      id: 'ai-art',
      name: 'AI Art',
      description: 'AI-generated creative designs',
      icon: <Sparkles className="w-5 h-5" />,
      designCount: 1247,
      growthRate: 45.2,
      color: 'bg-purple-500'
    },
    {
      id: 'minimalist',
      name: 'Minimalist',
      description: 'Clean, simple designs',
      icon: <Target className="w-5 h-5" />,
      designCount: 892,
      growthRate: 23.7,
      color: 'bg-blue-500'
    },
    {
      id: 'street-art',
      name: 'Street Art',
      description: 'Urban and graffiti styles',
      icon: <Crown className="w-5 h-5" />,
      designCount: 634,
      growthRate: 18.9,
      color: 'bg-orange-500'
    },
    {
      id: 'vintage',
      name: 'Vintage',
      description: 'Retro and classic designs',
      icon: <Clock className="w-5 h-5" />,
      designCount: 456,
      growthRate: 12.4,
      color: 'bg-amber-500'
    },
    {
      id: 'typography',
      name: 'Typography',
      description: 'Text-focused designs',
      icon: <Zap className="w-5 h-5" />,
      designCount: 789,
      growthRate: 31.6,
      color: 'bg-green-500'
    },
    {
      id: 'nature',
      name: 'Nature',
      description: 'Natural and organic themes',
      icon: <Award className="w-5 h-5" />,
      designCount: 567,
      growthRate: 15.8,
      color: 'bg-emerald-500'
    }
  ];

  // Sample trending designs data
  const sampleTrendingDesigns: TrendingDesign[] = [
    {
      id: 'trending-1',
      title: 'Neon Dragon Warrior',
      description: 'Cyberpunk-style dragon with glowing neon effects',
      prompt: 'fierce dragon breathing neon fire, cyberpunk style',
      assetUrl: '/designs/neon-dragon.png',
      mockupUrl: '/mockups/neon-dragon-tshirt.jpg',
      creator: {
        id: 'creator-1',
        name: 'Alex Chen',
        avatar: '/avatars/alex.jpg',
        verified: true,
        followerCount: 12400
      },
      stats: {
        views: 25600,
        likes: 1847,
        shares: 234,
        purchases: 89,
        comments: 156,
        saves: 421
      },
      tags: ['cyberpunk', 'dragon', 'neon', 'gaming'],
      category: 'ai-art',
      price: 24.99,
      createdAt: '2024-12-14T10:30:00Z',
      trendingScore: 98.5,
      trendingRank: 1,
      isNew: true,
      isFeatured: true,
      growthRate: 156.7
    },
    {
      id: 'trending-2',
      title: 'Minimalist Mountain Sunset',
      description: 'Clean geometric mountain silhouette at sunset',
      prompt: 'minimalist mountain sunset, geometric shapes',
      assetUrl: '/designs/minimal-mountain.png',
      mockupUrl: '/mockups/minimal-mountain-tshirt.jpg',
      creator: {
        id: 'creator-2',
        name: 'Sarah Kim',
        avatar: '/avatars/sarah.jpg',
        verified: true,
        followerCount: 8900
      },
      stats: {
        views: 18200,
        likes: 1234,
        shares: 178,
        purchases: 156,
        comments: 89,
        saves: 567
      },
      tags: ['minimalist', 'mountain', 'sunset', 'geometric'],
      category: 'minimalist',
      price: 19.99,
      createdAt: '2024-12-13T15:20:00Z',
      trendingScore: 94.2,
      trendingRank: 2,
      isNew: false,
      isFeatured: true,
      growthRate: 89.3
    },
    {
      id: 'trending-3',
      title: 'Urban Graffiti Cat',
      description: 'Street art style cat with spray paint effects',
      prompt: 'cool cat wearing sunglasses, graffiti style',
      assetUrl: '/designs/graffiti-cat.png',
      mockupUrl: '/mockups/graffiti-cat-hoodie.jpg',
      creator: {
        id: 'creator-3',
        name: 'Marcus Johnson',
        avatar: '/avatars/marcus.jpg',
        verified: false,
        followerCount: 3400
      },
      stats: {
        views: 12800,
        likes: 892,
        shares: 134,
        purchases: 67,
        comments: 78,
        saves: 234
      },
      tags: ['street-art', 'cat', 'graffiti', 'urban'],
      category: 'street-art',
      price: 22.99,
      createdAt: '2024-12-12T09:15:00Z',
      trendingScore: 87.6,
      trendingRank: 3,
      isNew: false,
      isFeatured: false,
      growthRate: 67.8
    },
    {
      id: 'trending-4',
      title: 'Retro Wave Synthwave',
      description: 'Vintage 80s synthwave aesthetic with neon grid',
      prompt: 'retro 80s synthwave sunset, neon grid',
      assetUrl: '/designs/retro-wave.png',
      mockupUrl: '/mockups/retro-wave-tshirt.jpg',
      creator: {
        id: 'creator-4',
        name: 'Emma Rodriguez',
        avatar: '/avatars/emma.jpg',
        verified: true,
        followerCount: 15600
      },
      stats: {
        views: 21400,
        likes: 1456,
        shares: 289,
        purchases: 134,
        comments: 167,
        saves: 678
      },
      tags: ['vintage', 'synthwave', '80s', 'retro'],
      category: 'vintage',
      price: 26.99,
      createdAt: '2024-12-11T14:45:00Z',
      trendingScore: 91.8,
      trendingRank: 4,
      isNew: false,
      isFeatured: true,
      growthRate: 78.4
    }
  ];

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    // Load trending designs (in real app, this would be an API call)
    setTrendingDesigns(sampleTrendingDesigns);
  }, [timeRange]);

  useEffect(() => {
    // Filter and sort designs
    let filtered = [...trendingDesigns];

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(design =>
        design.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        design.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        design.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())) ||
        design.creator.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply category filter
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(design => design.category === selectedCategory);
    }

    // Apply new designs filter
    if (showOnlyNew) {
      filtered = filtered.filter(design => design.isNew);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'trending':
          return b.trendingScore - a.trendingScore;
        case 'new':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'popular':
          return b.stats.views - a.stats.views;
        case 'sales':
          return b.stats.purchases - a.stats.purchases;
        default:
          return b.trendingScore - a.trendingScore;
      }
    });

    setFilteredDesigns(filtered);
  }, [trendingDesigns, searchQuery, selectedCategory, sortBy, showOnlyNew]);

  const handleDesignClick = (design: TrendingDesign) => {
    // Navigate to design detail page or product page
    navigate(`/design/${design.id}`, { 
      state: { 
        design,
        fromTrending: true 
      } 
    });
  };

  const handlePurchase = (design: TrendingDesign) => {
    navigate('/place', {
      state: {
        assetUrl: design.assetUrl,
        prompt: design.prompt,
        designTitle: design.title,
        fromTrending: true
      }
    });
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toString();
  };

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 48) return 'Yesterday';
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] flex items-center justify-center">
        <div className="loading-shimmer w-16 h-16 rounded-full bg-[var(--color-surface)]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <Header user={user} />
      
      <div className="container mx-auto px-6 py-8 space-y-8">
        {/* Header Section */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Fire className="w-8 h-8 text-orange-500" />
            <h1 className="text-4xl font-bold">Trending Designs</h1>
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Discover the hottest designs taking the community by storm. From viral AI art to bestselling prints.
          </p>
        </div>

        {/* Trending Categories */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {trendingCategories.map((category) => (
            <Card
              key={category.id}
              className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${
                selectedCategory === category.id ? 'ring-2 ring-blue-500 shadow-lg' : ''
              }`}
              onClick={() => setSelectedCategory(selectedCategory === category.id ? 'all' : category.id)}
            >
              <CardContent className="p-4 text-center">
                <div className={`w-12 h-12 ${category.color} rounded-lg flex items-center justify-center text-white mx-auto mb-3`}>
                  {category.icon}
                </div>
                <h3 className="font-semibold text-sm mb-1">{category.name}</h3>
                <p className="text-xs text-gray-600 mb-2">{formatNumber(category.designCount)} designs</p>
                <Badge variant="outline" className="text-xs">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  +{category.growthRate}%
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters and Search */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search trending designs, creators, or tags..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <div className="flex gap-2">
                <Select value={timeRange} onValueChange={(value: any) => setTimeRange(value)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="day">Today</SelectItem>
                    <SelectItem value="week">This Week</SelectItem>
                    <SelectItem value="month">This Month</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="trending">Trending</SelectItem>
                    <SelectItem value="new">Newest</SelectItem>
                    <SelectItem value="popular">Most Popular</SelectItem>
                    <SelectItem value="sales">Best Selling</SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  variant={viewMode === 'grid' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                >
                  <Grid className="w-4 h-4" />
                </Button>
                
                <Button
                  variant={viewMode === 'list' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-4 mt-4">
              <Button
                variant={showOnlyNew ? 'default' : 'outline'}
                size="sm"
                onClick={() => setShowOnlyNew(!showOnlyNew)}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                New Designs Only
              </Button>

              <div className="text-sm text-gray-600">
                {filteredDesigns.length} design{filteredDesigns.length !== 1 ? 's' : ''} found
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Trending Designs Grid/List */}
        <div className={`grid gap-6 ${
          viewMode === 'grid' 
            ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' 
            : 'grid-cols-1'
        }`}>
          {filteredDesigns.map((design) => (
            <Card key={design.id} className="group cursor-pointer hover:shadow-xl transition-all duration-300">
              <div className="relative">
                {/* Mockup Image */}
                <div 
                  className="aspect-square bg-gray-100 overflow-hidden rounded-t-lg"
                  onClick={() => handleDesignClick(design)}
                >
                  <img
                    src={design.mockupUrl}
                    alt={design.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                </div>
                
                {/* Overlay Badges */}
                <div className="absolute top-3 left-3 flex gap-2">
                  <Badge className="bg-orange-500 text-white">
                    <Fire className="w-3 h-3 mr-1" />
                    #{design.trendingRank}
                  </Badge>
                  {design.isNew && (
                    <Badge className="bg-green-500 text-white">
                      New
                    </Badge>
                  )}
                  {design.isFeatured && (
                    <Badge className="bg-purple-500 text-white">
                      <Crown className="w-3 h-3 mr-1" />
                      Featured
                    </Badge>
                  )}
                </div>

                {/* Quick Actions Overlay */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100 rounded-t-lg">
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => handleDesignClick(design)}>
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => handlePurchase(design)}>
                      <ShoppingCart className="w-4 h-4" />
                    </Button>
                    <Button size="sm" variant="secondary">
                      <Share2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>

              <CardContent className="p-4">
                <div className="space-y-3">
                  {/* Title and Creator */}
                  <div>
                    <h3 className="font-semibold text-lg line-clamp-1 group-hover:text-blue-600 transition-colors">
                      {design.title}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="w-6 h-6 bg-gray-300 rounded-full"></div>
                      <span className="text-sm text-gray-600">{design.creator.name}</span>
                      {design.creator.verified && (
                        <Badge variant="outline" className="text-xs h-4">
                          <Award className="w-2 h-2 mr-1" />
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-4 gap-2 text-xs text-gray-600">
                    <div className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      <span>{formatNumber(design.stats.views)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Heart className="w-3 h-3" />
                      <span>{formatNumber(design.stats.likes)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <ShoppingCart className="w-3 h-3" />
                      <span>{design.stats.purchases}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <ArrowUp className="w-3 h-3 text-green-500" />
                      <span>+{design.growthRate.toFixed(0)}%</span>
                    </div>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1">
                    {design.tags.slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                    {design.tags.length > 3 && (
                      <Badge variant="secondary" className="text-xs">
                        +{design.tags.length - 3}
                      </Badge>
                    )}
                  </div>

                  {/* Price and Time */}
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-lg">${design.price}</div>
                    <div className="text-xs text-gray-500">{getTimeAgo(design.createdAt)}</div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 pt-2">
                    <Button 
                      size="sm" 
                      className="flex-1"
                      onClick={() => handlePurchase(design)}
                    >
                      <ShoppingCart className="w-4 h-4 mr-2" />
                      Buy Now
                    </Button>
                    <Button size="sm" variant="outline">
                      <Heart className="w-4 h-4" />
                    </Button>
                    <Button size="sm" variant="outline">
                      <Bookmark className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Empty State */}
        {filteredDesigns.length === 0 && (
          <Card>
            <CardContent className="p-12 text-center">
              <Search className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No trending designs found</h3>
              <p className="text-gray-600 mb-6">
                Try adjusting your search terms or filters to discover more designs.
              </p>
              <Button onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
                setShowOnlyNew(false);
              }}>
                Clear Filters
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Load More Button */}
        {filteredDesigns.length > 0 && (
          <div className="text-center">
            <Button variant="outline" size="lg">
              Load More Trending Designs
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
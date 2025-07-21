// Design Feed - Pinterest-like gallery with historical art and user creations
import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { designService, type SavedDesign } from '@/lib/designService';
import { FAMOUS_DESIGNS } from '@/data/famousDesigns';
import { 
  Search,
  Heart,
  Eye,
  Share2,
  Download,
  Crown,
  Sparkles,
  TrendingUp,
  Clock,
  User,
  Palette,
  Zap,
  Grid,
  List,
  Filter,
  Star,
  Users,
  History,
  Flame,
  Award
} from 'lucide-react';
import { toast } from 'sonner';

interface FeedItem {
  id: string;
  type: 'historical' | 'user-created';
  title: string;
  imageUrl: string;
  author: string;
  createdAt: string;
  tags: string[];
  style: string;
  views: number;
  likes: number;
  shares: number;
  confidence?: number;
  period?: string;
  movement?: string;
  isIconic?: boolean;
  isTrending?: boolean;
  prompt?: string;
  enhancedPrompt?: string;
}

interface DesignFeedProps {
  initialFilter?: 'all' | 'historical' | 'user-created' | 'trending';
  onDesignSelect?: (item: FeedItem) => void;
  onRecreateDesign?: (prompt: string) => void;
}

export const DesignFeed: React.FC<DesignFeedProps> = ({
  initialFilter = 'all',
  onDesignSelect,
  onRecreateDesign
}) => {
  const { user } = useAuth();
  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState(initialFilter);
  const [sortBy, setSortBy] = useState<'trending' | 'recent' | 'popular' | 'quality'>('trending');
  const [viewMode, setViewMode] = useState<'masonry' | 'grid' | 'list'>('masonry');
  const [likedItems, setLikedItems] = useState<Set<string>>(new Set());

  // Load both historical and user-created designs
  useEffect(() => {
    loadFeedData();
  }, []);

  const loadFeedData = async () => {
    setLoading(true);
    try {
      // Convert historical designs to feed items
      const historicalItems: FeedItem[] = FAMOUS_DESIGNS.map(design => ({
        id: `historical-${design.id}`,
        type: 'historical' as const,
        title: design.title,
        imageUrl: design.imageUrl,
        author: design.artist,
        createdAt: design.year,
        tags: design.tags,
        style: design.style,
        views: design.popularity * 100,
        likes: Math.floor(design.popularity * 10),
        shares: Math.floor(design.popularity * 3),
        period: design.period,
        movement: design.movement,
        isIconic: design.isIconic,
        isTrending: design.isNew
      }));

      // Get user-created designs (sample from all users for community feel)
      let userItems: FeedItem[] = [];
      if (user) {
        try {
          const userDesigns = await designService.getUserDesigns(user, 20);
          userItems = userDesigns.map(design => ({
            id: `user-${design.id}`,
            type: 'user-created' as const,
            title: design.prompt,
            imageUrl: design.asset_url,
            author: 'Community Creator',
            createdAt: design.created_at,
            tags: design.marketing_tags,
            style: design.style,
            views: design.view_count,
            likes: design.is_favorite ? 1 : 0,
            shares: design.share_count,
            confidence: design.confidence_score,
            prompt: design.prompt,
            enhancedPrompt: design.enhanced_prompt,
            isTrending: new Date(design.created_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          }));
        } catch (error) {
          console.warn('Failed to load user designs:', error);
        }
      }

      // Combine and shuffle for organic feed feel
      const allItems = [...historicalItems, ...userItems];
      const shuffled = allItems.sort(() => Math.random() - 0.5);
      
      setFeedItems(shuffled);
    } catch (error) {
      console.error('Failed to load feed data:', error);
      toast.error('Failed to load design feed');
    } finally {
      setLoading(false);
    }
  };

  // Filter and sort feed items
  useEffect(() => {
    let filtered = [...feedItems];

    // Apply type filter
    if (activeFilter !== 'all') {
      if (activeFilter === 'trending') {
        filtered = filtered.filter(item => item.isTrending);
      } else {
        filtered = filtered.filter(item => item.type === activeFilter);
      }
    }

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())) ||
        item.style.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Sort results
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'recent':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'popular':
          return (b.likes + b.views) - (a.likes + a.views);
        case 'quality':
          return (b.confidence || 0) - (a.confidence || 0);
        case 'trending':
        default:
          // Trending algorithm: recent + engagement + quality
          const scoreA = (a.isTrending ? 100 : 0) + a.likes * 10 + a.views + (a.confidence || 0) * 50;
          const scoreB = (b.isTrending ? 100 : 0) + b.likes * 10 + b.views + (b.confidence || 0) * 50;
          return scoreB - scoreA;
      }
    });

    setFilteredItems(filtered);
  }, [feedItems, activeFilter, searchQuery, sortBy]);

  const handleLike = (itemId: string) => {
    const newLiked = new Set(likedItems);
    if (newLiked.has(itemId)) {
      newLiked.delete(itemId);
    } else {
      newLiked.add(itemId);
    }
    setLikedItems(newLiked);

    // Update item likes count optimistically
    setFeedItems(items => items.map(item => 
      item.id === itemId 
        ? { ...item, likes: item.likes + (newLiked.has(itemId) ? 1 : -1) }
        : item
    ));

    toast.success(newLiked.has(itemId) ? 'Added to favorites!' : 'Removed from favorites');
  };

  const handleShare = (item: FeedItem) => {
    if (navigator.share) {
      navigator.share({
        title: item.title,
        text: `Check out this amazing design by ${item.author}!`,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard!');
    }

    // Update share count
    setFeedItems(items => items.map(i => 
      i.id === item.id ? { ...i, shares: i.shares + 1 } : i
    ));
  };

  const handleRecreate = (item: FeedItem) => {
    if (onRecreateDesign) {
      const prompt = item.prompt || item.enhancedPrompt || `${item.style} style artwork inspired by ${item.title}`;
      onRecreateDesign(prompt);
      toast.success(`Creating AI design inspired by ${item.title}!`);
    }
  };

  const getFilterCounts = () => ({
    all: feedItems.length,
    historical: feedItems.filter(item => item.type === 'historical').length,
    'user-created': feedItems.filter(item => item.type === 'user-created').length,
    trending: feedItems.filter(item => item.isTrending).length
  });

  const filterCounts = getFilterCounts();

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[3/4] bg-gray-200 rounded-lg"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-promptheos-charcoal flex items-center gap-2">
              <Sparkles className="w-7 h-7 text-promptheos-gold" />
              Design Feed
            </h1>
            <p className="text-promptheos-muted-blue">
              Discover masterpieces from history and amazing community creations
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === 'masonry' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('masonry')}
            >
              <Grid className="w-4 h-4" />
              Masonry
            </Button>
            <Button
              variant={viewMode === 'grid' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('grid')}
            >
              <Grid className="w-4 h-4" />
              Grid
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('list')}
            >
              <List className="w-4 h-4" />
              List
            </Button>
          </div>
        </div>

        {/* Search and Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search designs, artists, styles..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <div className="flex gap-2">
                <Select value={sortBy} onValueChange={(value: 'trending' | 'recent' | 'popular' | 'quality') => setSortBy(value)}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="trending">
                      <div className="flex items-center gap-2">
                        <Flame className="w-4 h-4" />
                        Trending
                      </div>
                    </SelectItem>
                    <SelectItem value="recent">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        Recent
                      </div>
                    </SelectItem>
                    <SelectItem value="popular">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" />
                        Popular
                      </div>
                    </SelectItem>
                    <SelectItem value="quality">
                      <div className="flex items-center gap-2">
                        <Star className="w-4 h-4" />
                        Quality
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Filter Tabs */}
        <Tabs value={activeFilter} onValueChange={(value: 'all' | 'historical' | 'user-created' | 'trending') => setActiveFilter(value)}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="all" className="flex items-center gap-2">
              <Grid className="w-4 h-4" />
              All ({filterCounts.all})
            </TabsTrigger>
            <TabsTrigger value="trending" className="flex items-center gap-2">
              <Flame className="w-4 h-4" />
              Trending ({filterCounts.trending})
            </TabsTrigger>
            <TabsTrigger value="historical" className="flex items-center gap-2">
              <History className="w-4 h-4" />
              Masters ({filterCounts.historical})
            </TabsTrigger>
            <TabsTrigger value="user-created" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Community ({filterCounts['user-created']})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          {filteredItems.length} design{filteredItems.length !== 1 ? 's' : ''} found
        </p>
        
        {(activeFilter !== 'all' || searchQuery) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setActiveFilter('all');
              setSearchQuery('');
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {/* Feed Grid */}
      <div className={`
        ${viewMode === 'masonry' ? 'columns-1 md:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4' :
          viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4' :
          'space-y-4'
        }
      `}>
        {filteredItems.map((item, index) => (
          <Card 
            key={item.id} 
            className={`group cursor-pointer hover:shadow-lg transition-all duration-300 ${
              viewMode === 'masonry' ? 'break-inside-avoid mb-4' : ''
            }`}
            onClick={() => onDesignSelect?.(item)}
          >
            <div className="relative">
              {/* Image */}
              <div className={`
                ${viewMode === 'list' ? 'aspect-video' : 'aspect-[3/4]'} 
                bg-gradient-to-br from-gray-200 to-gray-300 rounded-t-lg overflow-hidden
              `}>
                <div className="w-full h-full flex items-center justify-center">
                  <Palette className="w-8 h-8 text-gray-400" />
                </div>
                
                {/* Overlay with actions */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <Button size="sm" variant="secondary">
                    <Eye className="w-4 h-4" />
                  </Button>
                  <Button 
                    size="sm" 
                    variant="secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRecreate(item);
                    }}
                  >
                    <Zap className="w-4 h-4" />
                  </Button>
                  <Button 
                    size="sm" 
                    variant="secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleShare(item);
                    }}
                  >
                    <Share2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              {/* Badges */}
              <div className="absolute top-2 left-2 flex flex-col gap-1">
                {item.type === 'historical' && item.isIconic && (
                  <Badge className="text-xs bg-amber-500 text-white">
                    <Crown className="w-3 h-3 mr-1" />
                    Iconic
                  </Badge>
                )}
                {item.isTrending && (
                  <Badge className="text-xs bg-red-500 text-white">
                    <Flame className="w-3 h-3 mr-1" />
                    Trending
                  </Badge>
                )}
                {item.type === 'user-created' && (
                  <Badge className="text-xs bg-blue-500 text-white">
                    <User className="w-3 h-3 mr-1" />
                    Community
                  </Badge>
                )}
                {item.confidence && item.confidence > 0.8 && (
                  <Badge className="text-xs bg-green-500 text-white">
                    <Star className="w-3 h-3 mr-1" />
                    High Quality
                  </Badge>
                )}
              </div>
              
              {/* Like button */}
              <div className="absolute top-2 right-2">
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-8 h-8 p-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLike(item.id);
                  }}
                >
                  <Heart className={`w-4 h-4 ${likedItems.has(item.id) ? 'fill-red-500 text-red-500' : ''}`} />
                </Button>
              </div>
            </div>
            
            <CardContent className="p-4">
              <div className="space-y-3">
                <div>
                  <h3 className="font-medium text-sm line-clamp-2">{item.title}</h3>
                  <p className="text-xs text-gray-600">
                    by {item.author} 
                    {item.type === 'historical' ? ` • ${item.createdAt}` : 
                     ` • ${new Date(item.createdAt).toLocaleDateString()}`}
                  </p>
                </div>
                
                {/* Style and movement */}
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="text-xs">
                    {item.style}
                  </Badge>
                  {item.movement && (
                    <Badge variant="secondary" className="text-xs">
                      {item.movement}
                    </Badge>
                  )}
                  {item.confidence && (
                    <Badge className="text-xs bg-green-100 text-green-700">
                      {Math.round(item.confidence * 100)}%
                    </Badge>
                  )}
                </div>
                
                {/* Tags */}
                <div className="flex flex-wrap gap-1">
                  {item.tags.slice(0, 3).map((tag, idx) => (
                    <Badge key={idx} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                  {item.tags.length > 3 && (
                    <span className="text-xs text-gray-500">+{item.tags.length - 3}</span>
                  )}
                </div>
                
                {/* Engagement stats */}
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      {item.views.toLocaleString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Heart className="w-3 h-3" />
                      {item.likes}
                    </span>
                    <span className="flex items-center gap-1">
                      <Share2 className="w-3 h-3" />
                      {item.shares}
                    </span>
                  </div>
                  
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 px-2 text-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRecreate(item);
                    }}
                  >
                    <Zap className="w-3 h-3 mr-1" />
                    Recreate
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Load more button */}
      {filteredItems.length > 0 && (
        <div className="text-center pt-8">
          <Button 
            variant="outline" 
            size="lg"
            onClick={loadFeedData}
          >
            Load More Designs
          </Button>
        </div>
      )}
    </div>
  );
};
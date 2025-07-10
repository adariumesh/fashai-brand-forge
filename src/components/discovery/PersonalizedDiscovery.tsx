import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { trendingAlgorithm, TrendingItem } from '@/lib/trendingAlgorithm';
import {
  TrendingUp,
  TrendingDown,
  Fire,
  Star,
  Eye,
  Heart,
  ShoppingCart,
  Users,
  Clock,
  Search,
  Filter,
  RefreshCw,
  Sparkles,
  Target,
  Zap,
  ArrowRight,
  ThumbsUp,
  Share2,
  Bookmark,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Grid,
  List,
  Shuffle,
  BarChart3,
  Award,
  Globe,
  Calendar,
  MousePointer
} from 'lucide-react';

interface PersonalizedDiscoveryProps {
  onItemSelect?: (item: TrendingItem) => void;
  onCreatorFollow?: (creatorId: string) => void;
  onCategoryExplore?: (category: string) => void;
  viewMode?: 'grid' | 'list';
  autoRefresh?: boolean;
}

interface DiscoverySection {
  id: string;
  title: string;
  description: string;
  items: TrendingItem[];
  type: 'trending' | 'personalized' | 'emerging' | 'category';
  icon: React.ReactNode;
  refreshInterval?: number;
}

export const PersonalizedDiscovery: React.FC<PersonalizedDiscoveryProps> = ({
  onItemSelect,
  onCreatorFollow,
  onCategoryExplore,
  viewMode = 'grid',
  autoRefresh = true
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('for-you');
  const [searchQuery, setSearchQuery] = useState('');
  const [discoverySections, setDiscoverySections] = useState<DiscoverySection[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [viewModeState, setViewModeState] = useState(viewMode);
  const [refreshing, setRefreshing] = useState(false);
  const [likedItems, setLikedItems] = useState<Set<string>>(new Set());
  const [bookmarkedItems, setBookmarkedItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadDiscoveryData();
    
    if (autoRefresh) {
      const interval = setInterval(loadDiscoveryData, 5 * 60 * 1000); // 5 minutes
      return () => clearInterval(interval);
    }
  }, [activeTab, selectedCategory, autoRefresh]);

  const loadDiscoveryData = async () => {
    try {
      setLoading(true);
      
      let sections: DiscoverySection[] = [];
      
    const [personalizedItems, similarUserItems, categoryItems] = await Promise.all([
      trendingAlgorithm.getPersonalizedTrending(user.id, 20),
      trendingAlgorithm.getTrendingItems(15, undefined, 'medium'),
      trendingAlgorithm.getTrendingCategories(5)
    ]);

    const [trendingItems, emergingItems, categories] = await Promise.all([
      trendingAlgorithm.getTrendingItems(20, undefined, 'medium'),
      trendingAlgorithm.getEmergingTrends(10),
      trendingAlgorithm.getTrendingCategories(3)
    ]);

    switch (activeTab) {
      
      setDiscoverySections(sections);
      
    } catch (error) {
      console.error('Error loading discovery data:', error);
      toast({
        title: "Error Loading Content",
        description: "Failed to load discovery content. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadPersonalizedSections = async (): Promise<DiscoverySection[]> => {
    if (!user) return [];
    
    const [personalizedItems, similarUserItems, categoryItems] = await Promise.all([
      trendingAlgorithm.getPersonalizedTrending(user.id, 20),
      trendingAlgorithm.getTrendingItems(15, undefined, 'medium'),
      trendingAlgorithm.getTrendingCategories(5)
    ]);

    return [
      {
        id: 'personalized',
        title: 'Recommended for You',
        description: 'Based on your interests and activity',
        items: personalizedItems.slice(0, 8),
        type: 'personalized',
        icon: <Target className="w-5 h-5" />,
        refreshInterval: 300
      },
      {
        id: 'similar-users',
        title: 'Popular with Similar Creators',
        description: 'Trending among users with similar tastes',
        items: similarUserItems.slice(0, 6),
        type: 'trending',
        icon: <Users className="w-5 h-5" />,
        refreshInterval: 600
      },
      {
        id: 'category-trending',
        title: 'Trending in Your Categories',
        description: 'Hot content in your favorite categories',
        items: categoryItems.flatMap(cat => cat.trending_items).slice(0, 6),
        type: 'category',
        icon: <BarChart3 className="w-5 h-5" />,
        refreshInterval: 900
      }
    ];
  };

  const loadTrendingSections = async (): Promise<DiscoverySection[]> => {
    const [trendingItems, emergingItems, categories] = await Promise.all([
      trendingAlgorithm.getTrendingItems(20, undefined, 'medium'),
      trendingAlgorithm.getEmergingTrends(10),
      trendingAlgorithm.getTrendingCategories(3)
    ]);

    return [
      {
        id: 'trending-now',
        title: 'Trending Now',
        description: 'Most popular designs right now',
        items: trendingItems.slice(0, 12),
        type: 'trending',
        icon: <Fire className="w-5 h-5" />,
        refreshInterval: 180
      },
      {
        id: 'rising-fast',
        title: 'Rising Fast',
        description: 'Quickly gaining popularity',
        items: emergingItems,
        type: 'emerging',
        icon: <TrendingUp className="w-5 h-5" />,
        refreshInterval: 120
      },
      {
        id: 'category-leaders',
        title: 'Category Leaders',
        description: 'Top performing across categories',
        items: categories.flatMap(cat => cat.trending_items.slice(0, 2)),
        type: 'category',
        icon: <Award className="w-5 h-5" />,
        refreshInterval: 600
      }
    ];
  };

  const loadEmergingSections = async (): Promise<DiscoverySection[]> => {
    const [emergingItems, newCreators, breakoutTrends] = await Promise.all([
      trendingAlgorithm.getEmergingTrends(15),
      trendingAlgorithm.getTrendingItems(10, undefined, 'short'),
      trendingAlgorithm.getTrendingItems(8, undefined, 'medium')
    ]);

    return [
      {
        id: 'emerging-trends',
        title: 'Emerging Trends',
        description: 'Early signals of what\'s next',
        items: emergingItems,
        type: 'emerging',
        icon: <Sparkles className="w-5 h-5" />,
        refreshInterval: 300
      },
      {
        id: 'new-creators',
        title: 'Fresh Voices',
        description: 'New creators making waves',
        items: newCreators.filter(item => {
          const daysOld = (Date.now() - new Date(item.created_at).getTime()) / (1000 * 60 * 60 * 24);
          return daysOld < 30;
        }),
        type: 'trending',
        icon: <Star className="w-5 h-5" />,
        refreshInterval: 900
      },
      {
        id: 'breakout-hits',
        title: 'Breakout Hits',
        description: 'Unexpected viral successes',
        items: breakoutTrends.filter(item => item.velocity > 2),
        type: 'trending',
        icon: <Zap className="w-5 h-5" />,
        refreshInterval: 600
      }
    ];
  };

  const loadCategorySections = async (): Promise<DiscoverySection[]> => {
    const categories = await trendingAlgorithm.getTrendingCategories(10);
    
    return categories.map(category => ({
      id: `category-${category.category}`,
      title: category.category,
      description: `${category.growth_rate > 0 ? '+' : ''}${category.growth_rate.toFixed(1)}% growth`,
      items: category.trending_items,
      type: 'category',
      icon: <Globe className="w-5 h-5" />,
      refreshInterval: 1800
    }));
  };

  const handleItemInteraction = async (item: TrendingItem, action: 'like' | 'bookmark' | 'share') => {
    if (!user) {
      toast({
        title: "Sign In Required",
        description: "Please sign in to interact with content",
        variant: "destructive"
      });
      return;
    }

    try {
      switch (action) {
        case 'like':
          const isLiked = likedItems.has(item.id);
          if (isLiked) {
            setLikedItems(prev => {
              const newSet = new Set(prev);
              newSet.delete(item.id);
              return newSet;
            });
          } else {
            setLikedItems(prev => new Set(prev).add(item.id));
          }
          
          toast({
            title: isLiked ? "Like Removed" : "Liked!",
            description: `${isLiked ? 'Removed from' : 'Added to'} your likes`,
            duration: 2000
          });
          break;
          
        case 'bookmark':
          const isBookmarked = bookmarkedItems.has(item.id);
          if (isBookmarked) {
            setBookmarkedItems(prev => {
              const newSet = new Set(prev);
              newSet.delete(item.id);
              return newSet;
            });
          } else {
            setBookmarkedItems(prev => new Set(prev).add(item.id));
          }
          
          toast({
            title: isBookmarked ? "Bookmark Removed" : "Bookmarked!",
            description: `${isBookmarked ? 'Removed from' : 'Added to'} your bookmarks`,
            duration: 2000
          });
          break;
          
        case 'share':
          if (navigator.share) {
            await navigator.share({
              title: item.title,
              text: item.description,
              url: window.location.href
            });
          } else {
            await navigator.clipboard.writeText(window.location.href);
            toast({
              title: "Link Copied",
              description: "Share link copied to clipboard",
              duration: 2000
            });
          }
          break;
      }
    } catch (error) {
      console.error('Error handling interaction:', error);
      toast({
        title: "Error",
        description: "Failed to process your action. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadDiscoveryData();
    setRefreshing(false);
    toast({
      title: "Refreshed",
      description: "Discovery content has been updated",
      duration: 2000
    });
  };

  const formatEngagementNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const getTimeAgo = (dateString: string): string => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d ago`;
    return `${Math.floor(diffInHours / 168)}w ago`;
  };

  const renderDiscoveryItem = (item: TrendingItem, index: number) => {
    const isLiked = likedItems.has(item.id);
    const isBookmarked = bookmarkedItems.has(item.id);
    
    if (viewModeState === 'list') {
      return (
        <div
          key={item.id}
          className="flex items-center gap-4 p-4 border rounded-lg hover:shadow-md transition-shadow cursor-pointer"
          onClick={() => onItemSelect?.(item)}
        >
          <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden">
            <img 
              src={item.thumbnail_url || '/api/placeholder/64/64'} 
              alt={item.title}
              className="w-full h-full object-cover"
            />
          </div>
          
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-medium text-gray-500">#{index + 1}</span>
              <h3 className="font-medium text-gray-900">{item.title}</h3>
              {item.velocity > 1.5 && (
                <Badge variant="secondary" className="bg-red-100 text-red-800">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  Hot
                </Badge>
              )}
            </div>
            
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span className="flex items-center gap-1">
                <Eye className="w-3 h-3" />
                {formatEngagementNumber(item.engagement_metrics.views)}
              </span>
              <span className="flex items-center gap-1">
                <Heart className="w-3 h-3" />
                {formatEngagementNumber(item.engagement_metrics.likes)}
              </span>
              <span className="flex items-center gap-1">
                <ShoppingCart className="w-3 h-3" />
                {formatEngagementNumber(item.engagement_metrics.purchases)}
              </span>
              <span>{getTimeAgo(item.created_at)}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                handleItemInteraction(item, 'like');
              }}
              className={isLiked ? 'text-red-500' : ''}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                handleItemInteraction(item, 'bookmark');
              }}
              className={isBookmarked ? 'text-blue-500' : ''}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                handleItemInteraction(item, 'share');
              }}
            >
              <Share2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      );
    }
    
    // Grid view
    return (
      <Card
        key={item.id}
        className="group hover:shadow-lg transition-all duration-200 cursor-pointer"
        onClick={() => onItemSelect?.(item)}
      >
        <div className="aspect-square bg-gray-100 rounded-t-lg overflow-hidden relative">
          <img 
            src={item.thumbnail_url || '/api/placeholder/300/300'} 
            alt={item.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
          />
          
          {item.velocity > 1.5 && (
            <div className="absolute top-2 right-2">
              <Badge variant="secondary" className="bg-red-100 text-red-800">
                <Fire className="w-3 h-3 mr-1" />
                Hot
              </Badge>
            </div>
          )}
          
          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
            <div className="flex items-center gap-1 text-white text-sm">
              <Eye className="w-3 h-3" />
              {formatEngagementNumber(item.engagement_metrics.views)}
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleItemInteraction(item, 'like');
                }}
                className={`text-white hover:bg-white/20 ${isLiked ? 'text-red-500' : ''}`}
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
              </Button>
            </div>
          </div>
        </div>
        
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <Avatar className="w-6 h-6">
              <AvatarFallback className="text-xs">
                {item.creator_name?.charAt(0) || 'U'}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-gray-600">{item.creator_name}</span>
          </div>
          
          <h3 className="font-medium text-gray-900 mb-2 line-clamp-2">{item.title}</h3>
          
          <div className="flex items-center justify-between text-sm text-gray-600">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <Heart className="w-3 h-3" />
                {formatEngagementNumber(item.engagement_metrics.likes)}
              </span>
              <span className="flex items-center gap-1">
                <ShoppingCart className="w-3 h-3" />
                {formatEngagementNumber(item.engagement_metrics.purchases)}
              </span>
            </div>
            <span>{getTimeAgo(item.created_at)}</span>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="bg-white rounded-lg p-4">
                <div className="aspect-square bg-gray-200 rounded mb-4"></div>
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Controls */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Discover</h1>
          <p className="text-gray-600">Find trending designs and emerging creators</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search trending..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-64"
            />
          </div>
          
          <Button
            variant="outline"
            onClick={() => setViewModeState(viewModeState === 'grid' ? 'list' : 'grid')}
            className="flex items-center gap-2"
          >
            {viewModeState === 'grid' ? <List className="w-4 h-4" /> : <Grid className="w-4 h-4" />}
            {viewModeState === 'grid' ? 'List' : 'Grid'}
          </Button>
          
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Discovery Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="for-you">For You</TabsTrigger>
          <TabsTrigger value="trending">Trending</TabsTrigger>
          <TabsTrigger value="emerging">Emerging</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
        </TabsList>

        {/* Tab Content */}
        <TabsContent value={activeTab} className="space-y-8">
          {discoverySections.map((section) => (
            <div key={section.id} className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {section.icon}
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">{section.title}</h2>
                    <p className="text-gray-600">{section.description}</p>
                  </div>
                </div>
                
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (section.type === 'category') {
                      onCategoryExplore?.(section.title);
                    }
                  }}
                  className="flex items-center gap-2"
                >
                  See All
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
              
              <div className={viewModeState === 'grid' 
                ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                : "space-y-2"
              }>
                {section.items.map((item, index) => renderDiscoveryItem(item, index))}
              </div>
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
};
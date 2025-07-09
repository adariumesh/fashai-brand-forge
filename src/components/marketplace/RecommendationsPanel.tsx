import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { 
  Sparkles, 
  TrendingUp, 
  Heart, 
  Star, 
  Eye, 
  ShoppingCart, 
  RefreshCw,
  ArrowRight,
  User,
  Clock,
  ThumbsUp,
  ThumbsDown,
  BookmarkPlus,
  Share2,
  MoreHorizontal
} from 'lucide-react';

interface RecommendedDesign {
  id: string;
  title: string;
  description: string;
  base_price: number;
  view_count: number;
  like_count: number;
  purchase_count: number;
  rating: {
    average: number;
    count: number;
  };
  designs: {
    asset_url: string;
    prompt: string;
  };
  profiles: {
    username: string;
    avatar_url: string;
  };
  category: string;
  tags: string[];
  recommendation_score: number;
  created_at: string;
}

interface TrendingDesign {
  id: string;
  title: string;
  base_price: number;
  trend_score: number;
  view_count: number;
  share_count: number;
  viral_score: number;
  designs: {
    asset_url: string;
  };
  profiles: {
    username: string;
  };
  category: string;
  created_at: string;
}

interface SimilarDesign {
  id: string;
  title: string;
  base_price: number;
  similarity_score: number;
  designs: {
    asset_url: string;
  };
  profiles: {
    username: string;
  };
  category: string;
  rating: {
    average: number;
    count: number;
  };
}

interface RecommendationsPanelProps {
  onDesignClick: (design: RecommendedDesign | TrendingDesign | SimilarDesign) => void;
  currentDesignId?: string;
  isVisible?: boolean;
}

export const RecommendationsPanel: React.FC<RecommendationsPanelProps> = ({
  onDesignClick,
  currentDesignId,
  isVisible = true
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [recommendations, setRecommendations] = useState<RecommendedDesign[]>([]);
  const [trending, setTrending] = useState<TrendingDesign[]>([]);
  const [similar, setSimilar] = useState<SimilarDesign[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('recommendations');

  useEffect(() => {
    if (isVisible) {
      loadRecommendations();
      loadTrending();
      if (currentDesignId) {
        loadSimilar();
      }
    }
  }, [isVisible, user, currentDesignId, loadRecommendations, loadSimilar]);

  const loadRecommendations = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const response = await fetch('/api/v1/advanced-marketplace-search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.session?.access_token}`
        },
        body: JSON.stringify({
          action: 'recommendations',
          userId: user.id,
          filters: { limit: 8 }
        })
      });

      if (!response.ok) throw new Error('Failed to load recommendations');
      
      const data = await response.json();
      if (data.success) {
        setRecommendations(data.recommendations || []);
      }
    } catch (error) {
      console.error('Error loading recommendations:', error);
      toast({
        title: "Error",
        description: "Failed to load recommendations",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadTrending = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/v1/advanced-marketplace-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'trending',
          filters: { limit: 8, timeframe: '7d' }
        })
      });

      if (!response.ok) throw new Error('Failed to load trending');
      
      const data = await response.json();
      if (data.success) {
        setTrending(data.trending || []);
      }
    } catch (error) {
      console.error('Error loading trending:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSimilar = async () => {
    if (!currentDesignId) return;
    
    setLoading(true);
    try {
      const response = await fetch('/api/v1/advanced-marketplace-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'similar-designs',
          filters: { designId: currentDesignId, limit: 6 }
        })
      });

      if (!response.ok) throw new Error('Failed to load similar designs');
      
      const data = await response.json();
      if (data.success) {
        setSimilar(data.similar || []);
      }
    } catch (error) {
      console.error('Error loading similar designs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    switch (activeTab) {
      case 'recommendations':
        loadRecommendations();
        break;
      case 'trending':
        loadTrending();
        break;
      case 'similar':
        loadSimilar();
        break;
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price);
  };

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays}d ago`;
    }
  };

  const DesignCard = ({ design, showScore = false, scoreLabel = 'Score' }: { 
    design: RecommendedDesign | TrendingDesign | SimilarDesign; 
    showScore?: boolean; 
    scoreLabel?: string;
  }) => (
    <Card 
      className="group cursor-pointer hover:shadow-lg transition-all duration-200 overflow-hidden"
      onClick={() => onDesignClick(design)}
    >
      <div className="relative">
        <div className="aspect-square bg-gray-100 overflow-hidden">
          <img
            src={design.designs?.asset_url || '/placeholder-design.jpg'}
            alt={design.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
          />
        </div>
        
        {showScore && (
          <div className="absolute top-2 right-2">
            <Badge variant="secondary" className="bg-white/90 text-xs">
              {scoreLabel}: {typeof design.recommendation_score === 'number' 
                ? design.recommendation_score.toFixed(1) 
                : typeof design.trend_score === 'number'
                ? design.trend_score.toFixed(1)
                : design.similarity_score?.toFixed(1) || 'N/A'}
            </Badge>
          </div>
        )}
        
        <div className="absolute bottom-2 right-2 flex items-center gap-1">
          {design.view_count > 0 && (
            <Badge variant="secondary" className="bg-white/90 text-xs">
              <Eye className="w-3 h-3 mr-1" />
              {design.view_count}
            </Badge>
          )}
          {design.like_count > 0 && (
            <Badge variant="secondary" className="bg-white/90 text-xs">
              <Heart className="w-3 h-3 mr-1" />
              {design.like_count}
            </Badge>
          )}
        </div>
      </div>
      
      <CardContent className="p-3">
        <div className="space-y-2">
          <div className="flex items-start justify-between">
            <h4 className="font-medium text-sm truncate pr-2">{design.title}</h4>
            <span className="text-sm font-semibold text-green-600 whitespace-nowrap">
              {formatPrice(design.base_price)}
            </span>
          </div>
          
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center gap-1">
              <User className="w-3 h-3" />
              <span>{design.profiles?.username || 'Anonymous'}</span>
            </div>
            
            {design.rating?.average > 0 && (
              <div className="flex items-center gap-1">
                <Star className="w-3 h-3 fill-current text-yellow-500" />
                <span>{design.rating.average.toFixed(1)}</span>
                <span>({design.rating.count})</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="text-xs">
              {design.category}
            </Badge>
            
            {design.created_at && (
              <span className="text-xs text-gray-500">
                {getTimeAgo(design.created_at)}
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (!isVisible) return null;

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-600" />
            Discover Designs
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="recommendations" className="text-sm">
              For You
            </TabsTrigger>
            <TabsTrigger value="trending" className="text-sm">
              Trending
            </TabsTrigger>
            <TabsTrigger value="similar" className="text-sm">
              Similar
            </TabsTrigger>
          </TabsList>

          {/* Recommendations Tab */}
          <TabsContent value="recommendations" className="space-y-4 mt-4">
            {!user ? (
              <div className="text-center py-8">
                <Sparkles className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-600 mb-4">Sign in to get personalized recommendations</p>
                <Button onClick={() => window.location.href = '/auth'}>
                  Sign In
                </Button>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="aspect-square bg-gray-200 rounded-lg mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded mb-1"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </div>
                ))}
              </div>
            ) : recommendations.length === 0 ? (
              <div className="text-center py-8">
                <Heart className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-600 mb-4">No recommendations yet</p>
                <p className="text-sm text-gray-500">Browse and like designs to get personalized recommendations</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {recommendations.map(design => (
                    <DesignCard
                      key={design.id}
                      design={design}
                      showScore={true}
                      scoreLabel="Match"
                    />
                  ))}
                </div>
                
                <div className="text-center">
                  <Button
                    variant="outline"
                    onClick={() => window.location.href = '/storefront'}
                    className="flex items-center gap-2"
                  >
                    See All Recommendations
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Trending Tab */}
          <TabsContent value="trending" className="space-y-4 mt-4">
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="aspect-square bg-gray-200 rounded-lg mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded mb-1"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </div>
                ))}
              </div>
            ) : trending.length === 0 ? (
              <div className="text-center py-8">
                <TrendingUp className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-600">No trending designs right now</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {trending.map(design => (
                    <DesignCard
                      key={design.id}
                      design={design}
                      showScore={true}
                      scoreLabel="Trend"
                    />
                  ))}
                </div>

                <div className="text-center">
                  <Button
                    variant="outline"
                    onClick={() => window.location.href = '/storefront?sort=trending'}
                    className="flex items-center gap-2"
                  >
                    See All Trending
                    <TrendingUp className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Similar Tab */}
          <TabsContent value="similar" className="space-y-4 mt-4">
            {!currentDesignId ? (
              <div className="text-center py-8">
                <Eye className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-600">Select a design to see similar ones</p>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="aspect-square bg-gray-200 rounded-lg mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded mb-1"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </div>
                ))}
              </div>
            ) : similar.length === 0 ? (
              <div className="text-center py-8">
                <Sparkles className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-600">No similar designs found</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {similar.map(design => (
                    <DesignCard
                      key={design.id}
                      design={design}
                      showScore={true}
                      scoreLabel="Similar"
                    />
                  ))}
                </div>

                <div className="text-center">
                  <Button
                    variant="outline"
                    onClick={() => window.location.href = `/storefront?similar=${currentDesignId}`}
                    className="flex items-center gap-2"
                  >
                    See More Similar
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
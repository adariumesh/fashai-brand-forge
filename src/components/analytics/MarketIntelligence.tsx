import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import {
  TrendingUp,
  TrendingDown,
  Target,
  Award,
  Search,
  Filter,
  Calendar,
  Globe,
  Users,
  ShoppingCart,
  DollarSign,
  Eye,
  Heart,
  Star,
  AlertTriangle,
  CheckCircle,
  Clock,
  Zap,
  BarChart3,
  PieChart,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Download,
  Share2,
  Lightbulb,
  ThumbsUp,
  ThumbsDown
} from 'lucide-react';

interface TrendingCategory {
  id: string;
  name: string;
  growth_rate: number;
  volume: number;
  competition_level: 'low' | 'medium' | 'high';
  opportunity_score: number;
  avg_price: number;
  top_tags: string[];
  seasonal_pattern: number[];
}

interface CompetitorInsight {
  id: string;
  category: string;
  competitor_count: number;
  avg_quality_score: number;
  price_range: { min: number; max: number; avg: number };
  market_share: number;
  growth_trend: number;
  strengths: string[];
  weaknesses: string[];
}

interface SeasonalTrend {
  id: string;
  category: string;
  season: 'spring' | 'summer' | 'fall' | 'winter' | 'holiday';
  peak_months: number[];
  expected_boost: number;
  preparation_time: number;
  historical_data: number[];
  recommendations: string[];
}

interface PricingInsight {
  category: string;
  optimal_price_range: { min: number; max: number };
  current_avg_price: number;
  pricing_elasticity: number;
  competitor_pricing: number[];
  profit_margin: number;
  volume_at_price: { price: number; volume: number }[];
}

interface MarketOpportunity {
  id: string;
  type: 'underserved_niche' | 'trending_style' | 'price_gap' | 'seasonal_timing';
  title: string;
  description: string;
  potential_revenue: number;
  difficulty: 'easy' | 'medium' | 'hard';
  time_to_market: number;
  success_probability: number;
  required_skills: string[];
  market_size: number;
  competition_level: number;
}

interface MarketIntelligenceProps {
  onOpportunitySelect?: (opportunity: MarketOpportunity) => void;
  onTrendAnalysis?: (category: string) => void;
}

export const MarketIntelligence: React.FC<MarketIntelligenceProps> = ({
  onOpportunitySelect,
  onTrendAnalysis
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('trends');
  const [trendingCategories, setTrendingCategories] = useState<TrendingCategory[]>([]);
  const [competitorInsights, setCompetitorInsights] = useState<CompetitorInsight[]>([]);
  const [seasonalTrends, setSeasonalTrends] = useState<SeasonalTrend[]>([]);
  const [pricingInsights, setPricingInsights] = useState<PricingInsight[]>([]);
  const [marketOpportunities, setMarketOpportunities] = useState<MarketOpportunity[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [timeRange, setTimeRange] = useState('30d');
  const [refreshing, setRefreshing] = useState(false);

  const loadMarketData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Load all market intelligence data
      const [
        trendsData,
        competitorData,
        seasonalData,
        pricingData,
        opportunitiesData
      ] = await Promise.all([
        loadTrendingCategories(),
        loadCompetitorInsights(),
        loadSeasonalTrends(),
        loadPricingInsights(),
        loadMarketOpportunities()
      ]);

      setTrendingCategories(trendsData);
      setCompetitorInsights(competitorData);
      setSeasonalTrends(seasonalData);
      setPricingInsights(pricingData);
      setMarketOpportunities(opportunitiesData);
      
    } catch (error) {
      console.error('Error loading market data:', error);
      toast({
        title: "Error Loading Market Data",
        description: "Failed to load market intelligence. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, timeRange, toast]);

  useEffect(() => {
    loadMarketData();
  }, [selectedCategory, timeRange, loadMarketData]);

  const loadTrendingCategories = async (): Promise<TrendingCategory[]> => {
    // Mock trending categories data
    return [
      {
        id: '1',
        name: 'Minimalist Nature',
        growth_rate: 34.5,
        volume: 12847,
        competition_level: 'medium',
        opportunity_score: 8.7,
        avg_price: 28.99,
        top_tags: ['minimal', 'nature', 'clean', 'forest', 'mountains'],
        seasonal_pattern: [100, 120, 140, 160, 180, 200, 190, 170, 150, 130, 110, 105]
      },
      {
        id: '2',
        name: 'Retro Gaming',
        growth_rate: 45.2,
        volume: 8934,
        competition_level: 'high',
        opportunity_score: 7.3,
        avg_price: 24.50,
        top_tags: ['retro', 'gaming', '8-bit', 'arcade', 'pixel'],
        seasonal_pattern: [90, 95, 110, 115, 125, 135, 145, 150, 140, 130, 120, 100]
      },
      {
        id: '3',
        name: 'Abstract Geometry',
        growth_rate: 28.1,
        volume: 15632,
        competition_level: 'low',
        opportunity_score: 9.1,
        avg_price: 32.75,
        top_tags: ['abstract', 'geometric', 'modern', 'pattern', 'shapes'],
        seasonal_pattern: [110, 115, 105, 120, 130, 125, 135, 140, 145, 150, 140, 130]
      }
    ];
  };

  const loadCompetitorInsights = async (): Promise<CompetitorInsight[]> => {
    return [
      {
        id: '1',
        category: 'Minimalist Nature',
        competitor_count: 156,
        avg_quality_score: 7.2,
        price_range: { min: 15.99, max: 45.99, avg: 28.99 },
        market_share: 23.4,
        growth_trend: 12.3,
        strengths: ['High quality', 'Consistent style', 'Good SEO'],
        weaknesses: ['Limited variety', 'Higher prices', 'Slow uploads']
      },
      {
        id: '2',
        category: 'Retro Gaming',
        competitor_count: 234,
        avg_quality_score: 6.8,
        price_range: { min: 12.99, max: 39.99, avg: 24.50 },
        market_share: 18.7,
        growth_trend: 8.9,
        strengths: ['Strong community', 'Nostalgia factor', 'Clear niche'],
        weaknesses: ['Oversaturated', 'Copyright issues', 'Narrow audience']
      }
    ];
  };

  const loadSeasonalTrends = async (): Promise<SeasonalTrend[]> => {
    return [
      {
        id: '1',
        category: 'Beach & Summer',
        season: 'summer',
        peak_months: [6, 7, 8],
        expected_boost: 67.3,
        preparation_time: 8,
        historical_data: [20, 25, 45, 78, 95, 100, 98, 85, 60, 35, 25, 22],
        recommendations: [
          'Start designing in April',
          'Focus on tropical themes',
          'Include vacation motifs',
          'Use bright, vibrant colors'
        ]
      },
      {
        id: '2',
        category: 'Holiday & Christmas',
        season: 'holiday',
        peak_months: [11, 12],
        expected_boost: 145.7,
        preparation_time: 12,
        historical_data: [15, 18, 20, 22, 25, 30, 35, 40, 55, 75, 100, 95],
        recommendations: [
          'Begin preparations in October',
          'Create festive collections',
          'Include gift-ready designs',
          'Use traditional holiday colors'
        ]
      }
    ];
  };

  const loadPricingInsights = async (): Promise<PricingInsight[]> => {
    return [
      {
        category: 'Minimalist Nature',
        optimal_price_range: { min: 24.99, max: 34.99 },
        current_avg_price: 28.99,
        pricing_elasticity: -0.8,
        competitor_pricing: [19.99, 24.99, 29.99, 34.99, 39.99],
        profit_margin: 68.5,
        volume_at_price: [
          { price: 19.99, volume: 180 },
          { price: 24.99, volume: 145 },
          { price: 29.99, volume: 120 },
          { price: 34.99, volume: 85 },
          { price: 39.99, volume: 55 }
        ]
      }
    ];
  };

  const loadMarketOpportunities = async (): Promise<MarketOpportunity[]> => {
    return [
      {
        id: '1',
        type: 'underserved_niche',
        title: 'Pet Portrait Illustrations',
        description: 'Custom pet portraits have high demand but low supply of quality designs',
        potential_revenue: 2450.00,
        difficulty: 'medium',
        time_to_market: 14,
        success_probability: 78.5,
        required_skills: ['illustration', 'pet anatomy', 'portrait style'],
        market_size: 45670,
        competition_level: 2.3
      },
      {
        id: '2',
        type: 'trending_style',
        title: 'Y2K Aesthetic Revival',
        description: 'Early 2000s design elements are trending among Gen Z consumers',
        potential_revenue: 1890.00,
        difficulty: 'easy',
        time_to_market: 7,
        success_probability: 82.1,
        required_skills: ['retro design', 'typography', 'color theory'],
        market_size: 32180,
        competition_level: 4.7
      },
      {
        id: '3',
        type: 'price_gap',
        title: 'Premium Botanical Designs',
        description: 'Gap in high-quality botanical designs in the $35-50 price range',
        potential_revenue: 3200.00,
        difficulty: 'hard',
        time_to_market: 21,
        success_probability: 65.3,
        required_skills: ['botanical illustration', 'scientific accuracy', 'premium design'],
        market_size: 28950,
        competition_level: 1.8
      }
    ];
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadMarketData();
    setRefreshing(false);
    toast({
      title: "Data Refreshed",
      description: "Market intelligence data has been updated",
      duration: 2000
    });
  };

  const getCompetitionColor = (level: string) => {
    switch (level) {
      case 'low':
        return 'bg-green-100 text-green-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'high':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return 'bg-green-100 text-green-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'hard':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getOpportunityTypeIcon = (type: MarketOpportunity['type']) => {
    switch (type) {
      case 'underserved_niche':
        return <Target className="w-4 h-4 text-blue-500" />;
      case 'trending_style':
        return <TrendingUp className="w-4 h-4 text-green-500" />;
      case 'price_gap':
        return <DollarSign className="w-4 h-4 text-purple-500" />;
      case 'seasonal_timing':
        return <Calendar className="w-4 h-4 text-orange-500" />;
      default:
        return <Lightbulb className="w-4 h-4 text-gray-500" />;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="bg-white p-6 rounded-lg">
                <div className="h-4 bg-gray-200 rounded mb-4"></div>
                <div className="h-8 bg-gray-200 rounded"></div>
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
          <h1 className="text-3xl font-bold text-gray-900">Market Intelligence</h1>
          <p className="text-gray-600">Discover trends, opportunities, and competitive insights</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-64"
            />
          </div>
          
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          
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

      {/* Market Intelligence Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="trends">Trending</TabsTrigger>
          <TabsTrigger value="opportunities">Opportunities</TabsTrigger>
          <TabsTrigger value="competition">Competition</TabsTrigger>
          <TabsTrigger value="seasonal">Seasonal</TabsTrigger>
          <TabsTrigger value="pricing">Pricing</TabsTrigger>
        </TabsList>

        {/* Trending Categories Tab */}
        <TabsContent value="trends" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {trendingCategories.map((category) => (
              <Card key={category.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{category.name}</CardTitle>
                    <Badge className={getCompetitionColor(category.competition_level)}>
                      {category.competition_level} competition
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Growth Rate</span>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-green-500" />
                      <span className="font-medium text-green-600">+{category.growth_rate}%</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Volume</span>
                    <span className="font-medium">{category.volume.toLocaleString()}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Avg Price</span>
                    <span className="font-medium">${category.avg_price}</span>
                  </div>
                  
                  <div>
                    <span className="text-sm text-gray-600 block mb-2">Opportunity Score</span>
                    <div className="flex items-center gap-2">
                      <Progress value={category.opportunity_score * 10} className="flex-1" />
                      <span className="font-medium">{category.opportunity_score}/10</span>
                    </div>
                  </div>
                  
                  <div>
                    <span className="text-sm text-gray-600 block mb-2">Top Tags</span>
                    <div className="flex flex-wrap gap-1">
                      {category.top_tags.slice(0, 3).map((tag, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => onTrendAnalysis?.(category.name)}
                  >
                    Analyze Trend
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Market Opportunities Tab */}
        <TabsContent value="opportunities" className="space-y-6">
          <div className="space-y-4">
            {marketOpportunities.map((opportunity) => (
              <Card key={opportunity.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                      {getOpportunityTypeIcon(opportunity.type)}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{opportunity.title}</h3>
                        <Badge className={getDifficultyColor(opportunity.difficulty)}>
                          {opportunity.difficulty}
                        </Badge>
                      </div>
                      
                      <p className="text-gray-600 mb-4">{opportunity.description}</p>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div>
                          <span className="text-sm text-gray-500">Potential Revenue</span>
                          <div className="font-medium text-green-600">
                            ${opportunity.potential_revenue.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <span className="text-sm text-gray-500">Time to Market</span>
                          <div className="font-medium">{opportunity.time_to_market} days</div>
                        </div>
                        <div>
                          <span className="text-sm text-gray-500">Success Rate</span>
                          <div className="font-medium">{opportunity.success_probability}%</div>
                        </div>
                        <div>
                          <span className="text-sm text-gray-500">Market Size</span>
                          <div className="font-medium">{opportunity.market_size.toLocaleString()}</div>
                        </div>
                      </div>
                      
                      <div className="mb-4">
                        <span className="text-sm text-gray-500 block mb-2">Required Skills</span>
                        <div className="flex flex-wrap gap-1">
                          {opportunity.required_skills.map((skill, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <Button 
                          onClick={() => onOpportunitySelect?.(opportunity)}
                          className="flex items-center gap-2"
                        >
                          <Target className="w-4 h-4" />
                          Pursue Opportunity
                        </Button>
                        <Button variant="outline" size="sm">
                          <Share2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Competition Analysis Tab */}
        <TabsContent value="competition" className="space-y-6">
          <div className="space-y-6">
            {competitorInsights.map((insight) => (
              <Card key={insight.id}>
                <CardHeader>
                  <CardTitle>{insight.category} - Competitive Landscape</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-gray-900">{insight.competitor_count}</div>
                      <div className="text-sm text-gray-600">Competitors</div>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-gray-900">{insight.avg_quality_score}/10</div>
                      <div className="text-sm text-gray-600">Avg Quality</div>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-gray-900">${insight.price_range.avg}</div>
                      <div className="text-sm text-gray-600">Avg Price</div>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-gray-900">{insight.market_share}%</div>
                      <div className="text-sm text-gray-600">Market Share</div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <ThumbsUp className="w-4 h-4 text-green-500" />
                        Market Strengths
                      </h4>
                      <ul className="space-y-2">
                        {insight.strengths.map((strength, index) => (
                          <li key={index} className="flex items-center gap-2 text-sm">
                            <CheckCircle className="w-3 h-3 text-green-500" />
                            {strength}
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <ThumbsDown className="w-4 h-4 text-red-500" />
                        Market Gaps
                      </h4>
                      <ul className="space-y-2">
                        {insight.weaknesses.map((weakness, index) => (
                          <li key={index} className="flex items-center gap-2 text-sm">
                            <AlertTriangle className="w-3 h-3 text-red-500" />
                            {weakness}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Seasonal Trends Tab */}
        <TabsContent value="seasonal" className="space-y-6">
          <div className="space-y-6">
            {seasonalTrends.map((trend) => (
              <Card key={trend.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{trend.category}</CardTitle>
                    <Badge variant="outline">{trend.season}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">+{trend.expected_boost}%</div>
                      <div className="text-sm text-gray-600">Expected Boost</div>
                    </div>
                    <div className="text-center p-4 bg-orange-50 rounded-lg">
                      <div className="text-2xl font-bold text-orange-600">{trend.preparation_time}</div>
                      <div className="text-sm text-gray-600">Prep Time (weeks)</div>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <div className="text-2xl font-bold text-purple-600">
                        {trend.peak_months.map(m => new Date(0, m-1).toLocaleString('en', {month: 'short'})).join(', ')}
                      </div>
                      <div className="text-sm text-gray-600">Peak Months</div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Recommendations</h4>
                    <ul className="space-y-2">
                      {trend.recommendations.map((rec, index) => (
                        <li key={index} className="flex items-center gap-2 text-sm">
                          <Lightbulb className="w-3 h-3 text-yellow-500" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Pricing Analysis Tab */}
        <TabsContent value="pricing" className="space-y-6">
          <div className="space-y-6">
            {pricingInsights.map((insight, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle>{insight.category} - Pricing Analysis</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <div className="text-lg font-bold text-green-600">
                        ${insight.optimal_price_range.min} - ${insight.optimal_price_range.max}
                      </div>
                      <div className="text-sm text-gray-600">Optimal Range</div>
                    </div>
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <div className="text-lg font-bold text-blue-600">${insight.current_avg_price}</div>
                      <div className="text-sm text-gray-600">Current Avg</div>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <div className="text-lg font-bold text-purple-600">{insight.profit_margin}%</div>
                      <div className="text-sm text-gray-600">Profit Margin</div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Price vs Volume Analysis</h4>
                    <div className="space-y-2">
                      {insight.volume_at_price.map((point, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                          <span className="font-medium">${point.price}</span>
                          <div className="flex items-center gap-2 flex-1 mx-4">
                            <Progress value={(point.volume / 200) * 100} className="flex-1" />
                            <span className="text-sm text-gray-600">{point.volume} sales</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
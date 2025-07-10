import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Eye,
  Heart,
  ShoppingCart,
  Users,
  Calendar,
  Download,
  Star,
  Target,
  Activity,
  Award,
  Zap,
  Globe,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  RefreshCw,
  FileText,
  Share2
} from 'lucide-react';

interface AnalyticsMetric {
  label: string;
  value: number;
  change: number;
  changeType: 'increase' | 'decrease' | 'neutral';
  trend: number[];
  format: 'currency' | 'number' | 'percentage';
}

interface DesignPerformance {
  id: string;
  title: string;
  thumbnail_url: string;
  views: number;
  likes: number;
  sales: number;
  revenue: number;
  conversion_rate: number;
  created_at: string;
  category: string;
  tags: string[];
}

interface MarketInsight {
  id: string;
  type: 'trend' | 'opportunity' | 'competition' | 'seasonal';
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  actionable: boolean;
  data: Record<string, unknown>;
  created_at: string;
}

interface RevenueBreakdown {
  direct_sales: number;
  marketplace_sales: number;
  royalties: number;
  bonuses: number;
  total: number;
}

interface PerformanceData {
  date: string;
  revenue: number;
  views: number;
  sales: number;
}

interface CreatorAnalyticsDashboardProps {
  userId?: string;
  timeRange?: '7d' | '30d' | '90d' | '1y';
  onExport?: (data: Record<string, unknown>) => void;
}

export const CreatorAnalyticsDashboard: React.FC<CreatorAnalyticsDashboardProps> = ({
  userId,
  timeRange: initialTimeRange = '30d',
  onExport
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState(initialTimeRange);
  const [activeTab, setActiveTab] = useState('overview');
  const [metrics, setMetrics] = useState<AnalyticsMetric[]>([]);
  const [topDesigns, setTopDesigns] = useState<DesignPerformance[]>([]);
  const [marketInsights, setMarketInsights] = useState<MarketInsight[]>([]);
  const [revenueBreakdown, setRevenueBreakdown] = useState<RevenueBreakdown | null>(null);
  const [performanceData, setPerformanceData] = useState<PerformanceData[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [refreshing, setRefreshing] = useState(false);

  const targetUserId = userId || user?.id;

  const loadAnalyticsData = useCallback(async () => {
    if (!targetUserId) return;

    try {
      setLoading(true);
      
      // Load all analytics data in parallel
      const [
        metricsData,
        designsData,
        insightsData,
        revenueData,
        performanceData
      ] = await Promise.all([
        loadMetrics(),
        loadTopDesigns(),
        loadMarketInsights(),
        loadRevenueBreakdown(),
        loadPerformanceData()
      ]);

      setMetrics(metricsData);
      setTopDesigns(designsData);
      setMarketInsights(insightsData);
      setRevenueBreakdown(revenueData);
      setPerformanceData(performanceData);
      
    } catch (error) {
      console.error('Error loading analytics data:', error);
      toast({
        title: "Error Loading Analytics",
        description: "Failed to load analytics data. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [targetUserId, timeRange, selectedCategory, toast]);

  useEffect(() => {
    if (targetUserId) {
      loadAnalyticsData();
    }
  }, [targetUserId, timeRange, selectedCategory, loadAnalyticsData]);

  const loadMetrics = async (): Promise<AnalyticsMetric[]> => {
    // Mock analytics metrics - in production, this would fetch from your analytics service
    return [
      {
        label: 'Total Revenue',
        value: 12543.67,
        change: 15.3,
        changeType: 'increase',
        trend: [100, 120, 140, 135, 160, 180, 175],
        format: 'currency'
      },
      {
        label: 'Design Views',
        value: 45678,
        change: 8.7,
        changeType: 'increase',
        trend: [1000, 1200, 1100, 1400, 1600, 1550, 1700],
        format: 'number'
      },
      {
        label: 'Conversion Rate',
        value: 3.2,
        change: -0.5,
        changeType: 'decrease',
        trend: [3.5, 3.3, 3.4, 3.1, 3.0, 3.2, 3.2],
        format: 'percentage'
      },
      {
        label: 'Active Designs',
        value: 127,
        change: 12,
        changeType: 'increase',
        trend: [110, 115, 118, 120, 125, 127, 127],
        format: 'number'
      },
      {
        label: 'Average Sale Value',
        value: 28.45,
        change: 5.2,
        changeType: 'increase',
        trend: [25, 26, 27, 28, 29, 28, 28.45],
        format: 'currency'
      },
      {
        label: 'Follower Growth',
        value: 23.4,
        change: 18.9,
        changeType: 'increase',
        trend: [15, 18, 20, 22, 21, 23, 23.4],
        format: 'percentage'
      }
    ];
  };

  const loadTopDesigns = async (): Promise<DesignPerformance[]> => {
    try {
      // In production, this would fetch real design performance data
      return [
        {
          id: '1',
          title: 'Sunset Mountain Range',
          thumbnail_url: '/api/placeholder/120/120',
          views: 2341,
          likes: 189,
          sales: 34,
          revenue: 956.78,
          conversion_rate: 1.45,
          created_at: '2024-01-15',
          category: 'nature',
          tags: ['landscape', 'mountains', 'sunset']
        },
        {
          id: '2',
          title: 'Minimalist Geometric',
          thumbnail_url: '/api/placeholder/120/120',
          views: 1876,
          likes: 156,
          sales: 28,
          revenue: 742.33,
          conversion_rate: 1.49,
          created_at: '2024-01-20',
          category: 'abstract',
          tags: ['minimal', 'geometry', 'modern']
        },
        {
          id: '3',
          title: 'Vintage Typography',
          thumbnail_url: '/api/placeholder/120/120',
          views: 1654,
          likes: 203,
          sales: 41,
          revenue: 1123.45,
          conversion_rate: 2.48,
          created_at: '2024-01-10',
          category: 'typography',
          tags: ['vintage', 'retro', 'text']
        }
      ];
    } catch (error) {
      console.error('Error loading top designs:', error);
      return [];
    }
  };

  const loadMarketInsights = async (): Promise<MarketInsight[]> => {
    return [
      {
        id: '1',
        type: 'trend',
        title: 'Minimalist Designs Trending Up',
        description: 'Minimal and clean designs are showing 34% increase in sales this month',
        impact: 'high',
        actionable: true,
        data: { category: 'minimalist', growth: 34 },
        created_at: new Date().toISOString()
      },
      {
        id: '2',
        type: 'opportunity',
        title: 'Untapped Category: Pet Portraits',
        description: 'Pet portrait designs have low competition but high demand',
        impact: 'medium',
        actionable: true,
        data: { category: 'pets', competition_score: 2.3, demand_score: 8.7 },
        created_at: new Date().toISOString()
      },
      {
        id: '3',
        type: 'seasonal',
        title: 'Spring Collection Opportunity',
        description: 'Spring-themed designs typically see 45% boost in March',
        impact: 'high',
        actionable: true,
        data: { season: 'spring', expected_boost: 45 },
        created_at: new Date().toISOString()
      }
    ];
  };

  const loadRevenueBreakdown = async (): Promise<RevenueBreakdown> => {
    return {
      direct_sales: 8234.56,
      marketplace_sales: 3456.78,
      royalties: 789.23,
      bonuses: 63.10,
      total: 12543.67
    };
  };

  const loadPerformanceData = async () => {
    // Mock time-series data for charts
    return Array.from({ length: 30 }, (_, i) => ({
      date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      revenue: Math.random() * 500 + 200,
      views: Math.random() * 1000 + 500,
      sales: Math.random() * 20 + 5
    }));
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadAnalyticsData();
    setRefreshing(false);
    toast({
      title: "Data Refreshed",
      description: "Analytics data has been updated",
      duration: 2000
    });
  };

  const handleExport = () => {
    const exportData = {
      metrics,
      topDesigns,
      marketInsights,
      revenueBreakdown,
      performanceData,
      timeRange,
      exportedAt: new Date().toISOString()
    };
    
    if (onExport) {
      onExport(exportData);
    } else {
      // Default export to JSON file
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analytics_${timeRange}_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
    
    toast({
      title: "Data Exported",
      description: "Analytics data exported successfully",
      duration: 2000
    });
  };

  const formatValue = (value: number, format: AnalyticsMetric['format']) => {
    switch (format) {
      case 'currency':
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
      case 'percentage':
        return `${value.toFixed(1)}%`;
      case 'number':
        return new Intl.NumberFormat('en-US').format(value);
      default:
        return value.toString();
    }
  };

  const getChangeIcon = (changeType: AnalyticsMetric['changeType']) => {
    switch (changeType) {
      case 'increase':
        return <ArrowUpRight className="w-4 h-4 text-green-500" />;
      case 'decrease':
        return <ArrowDownRight className="w-4 h-4 text-red-500" />;
      default:
        return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  const getInsightIcon = (type: MarketInsight['type']) => {
    switch (type) {
      case 'trend':
        return <TrendingUp className="w-4 h-4 text-blue-500" />;
      case 'opportunity':
        return <Target className="w-4 h-4 text-green-500" />;
      case 'competition':
        return <Award className="w-4 h-4 text-orange-500" />;
      case 'seasonal':
        return <Calendar className="w-4 h-4 text-purple-500" />;
      default:
        return <Zap className="w-4 h-4 text-gray-500" />;
    }
  };

  const getImpactColor = (impact: MarketInsight['impact']) => {
    switch (impact) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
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
          <h1 className="text-3xl font-bold text-gray-900">Creator Analytics</h1>
          <p className="text-gray-600">Track your design performance and revenue insights</p>
        </div>
        
        <div className="flex items-center gap-3">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="1y">Last year</SelectItem>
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
          
          <Button
            variant="outline"
            onClick={handleExport}
            className="flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {metrics.map((metric, index) => (
          <Card key={index}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{metric.label}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-2xl font-bold text-gray-900">
                      {formatValue(metric.value, metric.format)}
                    </span>
                    {getChangeIcon(metric.changeType)}
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <span className={`text-sm ${
                      metric.changeType === 'increase' ? 'text-green-600' : 
                      metric.changeType === 'decrease' ? 'text-red-600' : 'text-gray-600'
                    }`}>
                      {metric.change > 0 ? '+' : ''}{metric.change}%
                    </span>
                    <span className="text-xs text-gray-500">vs last period</span>
                  </div>
                </div>
                
                <div className="w-16 h-12">
                  {/* Simple trend visualization */}
                  <div className="flex items-end justify-between h-full">
                    {metric.trend.map((point, i) => (
                      <div
                        key={i}
                        className={`w-1 bg-blue-500 rounded-sm ${
                          metric.changeType === 'increase' ? 'bg-green-500' : 
                          metric.changeType === 'decrease' ? 'bg-red-500' : 'bg-gray-500'
                        }`}
                        style={{
                          height: `${(point / Math.max(...metric.trend)) * 100}%`
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Analytics Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="designs">Top Designs</TabsTrigger>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="insights">Market Insights</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {revenueBreakdown && (
            <Card>
              <CardHeader>
                <CardTitle>Revenue Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Direct Sales</span>
                    <span className="font-medium">${revenueBreakdown.direct_sales.toFixed(2)}</span>
                  </div>
                  <Progress 
                    value={(revenueBreakdown.direct_sales / revenueBreakdown.total) * 100} 
                    className="h-2"
                  />
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Marketplace Sales</span>
                    <span className="font-medium">${revenueBreakdown.marketplace_sales.toFixed(2)}</span>
                  </div>
                  <Progress 
                    value={(revenueBreakdown.marketplace_sales / revenueBreakdown.total) * 100} 
                    className="h-2"
                  />
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Royalties</span>
                    <span className="font-medium">${revenueBreakdown.royalties.toFixed(2)}</span>
                  </div>
                  <Progress 
                    value={(revenueBreakdown.royalties / revenueBreakdown.total) * 100} 
                    className="h-2"
                  />
                  
                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between font-semibold">
                      <span>Total Revenue</span>
                      <span>${revenueBreakdown.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Top Designs Tab */}
        <TabsContent value="designs" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Top Performing Designs</CardTitle>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="nature">Nature</SelectItem>
                  <SelectItem value="abstract">Abstract</SelectItem>
                  <SelectItem value="typography">Typography</SelectItem>
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {topDesigns.map((design, index) => (
                  <div key={design.id} className="flex items-center gap-4 p-4 border rounded-lg">
                    <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                      <span className="font-bold text-gray-600">#{index + 1}</span>
                    </div>
                    
                    <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden">
                      <img 
                        src={design.thumbnail_url} 
                        alt={design.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{design.title}</h4>
                      <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {design.views.toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Heart className="w-3 h-3" />
                          {design.likes.toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <ShoppingCart className="w-3 h-3" />
                          {design.sales}
                        </span>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="font-medium text-gray-900">
                        ${design.revenue.toFixed(2)}
                      </div>
                      <div className="text-sm text-gray-600">
                        {design.conversion_rate.toFixed(2)}% conv.
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Revenue Tab */}
        <TabsContent value="revenue" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Revenue Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-center justify-center bg-gray-50 rounded">
                  <p className="text-gray-500">Revenue chart would be rendered here</p>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Sales Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-center justify-center bg-gray-50 rounded">
                  <p className="text-gray-500">Sales chart would be rendered here</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Market Insights Tab */}
        <TabsContent value="insights" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Market Insights & Recommendations</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {marketInsights.map((insight) => (
                  <div key={insight.id} className="p-4 border rounded-lg">
                    <div className="flex items-start gap-4">
                      <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                        {getInsightIcon(insight.type)}
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-medium text-gray-900">{insight.title}</h4>
                          <Badge variant="secondary" className={getImpactColor(insight.impact)}>
                            {insight.impact} impact
                          </Badge>
                          {insight.actionable && (
                            <Badge variant="outline">Actionable</Badge>
                          )}
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-3">{insight.description}</p>
                        
                        {insight.actionable && (
                          <Button size="sm" variant="outline">
                            View Recommendations
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { 
  DollarSign, 
  TrendingUp, 
  Eye, 
  Heart, 
  ShoppingCart, 
  Users, 
  Calendar,
  Star,
  Download,
  Share2,
  BarChart3,
  Wallet,
  Award,
  Target,
  Activity,
  AlertCircle,
  CheckCircle,
  Clock,
  CreditCard
} from 'lucide-react';

interface RecentEarning {
  id: string;
  amount: number;
  designTitle: string;
  date: string;
  status: string;
}

interface TopPerformingDesign {
  id: string;
  title: string;
  views: number;
  likes: number;
  purchases: number;
  revenue: number;
  rating: number;
}

interface PayoutRecord {
  id: string;
  amount: number;
  date: string;
  reference: string;
  designTitle: string;
}

interface DesignPerformanceRecord {
  name: string;
  views: number;
  likes: number;
  purchases: number;
  revenue: number;
}

interface MonthlyStat {
  month: string;
  earnings: number;
  sales: number;
}

interface DesignReview {
  rating: number;
}

interface CreatorStats {
  totalEarnings: number;
  pendingPayouts: number;
  totalDesigns: number;
  publishedDesigns: number;
  totalViews: number;
  totalLikes: number;
  totalSales: number;
  avgRating: number;
  thisMonthEarnings: number;
  lastMonthEarnings: number;
  recentEarnings: RecentEarning[];
  topPerformingDesigns: TopPerformingDesign[];
  payoutHistory: PayoutRecord[];
  designPerformance: DesignPerformanceRecord[];
  monthlyStats: MonthlyStat[];
}

export const CreatorDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<CreatorStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState('30d');

  useEffect(() => {
    if (user) {
      fetchCreatorStats();
    }
  }, [user, selectedPeriod, fetchCreatorStats]);

  const fetchCreatorStats = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      // Fetch creator earnings
      const { data: earnings, error: earningsError } = await supabase
        .from('creator_earnings')
        .select(`
          *,
          published_designs!inner(title, view_count, like_count, purchase_count),
          orders!inner(created_at, total_amount)
        `)
        .eq('creator_id', user.id)
        .order('created_at', { ascending: false });

      if (earningsError) throw earningsError;

      // Fetch published designs
      const { data: designs, error: designsError } = await supabase
        .from('published_designs')
        .select(`
          *,
          design_reviews(rating),
          design_likes(id)
        `)
        .eq('creator_id', user.id)
        .order('created_at', { ascending: false });

      if (designsError) throw designsError;

      // Fetch all designs (including unpublished)
      const { data: allDesigns, error: allDesignsError } = await supabase
        .from('designs')
        .select('id, title, created_at, status')
        .eq('user_id', user.id);

      if (allDesignsError) throw allDesignsError;

      // Calculate stats
      const totalEarnings = earnings?.reduce((sum, e) => sum + parseFloat(e.creator_royalty_amount || 0), 0) || 0;
      const pendingPayouts = earnings?.filter(e => e.payout_status === 'pending').length || 0;
      const totalDesigns = allDesigns?.length || 0;
      const publishedDesigns = designs?.length || 0;
      const totalViews = designs?.reduce((sum, d) => sum + (d.view_count || 0), 0) || 0;
      const totalLikes = designs?.reduce((sum, d) => sum + (d.design_likes?.length || 0), 0) || 0;
      const totalSales = earnings?.length || 0;

      // Calculate average rating
      const allRatings = designs?.flatMap(d => d.design_reviews || []).map(r => r.rating) || [];
      const avgRating = allRatings.length > 0 ? 
        allRatings.reduce((sum, r: DesignReview) => sum + r.rating, 0) / allRatings.length : 0;

      // Calculate monthly earnings
      const now = new Date();
      const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      
      const thisMonthEarnings = earnings?.filter(e => 
        new Date(e.created_at) >= thisMonth
      ).reduce((sum, e) => sum + parseFloat(e.creator_royalty_amount || 0), 0) || 0;

      const lastMonthEarnings = earnings?.filter(e => {
        const date = new Date(e.created_at);
        return date >= lastMonth && date < thisMonth;
      }).reduce((sum, e) => sum + parseFloat(e.creator_royalty_amount || 0), 0) || 0;

      // Recent earnings (last 10)
      const recentEarnings = earnings?.slice(0, 10).map(e => ({
        id: e.id,
        amount: parseFloat(e.creator_royalty_amount || 0),
        designTitle: e.published_designs?.title || 'Unknown Design',
        date: e.created_at,
        status: e.payout_status
      })) || [];

      // Top performing designs
      const topPerformingDesigns = designs?.map(d => ({
        id: d.id,
        title: d.title,
        views: d.view_count || 0,
        likes: d.design_likes?.length || 0,
        purchases: d.purchase_count || 0,
        revenue: d.revenue_generated || 0,
        rating: d.design_reviews?.length > 0 ? 
          d.design_reviews.reduce((sum: number, r: DesignReview) => sum + r.rating, 0) / d.design_reviews.length : 0
      })).sort((a, b) => b.revenue - a.revenue).slice(0, 5) || [];

      // Payout history
      const payoutHistory = earnings?.filter(e => e.payout_status === 'paid').map(e => ({
        id: e.id,
        amount: parseFloat(e.creator_royalty_amount || 0),
        date: e.payout_date,
        reference: e.payout_reference,
        designTitle: e.published_designs?.title || 'Unknown Design'
      })) || [];

      // Design performance over time
      const designPerformance = designs?.map(d => ({
        name: d.title,
        views: d.view_count || 0,
        likes: d.design_likes?.length || 0,
        purchases: d.purchase_count || 0,
        revenue: d.revenue_generated || 0
      })) || [];

      // Monthly stats for the last 6 months
      const monthlyStats = Array.from({ length: 6 }, (_, i) => {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const nextMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        
        const monthEarnings = earnings?.filter(e => {
          const earningDate = new Date(e.created_at);
          return earningDate >= date && earningDate < nextMonth;
        }).reduce((sum, e) => sum + parseFloat(e.creator_royalty_amount || 0), 0) || 0;

        return {
          month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          earnings: monthEarnings,
          sales: earnings?.filter(e => {
            const earningDate = new Date(e.created_at);
            return earningDate >= date && earningDate < nextMonth;
          }).length || 0
        };
      }).reverse();

      setStats({
        totalEarnings,
        pendingPayouts,
        totalDesigns,
        publishedDesigns,
        totalViews,
        totalLikes,
        totalSales,
        avgRating,
        thisMonthEarnings,
        lastMonthEarnings,
        recentEarnings,
        topPerformingDesigns,
        payoutHistory,
        designPerformance,
        monthlyStats
      });

    } catch (err) {
      console.error('Error fetching creator stats:', err);
      setError('Failed to load creator dashboard');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getChangeColor = (current: number, previous: number) => {
    if (current > previous) return 'text-green-600';
    if (current < previous) return 'text-red-600';
    return 'text-gray-600';
  };

  const getChangeIcon = (current: number, previous: number) => {
    if (current > previous) return <TrendingUp className="w-4 h-4 text-green-600" />;
    if (current < previous) return <TrendingUp className="w-4 h-4 text-red-600 rotate-180" />;
    return <Activity className="w-4 h-4 text-gray-600" />;
  };

  const getPayoutStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPayoutStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'processing':
        return <Clock className="w-4 h-4 text-blue-600" />;
      case 'pending':
        return <AlertCircle className="w-4 h-4 text-yellow-600" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-red-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="bg-white rounded-lg p-6 shadow-sm">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="border-red-200">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-red-600">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Creator Dashboard</h1>
          <p className="text-gray-600">Track your earnings, analyze performance, and grow your creative business</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Export Data
          </Button>
          <Button variant="outline" size="sm">
            <Share2 className="w-4 h-4 mr-2" />
            Share Portfolio
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-800">Total Earnings</p>
                <p className="text-2xl font-bold text-green-900">
                  {formatCurrency(stats.totalEarnings)}
                </p>
                <div className="flex items-center gap-1 mt-1">
                  {getChangeIcon(stats.thisMonthEarnings, stats.lastMonthEarnings)}
                  <span className={`text-xs ${getChangeColor(stats.thisMonthEarnings, stats.lastMonthEarnings)}`}>
                    {stats.thisMonthEarnings > stats.lastMonthEarnings ? '+' : ''}
                    {((stats.thisMonthEarnings - stats.lastMonthEarnings) / Math.max(stats.lastMonthEarnings, 1) * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-800">Total Sales</p>
                <p className="text-2xl font-bold text-blue-900">{stats.totalSales}</p>
                <div className="flex items-center gap-1 mt-1">
                  <ShoppingCart className="w-3 h-3 text-blue-600" />
                  <span className="text-xs text-blue-700">
                    {stats.publishedDesigns} designs published
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <ShoppingCart className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-800">Total Views</p>
                <p className="text-2xl font-bold text-purple-900">{stats.totalViews.toLocaleString()}</p>
                <div className="flex items-center gap-1 mt-1">
                  <Eye className="w-3 h-3 text-purple-600" />
                  <span className="text-xs text-purple-700">
                    {stats.totalLikes} likes
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <Eye className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-orange-50 to-red-50 border-orange-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-orange-800">Avg Rating</p>
                <div className="flex items-center gap-1">
                  <p className="text-2xl font-bold text-orange-900">
                    {stats.avgRating.toFixed(1)}
                  </p>
                  <Star className="w-5 h-5 text-yellow-500 fill-current" />
                </div>
                <div className="flex items-center gap-1 mt-1">
                  <Award className="w-3 h-3 text-orange-600" />
                  <span className="text-xs text-orange-700">
                    {stats.pendingPayouts} pending payouts
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <Star className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Dashboard Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="earnings">Earnings</TabsTrigger>
          <TabsTrigger value="designs">Designs</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="payouts">Payouts</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Earnings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wallet className="w-5 h-5" />
                  Recent Earnings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.recentEarnings.length > 0 ? (
                    stats.recentEarnings.map((earning, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <div>
                            <p className="font-medium">{formatCurrency(earning.amount)}</p>
                            <p className="text-sm text-gray-600">{earning.designTitle}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge className={getPayoutStatusColor(earning.status)}>
                            {earning.status}
                          </Badge>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(earning.date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Wallet className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p>No earnings yet</p>
                      <p className="text-sm">Start selling to see your earnings here</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Top Performing Designs */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Top Performing Designs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.topPerformingDesigns.length > 0 ? (
                    stats.topPerformingDesigns.map((design, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-bold text-blue-600">#{index + 1}</span>
                          </div>
                          <div>
                            <p className="font-medium">{design.title}</p>
                            <div className="flex items-center gap-3 text-sm text-gray-600">
                              <span className="flex items-center gap-1">
                                <Eye className="w-3 h-3" />
                                {design.views}
                              </span>
                              <span className="flex items-center gap-1">
                                <Heart className="w-3 h-3" />
                                {design.likes}
                              </span>
                              <span className="flex items-center gap-1">
                                <ShoppingCart className="w-3 h-3" />
                                {design.purchases}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-green-600">
                            {formatCurrency(design.revenue)}
                          </p>
                          {design.rating > 0 && (
                            <div className="flex items-center gap-1 mt-1">
                              <Star className="w-3 h-3 text-yellow-500 fill-current" />
                              <span className="text-xs text-gray-600">
                                {design.rating.toFixed(1)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <BarChart3 className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p>No published designs yet</p>
                      <p className="text-sm">Publish your first design to start earning</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Monthly Performance Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Monthly Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {stats.monthlyStats.map((month, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="w-20 text-sm text-gray-600">{month.month}</div>
                    <div className="flex-1 mx-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                            style={{ 
                              width: `${Math.min(100, (month.earnings / Math.max(...stats.monthlyStats.map(m => m.earnings))) * 100)}%` 
                            }}
                          ></div>
                        </div>
                        <div className="w-16 text-right text-sm font-medium">
                          {formatCurrency(month.earnings)}
                        </div>
                      </div>
                    </div>
                    <div className="w-12 text-right text-xs text-gray-500">
                      {month.sales} sales
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Earnings Tab */}
        <TabsContent value="earnings" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Earnings Summary */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Earnings Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-green-50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-green-800">This Month</span>
                      <DollarSign className="w-4 h-4 text-green-600" />
                    </div>
                    <p className="text-2xl font-bold text-green-900">
                      {formatCurrency(stats.thisMonthEarnings)}
                    </p>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-blue-800">Last Month</span>
                      <DollarSign className="w-4 h-4 text-blue-600" />
                    </div>
                    <p className="text-2xl font-bold text-blue-900">
                      {formatCurrency(stats.lastMonthEarnings)}
                    </p>
                  </div>
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-purple-800">Total Lifetime</span>
                      <Target className="w-4 h-4 text-purple-600" />
                    </div>
                    <p className="text-2xl font-bold text-purple-900">
                      {formatCurrency(stats.totalEarnings)}
                    </p>
                  </div>
                  <div className="p-4 bg-orange-50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-orange-800">Avg per Sale</span>
                      <BarChart3 className="w-4 h-4 text-orange-600" />
                    </div>
                    <p className="text-2xl font-bold text-orange-900">
                      {formatCurrency(stats.totalSales > 0 ? stats.totalEarnings / stats.totalSales : 0)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Payout Status */}
            <Card>
              <CardHeader>
                <CardTitle>Payout Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-yellow-600" />
                      <span className="text-sm font-medium text-yellow-800">Pending</span>
                    </div>
                    <Badge className="bg-yellow-100 text-yellow-800">
                      {stats.pendingPayouts}
                    </Badge>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600 mb-2">Next Payout</p>
                    <p className="text-lg font-semibold">
                      {formatCurrency(stats.recentEarnings.filter(e => e.status === 'pending').reduce((sum, e) => sum + e.amount, 0))}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Processing every 15th of the month
                    </p>
                  </div>
                  <Button className="w-full" variant="outline">
                    <CreditCard className="w-4 h-4 mr-2" />
                    Update Payment Info
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Designs Tab */}
        <TabsContent value="designs" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Design Stats</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Total Designs</span>
                    <span className="font-medium">{stats.totalDesigns}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Published</span>
                    <span className="font-medium text-green-600">{stats.publishedDesigns}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Publication Rate</span>
                    <span className="font-medium">
                      {stats.totalDesigns > 0 ? Math.round((stats.publishedDesigns / stats.totalDesigns) * 100) : 0}%
                    </span>
                  </div>
                  <div className="pt-2">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ 
                          width: `${stats.totalDesigns > 0 ? (stats.publishedDesigns / stats.totalDesigns) * 100 : 0}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Design Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.designPerformance.length > 0 ? (
                    stats.designPerformance.map((design, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex-1">
                          <h4 className="font-medium">{design.name}</h4>
                          <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                            <span className="flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              {design.views}
                            </span>
                            <span className="flex items-center gap-1">
                              <Heart className="w-3 h-3" />
                              {design.likes}
                            </span>
                            <span className="flex items-center gap-1">
                              <ShoppingCart className="w-3 h-3" />
                              {design.purchases}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-green-600">
                            {formatCurrency(design.revenue)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {design.purchases > 0 ? `${formatCurrency(design.revenue / design.purchases)}/sale` : 'No sales'}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Activity className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p>No published designs yet</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Performance Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Eye className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-medium text-blue-800">Total Views</span>
                  </div>
                  <p className="text-2xl font-bold text-blue-900">{stats.totalViews.toLocaleString()}</p>
                  <p className="text-xs text-blue-700 mt-1">
                    {stats.publishedDesigns > 0 ? Math.round(stats.totalViews / stats.publishedDesigns) : 0} avg per design
                  </p>
                </div>
                <div className="p-4 bg-pink-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Heart className="w-4 h-4 text-pink-600" />
                    <span className="text-sm font-medium text-pink-800">Total Likes</span>
                  </div>
                  <p className="text-2xl font-bold text-pink-900">{stats.totalLikes.toLocaleString()}</p>
                  <p className="text-xs text-pink-700 mt-1">
                    {stats.totalViews > 0 ? ((stats.totalLikes / stats.totalViews) * 100).toFixed(1) : 0}% like rate
                  </p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <ShoppingCart className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-medium text-green-800">Conversion Rate</span>
                  </div>
                  <p className="text-2xl font-bold text-green-900">
                    {stats.totalViews > 0 ? ((stats.totalSales / stats.totalViews) * 100).toFixed(2) : 0}%
                  </p>
                  <p className="text-xs text-green-700 mt-1">
                    {stats.totalSales} sales from {stats.totalViews} views
                  </p>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Star className="w-4 h-4 text-purple-600" />
                    <span className="text-sm font-medium text-purple-800">Avg Rating</span>
                  </div>
                  <p className="text-2xl font-bold text-purple-900">{stats.avgRating.toFixed(1)}</p>
                  <p className="text-xs text-purple-700 mt-1">
                    Based on customer reviews
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payouts Tab */}
        <TabsContent value="payouts" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Payout History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {stats.payoutHistory.length > 0 ? (
                  stats.payoutHistory.map((payout, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        <div>
                          <p className="font-medium">{formatCurrency(payout.amount)}</p>
                          <p className="text-sm text-gray-600">{payout.designTitle}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-600">
                          {payout.date ? new Date(payout.date).toLocaleDateString() : 'Processing'}
                        </p>
                        {payout.reference && (
                          <p className="text-xs text-gray-500">Ref: {payout.reference}</p>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <CreditCard className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <p className="text-lg font-medium mb-2">No payouts yet</p>
                    <p className="text-sm">Your earnings will appear here once processed</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
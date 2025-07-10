import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { 
  DollarSign,
  TrendingUp,
  Eye,
  ShoppingCart,
  Heart,
  Users,
  Calendar,
  Download,
  Share2,
  Crown,
  Target,
  Award,
  Zap,
  BarChart,
  PieChart,
  Activity,
  Star,
  Clock,
  ArrowUp,
  ArrowDown,
  Minus,
  Gift,
  CreditCard,
  Wallet,
  Building,
  Globe,
  Smartphone,
  Monitor,
  RefreshCw,
  FileText,
  Settings,
  HelpCircle
} from 'lucide-react';

interface CreatorStats {
  totalEarnings: number;
  monthlyEarnings: number;
  totalSales: number;
  monthlySales: number;
  totalViews: number;
  monthlyViews: number;
  followerCount: number;
  averageRating: number;
  designCount: number;
  royaltyRate: number;
}

interface EarningsData {
  date: string;
  earnings: number;
  sales: number;
  royalties: number;
}

interface DesignPerformance {
  id: string;
  title: string;
  thumbnail: string;
  totalEarnings: number;
  totalSales: number;
  views: number;
  likes: number;
  conversionRate: number;
  createdAt: string;
  status: 'active' | 'paused' | 'draft';
  trending: boolean;
}

interface CreatorGoal {
  id: string;
  title: string;
  target: number;
  current: number;
  type: 'earnings' | 'sales' | 'followers' | 'designs';
  deadline: string;
  status: 'on-track' | 'behind' | 'achieved' | 'missed';
}

interface CreatorEconomyDashboardProps {
  creatorId?: string;
  showFullDashboard?: boolean;
}

export const CreatorEconomyDashboard: React.FC<CreatorEconomyDashboardProps> = ({
  creatorId,
  showFullDashboard = true
}) => {
  const { user } = useAuth();
  const { toast } = useToast();

  // State
  const [loading, setLoading] = useState(true);
  const [creatorStats, setCreatorStats] = useState<CreatorStats | null>(null);
  const [earningsHistory, setEarningsHistory] = useState<EarningsData[]>([]);
  const [topDesigns, setTopDesigns] = useState<DesignPerformance[]>([]);
  const [creatorGoals, setCreatorGoals] = useState<CreatorGoal[]>([]);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter' | 'year'>('month');

  // Sample data
  const sampleStats: CreatorStats = {
    totalEarnings: 2847.50,
    monthlyEarnings: 642.30,
    totalSales: 1156,
    monthlySales: 89,
    totalViews: 45670,
    monthlyViews: 8920,
    followerCount: 1247,
    averageRating: 4.8,
    designCount: 34,
    royaltyRate: 25
  };

  const sampleEarningsHistory: EarningsData[] = [
    { date: '2024-12-01', earnings: 125.50, sales: 12, royalties: 31.38 },
    { date: '2024-12-02', earnings: 89.20, sales: 8, royalties: 22.30 },
    { date: '2024-12-03', earnings: 156.80, sales: 15, royalties: 39.20 },
    { date: '2024-12-04', earnings: 203.40, sales: 18, royalties: 50.85 },
    { date: '2024-12-05', earnings: 67.30, sales: 6, royalties: 16.83 }
  ];

  const sampleTopDesigns: DesignPerformance[] = [
    {
      id: 'design-1',
      title: 'Neon Dragon Warrior',
      thumbnail: '/designs/neon-dragon-thumb.jpg',
      totalEarnings: 456.80,
      totalSales: 89,
      views: 5670,
      likes: 234,
      conversionRate: 1.57,
      createdAt: '2024-11-15',
      status: 'active',
      trending: true
    },
    {
      id: 'design-2',
      title: 'Minimalist Mountain',
      thumbnail: '/designs/minimal-mountain-thumb.jpg',
      totalEarnings: 342.30,
      totalSales: 67,
      views: 4230,
      likes: 187,
      conversionRate: 1.58,
      createdAt: '2024-11-08',
      status: 'active',
      trending: false
    },
    {
      id: 'design-3',
      title: 'Vintage Synthwave',
      thumbnail: '/designs/synthwave-thumb.jpg',
      totalEarnings: 289.60,
      totalSales: 45,
      views: 3890,
      likes: 156,
      conversionRate: 1.16,
      createdAt: '2024-10-28',
      status: 'active',
      trending: false
    }
  ];

  const sampleGoals: CreatorGoal[] = [
    {
      id: 'goal-1',
      title: 'Monthly Earnings Goal',
      target: 1000,
      current: 642.30,
      type: 'earnings',
      deadline: '2024-12-31',
      status: 'on-track'
    },
    {
      id: 'goal-2',
      title: 'Reach 100 Sales',
      target: 100,
      current: 89,
      type: 'sales',
      deadline: '2024-12-31',
      status: 'on-track'
    },
    {
      id: 'goal-3',
      title: '1,500 Followers',
      target: 1500,
      current: 1247,
      type: 'followers',
      deadline: '2025-01-31',
      status: 'behind'
    }
  ];

  useEffect(() => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setCreatorStats(sampleStats);
      setEarningsHistory(sampleEarningsHistory);
      setTopDesigns(sampleTopDesigns);
      setCreatorGoals(sampleGoals);
      setLoading(false);
    }, 1000);
  }, [timeRange, creatorId]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toLocaleString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'on-track':
        return 'bg-green-100 text-green-800';
      case 'behind':
        return 'bg-yellow-100 text-yellow-800';
      case 'achieved':
        return 'bg-blue-100 text-blue-800';
      case 'missed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getProgressColor = (progress: number) => {
    if (progress >= 90) return 'bg-green-500';
    if (progress >= 70) return 'bg-blue-500';
    if (progress >= 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!creatorStats) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      {showFullDashboard && (
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Crown className="w-6 h-6 text-yellow-500" />
              Creator Dashboard
            </h1>
            <p className="text-gray-600">Track your earnings, performance, and growth</p>
          </div>
          
          <div className="flex items-center gap-2">
            <Badge className="bg-yellow-100 text-yellow-800">
              <Crown className="w-3 h-3 mr-1" />
              {creatorStats.royaltyRate}% Royalty Rate
            </Badge>
            <Button variant="outline" size="sm">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </Button>
          </div>
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-green-600" />
              Total Earnings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(creatorStats.totalEarnings)}</div>
            <div className="flex items-center gap-1 text-sm text-green-600 mt-1">
              <ArrowUp className="w-3 h-3" />
              <span>+{formatCurrency(creatorStats.monthlyEarnings)} this month</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-blue-600" />
              Total Sales
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{creatorStats.totalSales.toLocaleString()}</div>
            <div className="flex items-center gap-1 text-sm text-blue-600 mt-1">
              <ArrowUp className="w-3 h-3" />
              <span>+{creatorStats.monthlySales} this month</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Eye className="w-4 h-4 text-purple-600" />
              Total Views
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(creatorStats.totalViews)}</div>
            <div className="flex items-center gap-1 text-sm text-purple-600 mt-1">
              <ArrowUp className="w-3 h-3" />
              <span>+{formatNumber(creatorStats.monthlyViews)} this month</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="w-4 h-4 text-orange-600" />
              Followers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(creatorStats.followerCount)}</div>
            <div className="flex items-center gap-1 text-sm text-orange-600 mt-1">
              <Star className="w-3 h-3" />
              <span>{creatorStats.averageRating}/5 rating</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="designs">My Designs</TabsTrigger>
          <TabsTrigger value="goals">Goals</TabsTrigger>
          <TabsTrigger value="payouts">Payouts</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Earnings Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart className="w-5 h-5" />
                  Earnings Overview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {earningsHistory.slice(-5).map((day, index) => (
                    <div key={day.date} className="flex items-center justify-between">
                      <div className="text-sm">
                        {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })}
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-sm text-gray-600">{day.sales} sales</div>
                        <div className="font-medium">{formatCurrency(day.earnings)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Performance Insights */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Performance Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <div>
                      <div className="font-medium text-green-900">Best Converting Design</div>
                      <div className="text-sm text-green-700">Neon Dragon Warrior (1.57%)</div>
                    </div>
                    <ArrowUp className="w-5 h-5 text-green-600" />
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <div>
                      <div className="font-medium text-blue-900">Most Viewed Design</div>
                      <div className="text-sm text-blue-700">Neon Dragon Warrior (5.7K views)</div>
                    </div>
                    <Eye className="w-5 h-5 text-blue-600" />
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                    <div>
                      <div className="font-medium text-purple-900">Trending Category</div>
                      <div className="text-sm text-purple-700">AI Art (+45% growth)</div>
                    </div>
                    <Zap className="w-5 h-5 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Button className="h-16 flex flex-col items-center gap-2">
                  <Zap className="w-5 h-5" />
                  <span className="text-sm">Create Design</span>
                </Button>
                <Button variant="outline" className="h-16 flex flex-col items-center gap-2">
                  <BarChart className="w-5 h-5" />
                  <span className="text-sm">View Analytics</span>
                </Button>
                <Button variant="outline" className="h-16 flex flex-col items-center gap-2">
                  <Share2 className="w-5 h-5" />
                  <span className="text-sm">Share Profile</span>
                </Button>
                <Button variant="outline" className="h-16 flex flex-col items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  <span className="text-sm">Request Payout</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* My Designs Tab */}
        <TabsContent value="designs" className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Top Performing Designs</h3>
            <Button variant="outline" size="sm">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh Data
            </Button>
          </div>

          <div className="space-y-4">
            {topDesigns.map((design, index) => (
              <Card key={design.id}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                      <span className="text-2xl font-bold text-gray-400">#{index + 1}</span>
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium">{design.title}</h4>
                        {design.trending && (
                          <Badge className="bg-orange-100 text-orange-800">
                            <TrendingUp className="w-3 h-3 mr-1" />
                            Trending
                          </Badge>
                        )}
                        <Badge variant="outline" className={
                          design.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-700'
                        }>
                          {design.status}
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-4 gap-4 text-sm text-gray-600">
                        <div>
                          <div className="font-medium text-gray-900">{formatCurrency(design.totalEarnings)}</div>
                          <div>Total Earnings</div>
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">{design.totalSales}</div>
                          <div>Sales</div>
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">{formatNumber(design.views)}</div>
                          <div>Views</div>
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">{design.conversionRate}%</div>
                          <div>Conversion</div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="sm">
                        <BarChart className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="sm">
                        <Share2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Goals Tab */}
        <TabsContent value="goals" className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Creator Goals</h3>
            <Button>
              <Target className="w-4 h-4 mr-2" />
              Set New Goal
            </Button>
          </div>

          <div className="grid gap-4">
            {creatorGoals.map((goal) => {
              const progress = (goal.current / goal.target) * 100;
              return (
                <Card key={goal.id}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className="font-medium">{goal.title}</h4>
                        <p className="text-sm text-gray-600">
                          Due: {new Date(goal.deadline).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge className={getStatusColor(goal.status)}>
                        {goal.status.replace('-', ' ')}
                      </Badge>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Progress: {goal.type === 'earnings' ? formatCurrency(goal.current) : goal.current.toLocaleString()} / {goal.type === 'earnings' ? formatCurrency(goal.target) : goal.target.toLocaleString()}</span>
                        <span>{progress.toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full transition-all duration-300 ${getProgressColor(progress)}`}
                          style={{ width: `${Math.min(progress, 100)}%` }}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* Payouts Tab */}
        <TabsContent value="payouts" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wallet className="w-5 h-5" />
                  Available Balance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-4">{formatCurrency(642.30)}</div>
                <Button className="w-full">
                  <CreditCard className="w-4 h-4 mr-2" />
                  Request Payout
                </Button>
                <p className="text-xs text-gray-600 mt-2">
                  Minimum payout: $50.00 • Processing time: 3-5 business days
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Payout Schedule
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Next payout</span>
                    <span className="font-medium">Dec 31, 2024</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Payout method</span>
                    <span className="font-medium">PayPal</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Processing fee</span>
                    <span className="font-medium">2.9%</span>
                  </div>
                </div>
                <Button variant="outline" className="w-full mt-4">
                  <Settings className="w-4 h-4 mr-2" />
                  Update Payment Method
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Payout History */}
          <Card>
            <CardHeader>
              <CardTitle>Payout History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { date: '2024-11-30', amount: 450.75, status: 'completed' },
                  { date: '2024-10-31', amount: 320.50, status: 'completed' },
                  { date: '2024-09-30', amount: 280.25, status: 'completed' }
                ].map((payout, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium">{formatCurrency(payout.amount)}</div>
                      <div className="text-sm text-gray-600">{new Date(payout.date).toLocaleDateString()}</div>
                    </div>
                    <Badge className="bg-green-100 text-green-800">
                      {payout.status}
                    </Badge>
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
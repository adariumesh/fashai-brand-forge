import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { 
  TrendingUp,
  TrendingDown,
  BarChart,
  PieChart,
  Activity,
  Users,
  Eye,
  Download,
  Share,
  Heart,
  Clock,
  Target,
  Award,
  Zap,
  Calendar,
  RefreshCw,
  Filter,
  FileText,
  Image,
  Layers,
  Palette,
  Type,
  Star,
  ThumbsUp,
  MessageCircle,
  Bookmark,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  Minus,
  ChevronUp,
  ChevronDown,
  Info,
  AlertTriangle,
  CheckCircle,
  Globe,
  Smartphone,
  Monitor,
  Tablet,
  MousePointer
} from 'lucide-react';

interface SuccessMetricsProps {
  userId?: string;
  teamId?: string;
  timeRange?: 'day' | 'week' | 'month' | 'quarter' | 'year';
  onMetricClick?: (metric: string, value: MetricData) => void;
}

interface MetricData {
  id: string;
  name: string;
  value: number;
  previousValue: number;
  change: number;
  changeType: 'increase' | 'decrease' | 'neutral';
  target?: number;
  unit: string;
  format: 'number' | 'percentage' | 'currency' | 'time';
  category: 'engagement' | 'creation' | 'collaboration' | 'performance' | 'business';
  icon: React.ReactNode;
  description: string;
  trending: 'up' | 'down' | 'stable';
}

interface AnalyticsData {
  overview: MetricData[];
  userBehavior: {
    sessions: number;
    avgSessionDuration: number;
    bounceRate: number;
    returnUsers: number;
    newUsers: number;
    deviceBreakdown: { desktop: number; mobile: number; tablet: number };
  };
  designMetrics: {
    totalDesigns: number;
    templatesUsed: number;
    aiGenerations: number;
    exports: number;
    shares: number;
    collaborations: number;
  };
  engagementMetrics: {
    likes: number;
    comments: number;
    saves: number;
    views: number;
    avgTimeOnDesign: number;
    completionRate: number;
  };
  performanceMetrics: {
    loadTime: number;
    errorRate: number;
    uptime: number;
    apiLatency: number;
  };
  goals: Array<{
    id: string;
    name: string;
    target: number;
    current: number;
    deadline: string;
    status: 'on-track' | 'at-risk' | 'exceeded' | 'missed';
  }>;
}

export const SuccessMetrics: React.FC<SuccessMetricsProps> = ({
  userId,
  teamId,
  timeRange = 'month',
  onMetricClick
}) => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [selectedTimeRange, setSelectedTimeRange] = useState(timeRange);
  const [selectedCategory, setSelectedCategory] = useState<'all' | MetricData['category']>('all');
  const [showGoals, setShowGoals] = useState(true);

  // Sample analytics data
  const sampleData: AnalyticsData = {
    overview: [
      {
        id: 'total-designs',
        name: 'Total Designs',
        value: 847,
        previousValue: 623,
        change: 35.9,
        changeType: 'increase',
        target: 1000,
        unit: 'designs',
        format: 'number',
        category: 'creation',
        icon: <Layers className="w-4 h-4" />,
        description: 'Total number of designs created',
        trending: 'up'
      },
      {
        id: 'active-users',
        name: 'Active Users',
        value: 2847,
        previousValue: 2156,
        change: 32.1,
        changeType: 'increase',
        target: 3000,
        unit: 'users',
        format: 'number',
        category: 'engagement',
        icon: <Users className="w-4 h-4" />,
        description: 'Monthly active users',
        trending: 'up'
      },
      {
        id: 'completion-rate',
        name: 'Design Completion',
        value: 78.5,
        previousValue: 72.3,
        change: 8.6,
        changeType: 'increase',
        target: 85,
        unit: '%',
        format: 'percentage',
        category: 'performance',
        icon: <Target className="w-4 h-4" />,
        description: 'Percentage of started designs that are completed',
        trending: 'up'
      },
      {
        id: 'avg-session',
        name: 'Avg Session Time',
        value: 24.7,
        previousValue: 28.2,
        change: -12.4,
        changeType: 'decrease',
        unit: 'min',
        format: 'time',
        category: 'engagement',
        icon: <Clock className="w-4 h-4" />,
        description: 'Average time spent per session',
        trending: 'down'
      },
      {
        id: 'template-usage',
        name: 'Template Usage',
        value: 65.2,
        previousValue: 58.7,
        change: 11.1,
        changeType: 'increase',
        target: 70,
        unit: '%',
        format: 'percentage',
        category: 'creation',
        icon: <FileText className="w-4 h-4" />,
        description: 'Percentage of designs using templates',
        trending: 'up'
      },
      {
        id: 'collaboration-rate',
        name: 'Collaboration Rate',
        value: 42.8,
        previousValue: 39.1,
        change: 9.5,
        changeType: 'increase',
        target: 50,
        unit: '%',
        format: 'percentage',
        category: 'collaboration',
        icon: <Share className="w-4 h-4" />,
        description: 'Percentage of designs with collaboration',
        trending: 'up'
      },
      {
        id: 'ai-usage',
        name: 'AI Generation Usage',
        value: 34.6,
        previousValue: 28.9,
        change: 19.7,
        changeType: 'increase',
        target: 40,
        unit: '%',
        format: 'percentage',
        category: 'creation',
        icon: <Zap className="w-4 h-4" />,
        description: 'Percentage of designs using AI generation',
        trending: 'up'
      },
      {
        id: 'user-satisfaction',
        name: 'User Satisfaction',
        value: 4.7,
        previousValue: 4.5,
        change: 4.4,
        changeType: 'increase',
        target: 4.8,
        unit: '/5',
        format: 'number',
        category: 'engagement',
        icon: <Star className="w-4 h-4" />,
        description: 'Average user rating and satisfaction',
        trending: 'up'
      }
    ],
    userBehavior: {
      sessions: 15847,
      avgSessionDuration: 24.7,
      bounceRate: 23.4,
      returnUsers: 68.3,
      newUsers: 31.7,
      deviceBreakdown: { desktop: 58.2, mobile: 32.8, tablet: 9.0 }
    },
    designMetrics: {
      totalDesigns: 847,
      templatesUsed: 552,
      aiGenerations: 293,
      exports: 634,
      shares: 289,
      collaborations: 156
    },
    engagementMetrics: {
      likes: 5847,
      comments: 1234,
      saves: 3456,
      views: 45678,
      avgTimeOnDesign: 18.5,
      completionRate: 78.5
    },
    performanceMetrics: {
      loadTime: 1.8,
      errorRate: 0.4,
      uptime: 99.9,
      apiLatency: 145
    },
    goals: [
      {
        id: 'goal-1',
        name: 'Reach 1,000 Designs',
        target: 1000,
        current: 847,
        deadline: '2024-12-31',
        status: 'on-track'
      },
      {
        id: 'goal-2',
        name: '3,000 Monthly Active Users',
        target: 3000,
        current: 2847,
        deadline: '2024-12-31',
        status: 'on-track'
      },
      {
        id: 'goal-3',
        name: '85% Completion Rate',
        target: 85,
        current: 78.5,
        deadline: '2024-12-31',
        status: 'at-risk'
      },
      {
        id: 'goal-4',
        name: '50% Collaboration Rate',
        target: 50,
        current: 42.8,
        deadline: '2024-12-31',
        status: 'on-track'
      }
    ]
  };

  useEffect(() => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setAnalyticsData(sampleData);
      setLoading(false);
    }, 1000);
  }, [selectedTimeRange, userId, teamId, sampleData]);

  const formatValue = (value: number, format: MetricData['format'], unit: string) => {
    switch (format) {
      case 'percentage':
        return `${value.toFixed(1)}%`;
      case 'currency':
        return `$${value.toLocaleString()}`;
      case 'time':
        if (unit === 'min') {
          return `${value.toFixed(1)}m`;
        }
        return `${value.toFixed(1)}${unit}`;
      case 'number':
      default:
        if (value >= 1000000) {
          return `${(value / 1000000).toFixed(1)}M${unit ? ` ${unit}` : ''}`;
        } else if (value >= 1000) {
          return `${(value / 1000).toFixed(1)}K${unit ? ` ${unit}` : ''}`;
        }
        return `${value.toLocaleString()}${unit ? ` ${unit}` : ''}`;
    }
  };

  const getChangeIcon = (changeType: MetricData['changeType']) => {
    switch (changeType) {
      case 'increase':
        return <ArrowUp className="w-3 h-3 text-green-600" />;
      case 'decrease':
        return <ArrowDown className="w-3 h-3 text-red-600" />;
      case 'neutral':
      default:
        return <Minus className="w-3 h-3 text-gray-600" />;
    }
  };

  const getChangeColor = (changeType: MetricData['changeType']) => {
    switch (changeType) {
      case 'increase':
        return 'text-green-600';
      case 'decrease':
        return 'text-red-600';
      case 'neutral':
      default:
        return 'text-gray-600';
    }
  };

  const getGoalStatusColor = (status: string) => {
    switch (status) {
      case 'on-track':
        return 'bg-green-100 text-green-800';
      case 'at-risk':
        return 'bg-yellow-100 text-yellow-800';
      case 'exceeded':
        return 'bg-blue-100 text-blue-800';
      case 'missed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getGoalIcon = (status: string) => {
    switch (status) {
      case 'on-track':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'at-risk':
        return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      case 'exceeded':
        return <Award className="w-4 h-4 text-blue-600" />;
      case 'missed':
        return <AlertTriangle className="w-4 h-4 text-red-600" />;
      default:
        return <Info className="w-4 h-4 text-gray-600" />;
    }
  };

  const filteredMetrics = analyticsData?.overview.filter(metric =>
    selectedCategory === 'all' || metric.category === selectedCategory
  ) || [];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-3">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart className="w-6 h-6" />
            Success Metrics
          </h1>
          <p className="text-gray-600">Track performance and measure success</p>
        </div>

        <div className="flex items-center gap-2">
          <Select value={selectedTimeRange} onValueChange={setSelectedTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Today</SelectItem>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="quarter">This Quarter</SelectItem>
              <SelectItem value="year">This Year</SelectItem>
            </SelectContent>
          </Select>
          
          <Button variant="outline" size="sm">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {['all', 'engagement', 'creation', 'collaboration', 'performance', 'business'].map((category) => (
          <Button
            key={category}
            variant={selectedCategory === category ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedCategory(category as 'all' | MetricData['category'])}
            className="whitespace-nowrap"
          >
            {category === 'all' ? 'All Metrics' : category.charAt(0).toUpperCase() + category.slice(1)}
          </Button>
        ))}
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {filteredMetrics.map((metric) => (
          <Card 
            key={metric.id} 
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => onMetricClick && onMetricClick(metric.id, metric as MetricData)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
                    {metric.icon}
                  </div>
                  <CardTitle className="text-sm font-medium">{metric.name}</CardTitle>
                </div>
                {metric.trending === 'up' ? (
                  <TrendingUp className="w-4 h-4 text-green-600" />
                ) : metric.trending === 'down' ? (
                  <TrendingDown className="w-4 h-4 text-red-600" />
                ) : (
                  <Activity className="w-4 h-4 text-gray-600" />
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="text-2xl font-bold">
                  {formatValue(metric.value, metric.format, metric.unit)}
                </div>
                
                <div className="flex items-center justify-between">
                  <div className={`flex items-center gap-1 text-sm ${getChangeColor(metric.changeType)}`}>
                    {getChangeIcon(metric.changeType)}
                    <span>{Math.abs(metric.change).toFixed(1)}%</span>
                  </div>
                  
                  {metric.target && (
                    <div className="text-xs text-gray-500">
                      Goal: {formatValue(metric.target, metric.format, metric.unit)}
                    </div>
                  )}
                </div>
                
                {metric.target && (
                  <div className="space-y-1">
                    <Progress 
                      value={(metric.value / metric.target) * 100} 
                      className="h-2"
                    />
                    <div className="text-xs text-gray-500">
                      {((metric.value / metric.target) * 100).toFixed(1)}% of goal
                    </div>
                  </div>
                )}
                
                <p className="text-xs text-gray-600">{metric.description}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Detailed Analytics */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Analytics</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="user-behavior" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="user-behavior">User Behavior</TabsTrigger>
              <TabsTrigger value="design-metrics">Design Activity</TabsTrigger>
              <TabsTrigger value="engagement">Engagement</TabsTrigger>
              <TabsTrigger value="performance">Performance</TabsTrigger>
            </TabsList>

            <TabsContent value="user-behavior" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">User Sessions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold mb-2">
                      {analyticsData?.userBehavior.sessions.toLocaleString()}
                    </div>
                    <div className="text-sm text-gray-600 mb-4">
                      Avg duration: {analyticsData?.userBehavior.avgSessionDuration}min
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Return users:</span>
                        <span>{analyticsData?.userBehavior.returnUsers}%</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>New users:</span>
                        <span>{analyticsData?.userBehavior.newUsers}%</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Bounce rate:</span>
                        <span>{analyticsData?.userBehavior.bounceRate}%</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Device Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Monitor className="w-4 h-4 text-blue-600" />
                          <span className="text-sm">Desktop</span>
                        </div>
                        <span className="text-sm font-medium">
                          {analyticsData?.userBehavior.deviceBreakdown.desktop}%
                        </span>
                      </div>
                      <Progress value={analyticsData?.userBehavior.deviceBreakdown.desktop} className="h-2" />
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Smartphone className="w-4 h-4 text-green-600" />
                          <span className="text-sm">Mobile</span>
                        </div>
                        <span className="text-sm font-medium">
                          {analyticsData?.userBehavior.deviceBreakdown.mobile}%
                        </span>
                      </div>
                      <Progress value={analyticsData?.userBehavior.deviceBreakdown.mobile} className="h-2" />
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Tablet className="w-4 h-4 text-purple-600" />
                          <span className="text-sm">Tablet</span>
                        </div>
                        <span className="text-sm font-medium">
                          {analyticsData?.userBehavior.deviceBreakdown.tablet}%
                        </span>
                      </div>
                      <Progress value={analyticsData?.userBehavior.deviceBreakdown.tablet} className="h-2" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">User Activity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold mb-1">
                          {analyticsData?.userBehavior.sessions}
                        </div>
                        <div className="text-sm text-gray-600">Total Sessions</div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-center">
                        <div>
                          <div className="text-lg font-bold">
                            {analyticsData?.userBehavior.returnUsers}%
                          </div>
                          <div className="text-xs text-gray-600">Returning</div>
                        </div>
                        <div>
                          <div className="text-lg font-bold">
                            {analyticsData?.userBehavior.newUsers}%
                          </div>
                          <div className="text-xs text-gray-600">New Users</div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="design-metrics" className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Layers className="w-5 h-5 text-blue-600" />
                    <span className="font-medium">Total Designs</span>
                  </div>
                  <div className="text-2xl font-bold text-blue-900">
                    {analyticsData?.designMetrics.totalDesigns}
                  </div>
                </div>

                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="w-5 h-5 text-green-600" />
                    <span className="font-medium">Templates Used</span>
                  </div>
                  <div className="text-2xl font-bold text-green-900">
                    {analyticsData?.designMetrics.templatesUsed}
                  </div>
                </div>

                <div className="bg-purple-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Zap className="w-5 h-5 text-purple-600" />
                    <span className="font-medium">AI Generations</span>
                  </div>
                  <div className="text-2xl font-bold text-purple-900">
                    {analyticsData?.designMetrics.aiGenerations}
                  </div>
                </div>

                <div className="bg-orange-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Download className="w-5 h-5 text-orange-600" />
                    <span className="font-medium">Exports</span>
                  </div>
                  <div className="text-2xl font-bold text-orange-900">
                    {analyticsData?.designMetrics.exports}
                  </div>
                </div>

                <div className="bg-pink-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Share className="w-5 h-5 text-pink-600" />
                    <span className="font-medium">Shares</span>
                  </div>
                  <div className="text-2xl font-bold text-pink-900">
                    {analyticsData?.designMetrics.shares}
                  </div>
                </div>

                <div className="bg-teal-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="w-5 h-5 text-teal-600" />
                    <span className="font-medium">Collaborations</span>
                  </div>
                  <div className="text-2xl font-bold text-teal-900">
                    {analyticsData?.designMetrics.collaborations}
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="engagement" className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Eye className="w-5 h-5 text-blue-600" />
                    <span className="font-medium">Views</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {analyticsData?.engagementMetrics.views.toLocaleString()}
                  </div>
                </div>

                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Heart className="w-5 h-5 text-red-600" />
                    <span className="font-medium">Likes</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {analyticsData?.engagementMetrics.likes.toLocaleString()}
                  </div>
                </div>

                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Bookmark className="w-5 h-5 text-green-600" />
                    <span className="font-medium">Saves</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {analyticsData?.engagementMetrics.saves.toLocaleString()}
                  </div>
                </div>

                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <MessageCircle className="w-5 h-5 text-purple-600" />
                    <span className="font-medium">Comments</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {analyticsData?.engagementMetrics.comments.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Time Spent</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold mb-2">
                      {analyticsData?.engagementMetrics.avgTimeOnDesign}min
                    </div>
                    <p className="text-sm text-gray-600">Average time per design</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Completion Rate</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold mb-2">
                      {analyticsData?.engagementMetrics.completionRate}%
                    </div>
                    <Progress value={analyticsData?.engagementMetrics.completionRate} className="h-2 mb-2" />
                    <p className="text-sm text-gray-600">Designs completed vs started</p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="performance" className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Load Time</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold mb-1">
                      {analyticsData?.performanceMetrics.loadTime}s
                    </div>
                    <Badge variant="outline" className="bg-green-50 text-green-700">
                      Good
                    </Badge>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Error Rate</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold mb-1">
                      {analyticsData?.performanceMetrics.errorRate}%
                    </div>
                    <Badge variant="outline" className="bg-green-50 text-green-700">
                      Excellent
                    </Badge>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Uptime</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold mb-1">
                      {analyticsData?.performanceMetrics.uptime}%
                    </div>
                    <Badge variant="outline" className="bg-green-50 text-green-700">
                      Excellent
                    </Badge>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">API Latency</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold mb-1">
                      {analyticsData?.performanceMetrics.apiLatency}ms
                    </div>
                    <Badge variant="outline" className="bg-yellow-50 text-yellow-700">
                      Fair
                    </Badge>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Goals Tracking */}
      {showGoals && analyticsData?.goals && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Goals & Targets
              </CardTitle>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setShowGoals(false)}
              >
                <ChevronUp className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analyticsData.goals.map((goal) => (
                <div key={goal.id} className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {getGoalIcon(goal.status)}
                      <h3 className="font-medium">{goal.name}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getGoalStatusColor(goal.status)}>
                        {goal.status.replace('-', ' ')}
                      </Badge>
                      <span className="text-sm text-gray-600">
                        Due: {new Date(goal.deadline).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Progress: {goal.current} / {goal.target}</span>
                      <span>{((goal.current / goal.target) * 100).toFixed(1)}%</span>
                    </div>
                    <Progress value={(goal.current / goal.target) * 100} className="h-2" />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
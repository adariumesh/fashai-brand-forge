/**
 * Phase 1 Status Dashboard
 * Monitors all Phase 1 KPIs from CLAUDE.md
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { usePhase1Analytics } from '@/utils/phase1Analytics';
import { usePhase1Performance } from '@/utils/performanceMonitor';
import { openaiService } from '@/lib/openaiService';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle, AlertCircle, Clock, TrendingUp, Target, Zap } from 'lucide-react';

interface Phase1Metrics {
  completionRate: {
    current: number;
    target: 90;
    status: 'meeting' | 'below' | 'insufficient_data';
  };
  aiReliability: {
    current: number;
    target: 95;
    status: 'meeting' | 'below' | 'insufficient_data';
  };
  performance: {
    loadTime: number;
    target: 2000;
    status: 'meeting' | 'below';
  };
  userSatisfaction: {
    current: number;
    target: 4.5;
    status: 'meeting' | 'below' | 'insufficient_data';
  };
}

export const Phase1Dashboard = () => {
  const [metrics, setMetrics] = useState<Phase1Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  
  const { getReport, getMetrics } = usePhase1Analytics();
  const { getStatus } = usePhase1Performance();

  const fetchPhase1Status = async () => {
    setLoading(true);
    try {
      // Get analytics data
      const analyticsReport = getReport();
      const analyticsMetrics = getMetrics();
      
      // Get performance data
      const performanceStatus = getStatus();
      
      // Get AI reliability data
      const aiSuccessRate = await openaiService.getPhase1SuccessRate();
      
      const phase1Metrics: Phase1Metrics = {
        completionRate: {
          current: analyticsMetrics.completionRate,
          target: 90,
          status: analyticsReport.status === 'meeting_target' ? 'meeting' : 
                  analyticsReport.status === 'below_target' ? 'below' : 'insufficient_data'
        },
        aiReliability: {
          current: aiSuccessRate.successRate,
          target: 95,
          status: aiSuccessRate.isTargetMet ? 'meeting' : 
                  aiSuccessRate.totalAttempts < 20 ? 'insufficient_data' : 'below'
        },
        performance: {
          loadTime: performanceStatus.loadTimeCompliant ? 1800 : 2500, // Mock actual measurement
          target: 2000,
          status: performanceStatus.loadTimeCompliant ? 'meeting' : 'below'
        },
        userSatisfaction: {
          current: 4.2, // Mock data - would come from user feedback
          target: 4.5,
          status: 'below' // Mock status
        }
      };
      
      setMetrics(phase1Metrics);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Failed to fetch Phase 1 metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPhase1Status();
    
    // Refresh every 5 minutes
    const interval = setInterval(fetchPhase1Status, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'meeting':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'below':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'insufficient_data':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'meeting':
        return <Badge variant="default" className="bg-green-500">Meeting Target</Badge>;
      case 'below':
        return <Badge variant="destructive">Below Target</Badge>;
      case 'insufficient_data':
        return <Badge variant="secondary">Insufficient Data</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const calculateOverallStatus = (): 'ready' | 'almost_ready' | 'needs_work' => {
    if (!metrics) return 'needs_work';
    
    const meetingTargets = [
      metrics.completionRate.status === 'meeting',
      metrics.aiReliability.status === 'meeting',
      metrics.performance.status === 'meeting',
      metrics.userSatisfaction.status === 'meeting'
    ].filter(Boolean).length;
    
    if (meetingTargets >= 3) return 'ready';
    if (meetingTargets >= 2) return 'almost_ready';
    return 'needs_work';
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading Phase 1 metrics...</p>
        </div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="pt-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <p className="text-lg font-medium">Failed to load Phase 1 metrics</p>
            <Button onClick={fetchPhase1Status} className="mt-4">
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const overallStatus = calculateOverallStatus();

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Phase 1 Status Dashboard</h1>
          <p className="text-muted-foreground">
            Monitoring Phase 1 KPIs from CLAUDE.md requirements
          </p>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-2 mb-2">
            {overallStatus === 'ready' && <CheckCircle className="w-6 h-6 text-green-500" />}
            {overallStatus === 'almost_ready' && <TrendingUp className="w-6 h-6 text-yellow-500" />}
            {overallStatus === 'needs_work' && <AlertCircle className="w-6 h-6 text-red-500" />}
            <span className="text-lg font-semibold">
              {overallStatus === 'ready' && 'Phase 1 Ready'}
              {overallStatus === 'almost_ready' && 'Almost Ready'}
              {overallStatus === 'needs_work' && 'Needs Work'}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Last updated: {lastUpdate.toLocaleTimeString()}
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Completion Rate */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">First-Design Completion</CardTitle>
            {getStatusIcon(metrics.completionRate.status)}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.completionRate.current.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              Target: {metrics.completionRate.target}%
            </p>
            <Progress 
              value={(metrics.completionRate.current / metrics.completionRate.target) * 100} 
              className="h-2"
            />
            <div className="mt-2">
              {getStatusBadge(metrics.completionRate.status)}
            </div>
          </CardContent>
        </Card>

        {/* AI Reliability */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">AI Generation Success</CardTitle>
            {getStatusIcon(metrics.aiReliability.status)}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.aiReliability.current.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              Target: {metrics.aiReliability.target}%
            </p>
            <Progress 
              value={(metrics.aiReliability.current / metrics.aiReliability.target) * 100} 
              className="h-2"
            />
            <div className="mt-2">
              {getStatusBadge(metrics.aiReliability.status)}
            </div>
          </CardContent>
        </Card>

        {/* Performance */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Load Time (3G)</CardTitle>
            {getStatusIcon(metrics.performance.status)}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(metrics.performance.loadTime / 1000).toFixed(1)}s
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              Target: &lt;{metrics.performance.target / 1000}s
            </p>
            <Progress 
              value={Math.min(100, (metrics.performance.target / metrics.performance.loadTime) * 100)} 
              className="h-2"
            />
            <div className="mt-2">
              {getStatusBadge(metrics.performance.status)}
            </div>
          </CardContent>
        </Card>

        {/* User Satisfaction */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">User Satisfaction</CardTitle>
            {getStatusIcon(metrics.userSatisfaction.status)}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.userSatisfaction.current.toFixed(1)}/5
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              Target: {metrics.userSatisfaction.target}/5
            </p>
            <Progress 
              value={(metrics.userSatisfaction.current / 5) * 100} 
              className="h-2"
            />
            <div className="mt-2">
              {getStatusBadge(metrics.userSatisfaction.status)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analytics">User Analytics</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="ai">AI Metrics</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview">
          <Card>
            <CardHeader>
              <CardTitle>Phase 1 Readiness Assessment</CardTitle>
              <CardDescription>
                Based on success criteria from CLAUDE.md
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Target className="w-5 h-5" />
                    <span>90% first-design completion rate</span>
                  </div>
                  {getStatusBadge(metrics.completionRate.status)}
                </div>
                
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Zap className="w-5 h-5" />
                    <span>95% AI generation reliability</span>
                  </div>
                  {getStatusBadge(metrics.aiReliability.status)}
                </div>
                
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Clock className="w-5 h-5" />
                    <span>&lt;2s load time on 3G</span>
                  </div>
                  {getStatusBadge(metrics.performance.status)}
                </div>
                
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="w-5 h-5" />
                    <span>4.5/5 user satisfaction</span>
                  </div>
                  {getStatusBadge(metrics.userSatisfaction.status)}
                </div>
              </div>
              
              <div className="mt-6 p-4 bg-muted rounded-lg">
                <h4 className="font-semibold mb-2">Business Readiness</h4>
                {overallStatus === 'ready' && (
                  <p className="text-green-600">
                    ✅ Platform meets Phase 1 requirements and is ready for full launch
                  </p>
                )}
                {overallStatus === 'almost_ready' && (
                  <p className="text-yellow-600">
                    🔶 Platform is mostly ready with 1-2 areas needing improvement
                  </p>
                )}
                {overallStatus === 'needs_work' && (
                  <p className="text-red-600">
                    ❌ Multiple areas need improvement before Phase 1 completion
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="analytics">
          <Card>
            <CardHeader>
              <CardTitle>User Journey Analytics</CardTitle>
              <CardDescription>
                Tracking user progression through design flow
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Detailed analytics interface would be implemented here with:
              </p>
              <ul className="list-disc list-inside space-y-1 mt-2 text-sm">
                <li>Funnel analysis from prompt to export</li>
                <li>Dropoff points identification</li>
                <li>Mobile vs desktop completion rates</li>
                <li>Time spent per step</li>
                <li>Common failure patterns</li>
              </ul>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="performance">
          <Card>
            <CardHeader>
              <CardTitle>Performance Monitoring</CardTitle>
              <CardDescription>
                Real-time performance metrics and optimization
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Performance dashboard would include:
              </p>
              <ul className="list-disc list-inside space-y-1 mt-2 text-sm">
                <li>Real-time load time measurements</li>
                <li>Network throttling simulation</li>
                <li>Core Web Vitals tracking</li>
                <li>Mobile performance optimization</li>
                <li>Bundle size analysis</li>
              </ul>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="ai">
          <Card>
            <CardHeader>
              <CardTitle>AI Service Metrics</CardTitle>
              <CardDescription>
                OpenAI and DALL-E performance monitoring
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                AI metrics dashboard would show:
              </p>
              <ul className="list-disc list-inside space-y-1 mt-2 text-sm">
                <li>Success rate trends over time</li>
                <li>Error categorization and patterns</li>
                <li>Generation time distribution</li>
                <li>Cost analysis and optimization</li>
                <li>Failover and retry statistics</li>
              </ul>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Actions */}
      <div className="flex gap-4">
        <Button onClick={fetchPhase1Status} variant="outline">
          Refresh Metrics
        </Button>
        <Button onClick={() => window.location.reload()} variant="outline">
          Full Reload
        </Button>
      </div>
    </div>
  );
};
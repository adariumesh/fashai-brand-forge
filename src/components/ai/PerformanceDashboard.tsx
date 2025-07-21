import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { 
  Activity, 
  Zap, 
  Clock, 
  DollarSign, 
  Target,
  TrendingUp,
  Database,
  RefreshCw,
  BarChart3,
  Settings,
  CheckCircle,
  AlertTriangle,
  Info
} from 'lucide-react';
import { aiPerformanceOptimizer } from '@/utils/aiPerformance';
import { aiCache } from '@/utils/aiCache';

interface PerformanceMetrics {
  totalRequests: number;
  cacheHitRate: number;
  averageResponseTime: number;
  failureRate: number;
  activeRequests: number;
  queuedRequests: number;
  concurrentRequests: number;
  totalCostSaved: number;
  memoryUsage: number;
  uptime: number;
}

export const PerformanceDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [cacheStats, setCacheStats] = useState<{
    totalHits: number;
    totalMisses: number;
    totalSavings: number;
    averageResponseTime: number;
    popularPrompts: Array<{ prompt: string; hits: number }>;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const refreshMetrics = async () => {
    setRefreshing(true);
    try {
      const perfStats = aiPerformanceOptimizer.getPerformanceStats();
      const cacheData = aiCache.getStats();
      
      setMetrics(perfStats as PerformanceMetrics);
      setCacheStats(cacheData);
    } catch (error) {
      console.error('Failed to refresh metrics:', error);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    refreshMetrics();
    
    if (autoRefresh) {
      const interval = setInterval(refreshMetrics, 5000); // Every 5 seconds
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const formatDuration = (ms: number): string => {
    if (ms < 1000) return `${ms.toFixed(0)}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  const formatUptime = (ms: number): string => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const getPerformanceStatus = (): { status: 'excellent' | 'good' | 'warning' | 'critical', color: string } => {
    if (!metrics) return { status: 'warning', color: 'yellow' };
    
    const score = (
      (metrics.cacheHitRate > 70 ? 25 : metrics.cacheHitRate > 50 ? 15 : 5) +
      (metrics.averageResponseTime < 15000 ? 25 : metrics.averageResponseTime < 30000 ? 15 : 5) +
      (metrics.failureRate < 5 ? 25 : metrics.failureRate < 15 ? 15 : 5) +
      (metrics.memoryUsage < 30 ? 25 : metrics.memoryUsage < 50 ? 15 : 5)
    );

    if (score >= 85) return { status: 'excellent', color: 'green' };
    if (score >= 70) return { status: 'good', color: 'blue' };
    if (score >= 50) return { status: 'warning', color: 'yellow' };
    return { status: 'critical', color: 'red' };
  };

  const clearCache = async () => {
    try {
      await aiCache.clearAll();
      await refreshMetrics();
    } catch (error) {
      console.error('Failed to clear cache:', error);
    }
  };

  if (!metrics || !cacheStats) {
    return (
      <Card className="w-full max-w-6xl mx-auto">
        <CardContent className="flex items-center justify-center h-64">
          <div className="text-center">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2" />
            <p>Loading performance metrics...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const performanceStatus = getPerformanceStatus();

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-600" />
              AI Performance Dashboard
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge className={`bg-${performanceStatus.color}-100 text-${performanceStatus.color}-800`}>
                {performanceStatus.status.toUpperCase()}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={refreshMetrics}
                disabled={refreshing}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">Cache Hit Rate</p>
                <p className="text-2xl font-bold text-green-600">
                  {metrics.cacheHitRate.toFixed(1)}%
                </p>
              </div>
              <Target className="w-8 h-8 text-green-600" />
            </div>
            <Progress value={metrics.cacheHitRate} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">Avg Response Time</p>
                <p className="text-2xl font-bold text-blue-600">
                  {formatDuration(metrics.averageResponseTime)}
                </p>
              </div>
              <Clock className="w-8 h-8 text-blue-600" />
            </div>
            <Progress 
              value={Math.max(0, 100 - (metrics.averageResponseTime / 300))} 
              className="mt-2" 
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">Cost Saved</p>
                <p className="text-2xl font-bold text-green-600">
                  ${metrics.totalCostSaved.toFixed(2)}
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">Active Requests</p>
                <p className="text-2xl font-bold text-purple-600">
                  {metrics.activeRequests}
                </p>
              </div>
              <Activity className="w-8 h-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Performance Statistics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500">Total Requests</label>
                <p className="text-lg font-semibold">{metrics.totalRequests.toLocaleString()}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">Failure Rate</label>
                <p className="text-lg font-semibold text-red-600">{metrics.failureRate.toFixed(1)}%</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">Queued Requests</label>
                <p className="text-lg font-semibold">{metrics.queuedRequests}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">Concurrent Requests</label>
                <p className="text-lg font-semibold">{metrics.concurrentRequests}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">Memory Usage</label>
                <p className="text-lg font-semibold">{metrics.memoryUsage.toFixed(1)} MB</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">Uptime</label>
                <p className="text-lg font-semibold">{formatUptime(metrics.uptime)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cache Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-4 h-4" />
              Cache Statistics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500">Total Hits</label>
                <p className="text-lg font-semibold text-green-600">{cacheStats.totalHits.toLocaleString()}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">Total Misses</label>
                <p className="text-lg font-semibold text-red-600">{cacheStats.totalMisses.toLocaleString()}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">Total Savings</label>
                <p className="text-lg font-semibold text-green-600">${cacheStats.totalSavings.toFixed(2)}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">Avg Response</label>
                <p className="text-lg font-semibold">{formatDuration(cacheStats.averageResponseTime)}</p>
              </div>
            </div>

            <Separator />

            <div>
              <label className="text-xs text-gray-500 mb-2 block">Popular Prompts</label>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {cacheStats.popularPrompts.slice(0, 5).map((prompt: { prompt: string; hits: number }, index: number) => (
                  <div key={index} className="flex items-center justify-between text-xs">
                    <span className="truncate flex-1 mr-2">{prompt.prompt}</span>
                    <Badge variant="outline" className="text-xs">
                      {prompt.hits} hits
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Health Alerts */}
      {metrics.failureRate > 15 && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>High Failure Rate:</strong> The system is experiencing a {metrics.failureRate.toFixed(1)}% failure rate. 
            Consider checking AI service availability or reducing request complexity.
          </AlertDescription>
        </Alert>
      )}

      {metrics.averageResponseTime > 30000 && (
        <Alert>
          <Clock className="h-4 w-4" />
          <AlertDescription>
            <strong>Slow Response Times:</strong> Average response time is {formatDuration(metrics.averageResponseTime)}. 
            Consider optimizing prompts or upgrading to faster AI services.
          </AlertDescription>
        </Alert>
      )}

      {metrics.memoryUsage > 80 && (
        <Alert>
          <Database className="h-4 w-4" />
          <AlertDescription>
            <strong>High Memory Usage:</strong> Cache is using {metrics.memoryUsage.toFixed(1)} MB. 
            Consider clearing cache or reducing cache size limits.
            <Button variant="outline" size="sm" onClick={clearCache} className="ml-2">
              Clear Cache
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Controls
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className="flex items-center gap-2"
          >
            {autoRefresh ? <CheckCircle className="w-4 h-4" /> : <RefreshCw className="w-4 h-4" />}
            Auto Refresh: {autoRefresh ? 'ON' : 'OFF'}
          </Button>
          
          <Button variant="outline" onClick={clearCache}>
            <Database className="w-4 h-4 mr-2" />
            Clear Cache
          </Button>
        </CardContent>
      </Card>

      {/* Info */}
      <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-lg">
        <Info className="w-4 h-4 text-blue-600 mt-0.5" />
        <div className="text-xs text-blue-700">
          <p className="font-medium">AI Performance Optimization</p>
          <p>
            This dashboard shows real-time performance metrics for the AI generation system including 
            caching efficiency, response times, and cost savings. The system automatically optimizes 
            performance through intelligent caching, request batching, and service routing.
          </p>
        </div>
      </div>
    </div>
  );
};
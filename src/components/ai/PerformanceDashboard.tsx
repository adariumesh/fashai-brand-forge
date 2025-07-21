
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Activity, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Users,
  Database,
  Server,
  Globe
} from 'lucide-react';

interface PerformanceMetric {
  id: string;
  name: string;
  value: string | number;
  status: 'good' | 'warning' | 'error';
  description: string;
}

export const PerformanceDashboard = () => {
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate loading performance metrics
    const loadMetrics = async () => {
      // Mock performance data
      const mockMetrics: PerformanceMetric[] = [
        {
          id: 'api-response',
          name: 'API Response Time',
          value: '245ms',
          status: 'good',
          description: 'Average response time for AI generation requests'
        },
        {
          id: 'success-rate',
          name: 'Success Rate',
          value: '98.5%',
          status: 'good',
          description: 'Percentage of successful AI generation requests'
        },
        {
          id: 'active-users',
          name: 'Active Users',
          value: 127,
          status: 'good',
          description: 'Currently active users on the platform'
        },
        {
          id: 'cache-hit',
          name: 'Cache Hit Rate',
          value: '82%',
          status: 'warning',
          description: 'Percentage of requests served from cache'
        }
      ];

      setMetrics(mockMetrics);
      setLoading(false);
    };

    loadMetrics();
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'good':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'warning':
        return <AlertCircle className="w-4 h-4 text-yellow-500" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      good: 'default',
      warning: 'secondary',
      error: 'destructive'
    };
    
    return (
      <Badge variant={variants[status] || 'outline'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Performance Dashboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="w-5 h-5" />
          Performance Dashboard
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {metrics.map((metric) => (
            <div key={metric.id} className="p-4 border rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {getStatusIcon(metric.status)}
                  <span className="font-medium">{metric.name}</span>
                </div>
                {getStatusBadge(metric.status)}
              </div>
              <div className="text-2xl font-bold mb-1">{metric.value}</div>
              <div className="text-sm text-gray-600">{metric.description}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 border rounded">
            <Server className="w-6 h-6 mx-auto mb-2 text-blue-500" />
            <div className="text-sm font-medium">Server Status</div>
            <div className="text-xs text-green-600">Online</div>
          </div>
          
          <div className="text-center p-3 border rounded">
            <Database className="w-6 h-6 mx-auto mb-2 text-green-500" />
            <div className="text-sm font-medium">Database</div>
            <div className="text-xs text-green-600">Healthy</div>
          </div>
          
          <div className="text-center p-3 border rounded">
            <Globe className="w-6 h-6 mx-auto mb-2 text-purple-500" />
            <div className="text-sm font-medium">CDN</div>
            <div className="text-xs text-green-600">Active</div>
          </div>
          
          <div className="text-center p-3 border rounded">
            <Clock className="w-6 h-6 mx-auto mb-2 text-orange-500" />
            <div className="text-sm font-medium">Uptime</div>
            <div className="text-xs text-green-600">99.9%</div>
          </div>
        </div>

        <div className="mt-6 flex justify-center">
          <Button 
            onClick={() => window.location.reload()}
            variant="outline"
            size="sm"
          >
            Refresh Metrics
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

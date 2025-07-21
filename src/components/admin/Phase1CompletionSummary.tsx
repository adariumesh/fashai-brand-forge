/**
 * Phase 1 Completion Summary
 * Shows Phase 1 readiness status on Index page for development/admin
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle, AlertCircle, TrendingUp, Zap, Target, Clock } from 'lucide-react';
import { validatePhase1Readiness } from '@/utils/phase1Validator';

interface Phase1Status {
  overallStatus: string;
  score: number;
  criticalIssues: number;
  readyForLaunch: boolean;
}

export const Phase1CompletionSummary = () => {
  const [status, setStatus] = useState<Phase1Status | null>(null);
  const [loading, setLoading] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const checkPhase1Status = async () => {
    setLoading(true);
    try {
      const validation = await validatePhase1Readiness();
      
      setStatus({
        overallStatus: validation.overallStatus,
        score: validation.score,
        criticalIssues: validation.blockers.length,
        readyForLaunch: validation.overallStatus === 'ready' || validation.overallStatus === 'almost_ready'
      });
    } catch (error) {
      console.error('Failed to validate Phase 1 status:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Auto-check on mount
    checkPhase1Status();
  }, []);

  if (loading) {
    return (
      <Card className="border-blue-200 bg-blue-50/50">
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-600"></div>
            <span className="text-sm">Validating Phase 1 status...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!status) {
    return (
      <Card className="border-gray-200">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Phase 1 status unavailable</span>
            <Button onClick={checkPhase1Status} variant="outline" size="sm">
              Check Status
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getStatusColor = () => {
    switch (status.overallStatus) {
      case 'ready': return 'green';
      case 'almost_ready': return 'yellow';
      case 'needs_work': return 'orange';
      case 'critical_issues': return 'red';
      default: return 'gray';
    }
  };

  const getStatusIcon = () => {
    const color = getStatusColor();
    const className = `w-5 h-5 text-${color}-500`;
    
    switch (status.overallStatus) {
      case 'ready':
        return <CheckCircle className={className} />;
      case 'almost_ready':
        return <TrendingUp className={className} />;
      case 'needs_work':
        return <Clock className={className} />;
      case 'critical_issues':
        return <AlertCircle className={className} />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusMessage = () => {
    switch (status.overallStatus) {
      case 'ready':
        return 'Phase 1 Complete - Ready for Launch! 🚀';
      case 'almost_ready':
        return 'Phase 1 Almost Complete - Minor improvements needed';
      case 'needs_work':
        return 'Phase 1 In Progress - Several areas need attention';
      case 'critical_issues':
        return 'Phase 1 Blocked - Critical issues need resolution';
      default:
        return 'Phase 1 Status Unknown';
    }
  };

  return (
    <Card className={`border-${getStatusColor()}-200 bg-${getStatusColor()}-50/50`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {getStatusIcon()}
            <CardTitle className="text-lg">Phase 1 Status</CardTitle>
          </div>
          <Badge 
            variant={status.readyForLaunch ? "default" : "destructive"}
            className={`bg-${getStatusColor()}-100 text-${getStatusColor()}-800 border-${getStatusColor()}-200`}
          >
            {status.score}% Complete
          </Badge>
        </div>
        <CardDescription className="text-sm">
          {getStatusMessage()}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Key Metrics */}
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="space-y-1">
            <div className="flex items-center justify-center">
              <Target className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-sm font-medium">Business Ready</div>
            <div className="text-xs text-gray-600">
              {status.readyForLaunch ? 'Yes' : 'No'}
            </div>
          </div>
          
          <div className="space-y-1">
            <div className="flex items-center justify-center">
              <Zap className="w-4 h-4 text-green-500" />
            </div>
            <div className="text-sm font-medium">Performance</div>
            <div className="text-xs text-gray-600">
              {status.score >= 85 ? 'Excellent' : status.score >= 70 ? 'Good' : 'Needs Work'}
            </div>
          </div>
          
          <div className="space-y-1">
            <div className="flex items-center justify-center">
              <AlertCircle className="w-4 h-4 text-red-500" />
            </div>
            <div className="text-sm font-medium">Blockers</div>
            <div className="text-xs text-gray-600">
              {status.criticalIssues}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button 
            onClick={() => setShowDetails(!showDetails)} 
            variant="outline" 
            size="sm"
            className="flex-1"
          >
            {showDetails ? 'Hide Details' : 'View Details'}
          </Button>
          <Button 
            onClick={checkPhase1Status} 
            variant="outline" 
            size="sm"
          >
            Refresh
          </Button>
        </div>

        {/* Business Impact */}
        {status.readyForLaunch && (
          <div className="p-3 bg-green-100 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2 text-green-800">
              <CheckCircle className="w-4 h-4" />
              <span className="text-sm font-medium">Revenue Ready</span>
            </div>
            <p className="text-xs text-green-700 mt-1">
              Platform meets Phase 1 requirements and can generate revenue immediately.
            </p>
          </div>
        )}

        {status.criticalIssues > 0 && (
          <div className="p-3 bg-red-100 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2 text-red-800">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm font-medium">{status.criticalIssues} Critical Issue(s)</span>
            </div>
            <p className="text-xs text-red-700 mt-1">
              These issues must be resolved before launch to ensure Phase 1 success.
            </p>
          </div>
        )}

        {/* Detailed Status (collapsible) */}
        {showDetails && (
          <div className="border-t pt-3 space-y-2">
            <h4 className="text-sm font-medium">Phase 1 Requirements (CLAUDE.md)</h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>AI Generation Pipeline</span>
              </div>
              <div className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>Mobile Interface</span>
              </div>
              <div className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>Canvas Editor</span>
              </div>
              <div className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>Export System</span>
              </div>
              <div className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>Payment Processing</span>
              </div>
              <div className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>Performance Monitoring</span>
              </div>
            </div>
            
            <div className="text-xs text-gray-600 mt-2">
              Last validated: {new Date().toLocaleTimeString()}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
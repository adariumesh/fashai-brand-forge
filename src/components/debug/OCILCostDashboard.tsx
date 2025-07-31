// OCIL Cost Dashboard - Development debugging component
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { globalCostTracker } from '@/utils/ocilCostCalculator';
import { DollarSign, MessageCircle, TrendingUp, BarChart3, RefreshCw } from 'lucide-react';

export const OCILCostDashboard = () => {
  const [totalStats, setTotalStats] = useState({ totalSpent: 0, totalSaved: 0, conversationCount: 0 });
  const [isVisible, setIsVisible] = useState(false);

  const refreshStats = () => {
    const stats = globalCostTracker.getTotalCosts();
    setTotalStats(stats);
    console.log('💰 OCIL Total Statistics:', stats);
  };

  useEffect(() => {
    refreshStats();
    // Auto-refresh every 10 seconds in development
    const interval = setInterval(refreshStats, 10000);
    return () => clearInterval(interval);
  }, []);

  // Only show in development
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  if (!isVisible) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button
          onClick={() => setIsVisible(true)}
          size="sm"
          variant="outline"
          className="bg-orange-100 border-orange-300 text-orange-700 hover:bg-orange-200"
        >
          <DollarSign className="w-4 h-4 mr-1" />
          Costs
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80">
      <Card className="bg-white border-orange-300 shadow-lg">
        <div className="p-4">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-orange-600" />
              <h3 className="font-semibold text-orange-900">OCIL Cost Dashboard</h3>
              <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">GPT-4o Mini</span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                onClick={refreshStats}
                size="sm"
                variant="ghost"
                className="h-8 w-8 p-0 text-orange-600 hover:bg-orange-100"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
              <Button
                onClick={() => setIsVisible(false)}
                size="sm"
                variant="ghost"
                className="h-8 w-8 p-0 text-orange-600 hover:bg-orange-100"
              >
                ×
              </Button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-orange-50 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <DollarSign className="w-4 h-4 text-orange-600" />
                <span className="text-xs text-orange-700 font-medium">Total Spent</span>
              </div>
              <div className="text-lg font-bold text-orange-900">
                ${totalStats.totalSpent.toFixed(4)}
              </div>
            </div>

            <div className="bg-green-50 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-xs text-green-700 font-medium">Total Saved</span>
              </div>
              <div className="text-lg font-bold text-green-900">
                ${totalStats.totalSaved.toFixed(4)}
              </div>
            </div>

            <div className="bg-blue-50 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <MessageCircle className="w-4 h-4 text-blue-600" />
                <span className="text-xs text-blue-700 font-medium">Conversations</span>
              </div>
              <div className="text-lg font-bold text-blue-900">
                {totalStats.conversationCount}
              </div>
            </div>

            <div className="bg-purple-50 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <BarChart3 className="w-4 h-4 text-purple-600" />
                <span className="text-xs text-purple-700 font-medium">Avg/Conv</span>
              </div>
              <div className="text-lg font-bold text-purple-900">
                ${totalStats.conversationCount > 0 
                  ? (totalStats.totalSpent / totalStats.conversationCount).toFixed(4)
                  : '0.0000'
                }
              </div>
            </div>
          </div>

          {/* Cost Breakdown */}
          <div className="bg-gray-50 rounded-lg p-3">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Expected Costs Per Conversation:</h4>
            <div className="space-y-1 text-xs text-gray-600">
              <div className="flex justify-between">
                <span>GPT-4o Mini Conversation (3-5 msgs):</span>
                <span className="text-green-600 font-medium">$0.002 - $0.003</span>
              </div>
              <div className="flex justify-between">
                <span>DALL-E 3 Generation:</span>
                <span>$0.040</span>
              </div>
              <div className="flex justify-between">
                <span>SD3 Generation (savings):</span>
                <span>$0.020 (-50%)</span>
              </div>
              <div className="flex justify-between font-medium text-gray-700 pt-1 border-t">
                <span>Total per conversation:</span>
                <span className="text-green-600 font-medium">$0.022 - $0.043</span>
              </div>
            </div>
          </div>

          {/* ROI Calculator */}
          {totalStats.conversationCount > 0 && (
            <div className="bg-green-50 rounded-lg p-3 mt-3">
              <h4 className="text-sm font-medium text-green-700 mb-2">ROI Analysis:</h4>
              <div className="space-y-1 text-xs text-green-600">
                <div className="flex justify-between">
                  <span>Savings Rate:</span>
                  <span>{totalStats.totalSpent > 0 
                    ? Math.round((totalStats.totalSaved / totalStats.totalSpent) * 100)
                    : 0}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Cost per saved cent:</span>
                  <span>${totalStats.totalSaved > 0 
                    ? (totalStats.totalSpent / (totalStats.totalSaved * 100)).toFixed(3)
                    : '0.000'}</span>
                </div>
              </div>
            </div>
          )}

          {/* Debug Info */}
          <div className="mt-3 text-xs text-gray-500 text-center">
            Development Mode • Auto-refresh: 10s
          </div>
        </div>
      </Card>
    </div>
  );
};
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { DollarSign, Users, TrendingUp, AlertCircle } from 'lucide-react';

interface PaymentMetrics {
  totalRevenue: number;
  totalOrders: number;
  successRate: number;
  avgOrderValue: number;
  paypalTransactions: number;
  pendingPayouts: number;
  recentTransactions: {
    id: string;
    amount: number;
    status: string;
    method: string;
    date: string;
  }[];
}

export const PaymentAnalytics = () => {
  const [metrics, setMetrics] = useState<PaymentMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPaymentMetrics();
  }, []);

  const fetchPaymentMetrics = async () => {
    try {
      setLoading(true);
      
      // Fetch payment metrics from database
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select(`
          id,
          total_amount,
          currency,
          status,
          payment_status,
          paypal_order_id,
          paypal_payment_id,
          created_at,
          order_details
        `)
        .order('created_at', { ascending: false });

      if (ordersError) throw ordersError;

      // Fetch creator payouts
      const { data: payouts, error: payoutsError } = await supabase
        .from('creator_payouts')
        .select('amount, status, created_at')
        .eq('status', 'pending');

      if (payoutsError) throw payoutsError;

      // Calculate metrics
      const totalRevenue = orders?.reduce((sum, order) => 
        sum + (order.total_amount || 0), 0) || 0;
      
      const totalOrders = orders?.length || 0;
      const successfulOrders = orders?.filter(o => o.payment_status === 'paid').length || 0;
      const successRate = totalOrders > 0 ? (successfulOrders / totalOrders) * 100 : 0;
      const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
      const paypalTransactions = orders?.filter(o => o.paypal_order_id).length || 0;
      const pendingPayouts = payouts?.length || 0;

      const recentTransactions = orders?.slice(0, 5).map(order => ({
        id: order.id,
        amount: order.total_amount,
        status: order.payment_status,
        method: order.paypal_order_id ? 'PayPal' : 'Other',
        date: order.created_at
      })) || [];

      setMetrics({
        totalRevenue,
        totalOrders,
        successRate,
        avgOrderValue,
        paypalTransactions,
        pendingPayouts,
        recentTransactions
      });

    } catch (err) {
      console.error('Error fetching payment metrics:', err);
      setError('Failed to load payment analytics');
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map(i => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-8 bg-gray-200 rounded w-1/2"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200">
        <CardContent className="p-6">
          <div className="flex items-center gap-2 text-red-600">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!metrics) return null;

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Revenue</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(metrics.totalRevenue)}
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Orders</p>
                <p className="text-2xl font-bold">{metrics.totalOrders}</p>
              </div>
              <Users className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Success Rate</p>
                <p className="text-2xl font-bold text-green-600">
                  {metrics.successRate.toFixed(1)}%
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Avg Order Value</p>
                <p className="text-2xl font-bold">
                  {formatCurrency(metrics.avgOrderValue)}
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* PayPal Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">PayPal Integration</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">PayPal Transactions</span>
                <Badge variant="outline">{metrics.paypalTransactions}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">PayPal Revenue</span>
                <span className="font-medium">
                  {formatCurrency(metrics.totalRevenue * 0.8)} {/* Estimate */}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Creator Payouts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Pending Payouts</span>
                <Badge variant="outline" className="bg-yellow-50">
                  {metrics.pendingPayouts}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Status</span>
                <Badge 
                  variant={metrics.pendingPayouts > 0 ? "destructive" : "default"}
                  className={metrics.pendingPayouts > 0 ? "bg-yellow-100 text-yellow-800" : "bg-green-100 text-green-800"}
                >
                  {metrics.pendingPayouts > 0 ? "Action Required" : "Up to Date"}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {metrics.recentTransactions.length > 0 ? (
              metrics.recentTransactions.map((transaction, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <div>
                      <p className="font-medium">{formatCurrency(transaction.amount)}</p>
                      <p className="text-sm text-gray-600">
                        {transaction.method} • {new Date(transaction.date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <Badge className={getStatusColor(transaction.status)}>
                    {transaction.status}
                  </Badge>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>No transactions yet</p>
                <p className="text-sm">Start selling to see your payment analytics</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
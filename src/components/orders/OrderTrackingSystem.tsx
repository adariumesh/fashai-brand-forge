import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { 
  Package, 
  Truck, 
  Clock, 
  Check, 
  AlertCircle, 
  MapPin, 
  Calendar, 
  User, 
  Mail, 
  Phone,
  Copy,
  Download,
  Share2,
  RefreshCw,
  Eye,
  Star,
  MessageCircle,
  Zap,
  Heart,
  ShoppingCart,
  Home,
  Building,
  Plane,
  Ship,
  Train,
  Search,
  Filter,
  ExternalLink,
  FileText,
  CreditCard,
  Shield,
  Bell,
  Settings
} from 'lucide-react';

interface OrderStatus {
  id: string;
  status: 'pending' | 'confirmed' | 'production' | 'quality_check' | 'shipped' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'cancelled' | 'returned';
  timestamp: string;
  title: string;
  description: string;
  location?: string;
  estimatedDate?: string;
  isCompleted: boolean;
  isCurrent: boolean;
}

interface Order {
  id: string;
  designId: string;
  designTitle: string;
  designImageUrl: string;
  mockupImageUrl: string;
  creatorName: string;
  creatorId: string;
  orderNumber: string;
  orderDate: string;
  status: OrderStatus['status'];
  statusHistory: OrderStatus[];
  variant: {
    color: string;
    size: string;
    price: number;
  };
  quantity: number;
  total: number;
  shipping: {
    carrier: string;
    trackingNumber?: string;
    method: string;
    address: {
      name: string;
      street: string;
      city: string;
      state: string;
      zipCode: string;
      country: string;
    };
    estimatedDelivery: string;
  };
  payment: {
    method: string;
    last4?: string;
    status: 'paid' | 'pending' | 'failed' | 'refunded';
  };
  support: {
    canCancel: boolean;
    canReturn: boolean;
    returnWindow: string;
  };
}

interface OrderTrackingSystemProps {
  orderId?: string;
  userId?: string;
  onOrderUpdate?: (order: Order) => void;
  showAllOrders?: boolean;
}

export const OrderTrackingSystem: React.FC<OrderTrackingSystemProps> = ({
  orderId,
  userId,
  onOrderUpdate,
  showAllOrders = true
}) => {
  const { toast } = useToast();

  // State management
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [trackingInput, setTrackingInput] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'status'>('date');
  const [showTrackingModal, setShowTrackingModal] = useState(false);

  // Sample order data
  const sampleOrders: Order[] = [
    {
      id: 'order-1',
      designId: 'design-1',
      designTitle: 'Neon Dragon Warrior',
      designImageUrl: '/designs/neon-dragon.png',
      mockupImageUrl: '/mockups/neon-dragon-tshirt.jpg',
      creatorName: 'Alex Chen',
      creatorId: 'creator-1',
      orderNumber: 'FB-2024-001234',
      orderDate: '2024-12-15T10:30:00Z',
      status: 'in_transit',
      statusHistory: [
        {
          id: 'status-1',
          status: 'pending',
          timestamp: '2024-12-15T10:30:00Z',
          title: 'Order Placed',
          description: 'Your order has been successfully placed',
          isCompleted: true,
          isCurrent: false
        },
        {
          id: 'status-2',
          status: 'confirmed',
          timestamp: '2024-12-15T11:15:00Z',
          title: 'Order Confirmed',
          description: 'Payment processed and order confirmed',
          isCompleted: true,
          isCurrent: false
        },
        {
          id: 'status-3',
          status: 'production',
          timestamp: '2024-12-16T09:00:00Z',
          title: 'In Production',
          description: 'Your custom design is being printed',
          location: 'Production Facility - Austin, TX',
          isCompleted: true,
          isCurrent: false
        },
        {
          id: 'status-4',
          status: 'quality_check',
          timestamp: '2024-12-17T14:30:00Z',
          title: 'Quality Check',
          description: 'Product passed quality inspection',
          isCompleted: true,
          isCurrent: false
        },
        {
          id: 'status-5',
          status: 'shipped',
          timestamp: '2024-12-17T16:45:00Z',
          title: 'Shipped',
          description: 'Package has left our facility',
          location: 'Austin, TX',
          isCompleted: true,
          isCurrent: false
        },
        {
          id: 'status-6',
          status: 'in_transit',
          timestamp: '2024-12-18T08:20:00Z',
          title: 'In Transit',
          description: 'Package is on its way to you',
          location: 'Dallas, TX',
          estimatedDate: '2024-12-20',
          isCompleted: false,
          isCurrent: true
        }
      ],
      variant: {
        color: 'Black',
        size: 'Large',
        price: 24.99
      },
      quantity: 1,
      total: 34.97,
      shipping: {
        carrier: 'FedEx',
        trackingNumber: '1234567890123456',
        method: 'Standard Shipping (5-7 days)',
        address: {
          name: 'John Doe',
          street: '123 Main Street',
          city: 'New York',
          state: 'NY',
          zipCode: '10001',
          country: 'US'
        },
        estimatedDelivery: '2024-12-20T17:00:00Z'
      },
      payment: {
        method: 'Credit Card',
        last4: '4242',
        status: 'paid'
      },
      support: {
        canCancel: false,
        canReturn: true,
        returnWindow: '30 days'
      }
    },
    {
      id: 'order-2',
      designId: 'design-2',
      designTitle: 'Minimalist Mountain',
      designImageUrl: '/designs/minimal-mountain.png',
      mockupImageUrl: '/mockups/minimal-mountain-tshirt.jpg',
      creatorName: 'Sarah Kim',
      creatorId: 'creator-2',
      orderNumber: 'FB-2024-001235',
      orderDate: '2024-12-10T15:20:00Z',
      status: 'delivered',
      statusHistory: [
        {
          id: 'status-7',
          status: 'pending',
          timestamp: '2024-12-10T15:20:00Z',
          title: 'Order Placed',
          description: 'Your order has been successfully placed',
          isCompleted: true,
          isCurrent: false
        },
        {
          id: 'status-8',
          status: 'delivered',
          timestamp: '2024-12-14T14:30:00Z',
          title: 'Delivered',
          description: 'Package delivered to your doorstep',
          location: 'New York, NY',
          isCompleted: true,
          isCurrent: true
        }
      ],
      variant: {
        color: 'White',
        size: 'Medium',
        price: 19.99
      },
      quantity: 2,
      total: 49.97,
      shipping: {
        carrier: 'UPS',
        trackingNumber: '1Z9876543210987654',
        method: 'Express Shipping (2-3 days)',
        address: {
          name: 'John Doe',
          street: '123 Main Street',
          city: 'New York',
          state: 'NY',
          zipCode: '10001',
          country: 'US'
        },
        estimatedDelivery: '2024-12-14T17:00:00Z'
      },
      payment: {
        method: 'PayPal',
        status: 'paid'
      },
      support: {
        canCancel: false,
        canReturn: true,
        returnWindow: '30 days'
      }
    }
  ];

  useEffect(() => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setOrders(sampleOrders);
      if (orderId) {
        const order = sampleOrders.find(o => o.id === orderId);
        setSelectedOrder(order || null);
      }
      setLoading(false);
    }, 1000);
  }, [orderId]);

  const getStatusIcon = (status: OrderStatus['status']) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4" />;
      case 'confirmed':
        return <Check className="w-4 h-4" />;
      case 'production':
        return <Zap className="w-4 h-4" />;
      case 'quality_check':
        return <Shield className="w-4 h-4" />;
      case 'shipped':
      case 'in_transit':
        return <Truck className="w-4 h-4" />;
      case 'out_for_delivery':
        return <Home className="w-4 h-4" />;
      case 'delivered':
        return <Check className="w-4 h-4" />;
      case 'cancelled':
        return <AlertCircle className="w-4 h-4" />;
      case 'returned':
        return <RefreshCw className="w-4 h-4" />;
      default:
        return <Package className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: OrderStatus['status']) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
      case 'production':
      case 'quality_check':
        return 'bg-blue-100 text-blue-800';
      case 'shipped':
      case 'in_transit':
      case 'out_for_delivery':
        return 'bg-purple-100 text-purple-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
      case 'returned':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const trackOrder = (orderNumber: string) => {
    const order = orders.find(o => 
      o.orderNumber.toLowerCase() === orderNumber.toLowerCase() ||
      o.shipping.trackingNumber?.toLowerCase() === orderNumber.toLowerCase()
    );
    
    if (order) {
      setSelectedOrder(order);
      setShowTrackingModal(true);
    } else {
      toast({
        title: "Order Not Found",
        description: "Please check your order number or tracking number and try again",
        variant: "destructive",
        duration: 3000
      });
    }
  };

  const copyTrackingNumber = (trackingNumber: string) => {
    navigator.clipboard.writeText(trackingNumber);
    toast({
      title: "Tracking Number Copied",
      description: "Tracking number has been copied to your clipboard",
      duration: 2000
    });
  };

  const openCarrierTracking = (carrier: string, trackingNumber: string) => {
    const trackingUrls: Record<string, string> = {
      'FedEx': `https://www.fedex.com/fedextrack/?tracknumber=${trackingNumber}`,
      'UPS': `https://www.ups.com/track?tracknum=${trackingNumber}`,
      'USPS': `https://tools.usps.com/go/TrackConfirmAction?tLabels=${trackingNumber}`,
      'DHL': `https://www.dhl.com/en/express/tracking.html?brand=DHL&AWB=${trackingNumber}`
    };
    
    const url = trackingUrls[carrier];
    if (url) {
      window.open(url, '_blank');
    }
  };

  const filteredOrders = orders.filter(order => {
    if (filterStatus === 'all') return true;
    return order.status === filterStatus;
  }).sort((a, b) => {
    if (sortBy === 'date') {
      return new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime();
    }
    return a.status.localeCompare(b.status);
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/2 mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header and Quick Track */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Package className="w-6 h-6" />
            Order Tracking
          </h1>
          <p className="text-gray-600">Track your custom design orders</p>
        </div>
        
        <div className="flex gap-2 w-full md:w-auto">
          <Input
            placeholder="Order # or Tracking #"
            value={trackingInput}
            onChange={(e) => setTrackingInput(e.target.value)}
            className="md:w-64"
          />
          <Button onClick={() => trackOrder(trackingInput)}>
            <Search className="w-4 h-4 mr-2" />
            Track
          </Button>
        </div>
      </div>

      {showAllOrders && (
        <>
          {/* Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row gap-4 items-center">
                <div className="flex gap-2">
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="px-3 py-2 border rounded-lg"
                  >
                    <option value="all">All Orders</option>
                    <option value="pending">Pending</option>
                    <option value="production">In Production</option>
                    <option value="in_transit">In Transit</option>
                    <option value="delivered">Delivered</option>
                  </select>
                  
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'date' | 'status')}
                    className="px-3 py-2 border rounded-lg"
                  >
                    <option value="date">Sort by Date</option>
                    <option value="status">Sort by Status</option>
                  </select>
                </div>
                
                <div className="text-sm text-gray-600 ml-auto">
                  {filteredOrders.length} order{filteredOrders.length !== 1 ? 's' : ''} found
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Orders List */}
          <div className="grid gap-6">
            {filteredOrders.map((order) => (
              <Card key={order.id} className="cursor-pointer hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex gap-4">
                    <img
                      src={order.mockupImageUrl}
                      alt={order.designTitle}
                      className="w-20 h-20 object-cover rounded-lg"
                    />
                    
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-semibold text-lg">{order.designTitle}</h3>
                          <p className="text-gray-600">by {order.creatorName}</p>
                          <p className="text-sm text-gray-500">Order #{order.orderNumber}</p>
                        </div>
                        
                        <Badge className={getStatusColor(order.status)}>
                          {getStatusIcon(order.status)}
                          <span className="ml-1 capitalize">{order.status.replace('_', ' ')}</span>
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <div className="text-gray-600">Variant</div>
                          <div className="font-medium">{order.variant.color} - {order.variant.size}</div>
                        </div>
                        <div>
                          <div className="text-gray-600">Quantity</div>
                          <div className="font-medium">{order.quantity}</div>
                        </div>
                        <div>
                          <div className="text-gray-600">Total</div>
                          <div className="font-medium">${order.total.toFixed(2)}</div>
                        </div>
                        <div>
                          <div className="text-gray-600">Order Date</div>
                          <div className="font-medium">
                            {new Date(order.orderDate).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex gap-2 mt-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedOrder(order);
                            setShowTrackingModal(true);
                          }}
                        >
                          <Eye className="w-4 h-4 mr-2" />
                          View Details
                        </Button>
                        
                        {order.shipping.trackingNumber && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openCarrierTracking(order.shipping.carrier, order.shipping.trackingNumber!)}
                          >
                            <ExternalLink className="w-4 h-4 mr-2" />
                            Track on {order.shipping.carrier}
                          </Button>
                        )}
                        
                        {order.status === 'delivered' && (
                          <Button variant="outline" size="sm">
                            <Star className="w-4 h-4 mr-2" />
                            Review
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredOrders.length === 0 && (
            <Card>
              <CardContent className="p-12 text-center">
                <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">No orders found</h3>
                <p className="text-gray-600 mb-6">
                  {filterStatus === 'all' 
                    ? "You haven't placed any orders yet" 
                    : `No orders with status: ${filterStatus}`
                  }
                </p>
                <Button onClick={() => window.location.href = '/create'}>
                  <Zap className="w-4 h-4 mr-2" />
                  Create Your First Design
                </Button>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Order Detail Modal */}
      <Dialog open={showTrackingModal} onOpenChange={setShowTrackingModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="w-5 h-5" />
              Order Details - {selectedOrder?.orderNumber}
            </DialogTitle>
            <DialogDescription>
              Track the progress of your custom design order
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-6">
              {/* Order Summary */}
              <div className="flex gap-4 p-4 bg-gray-50 rounded-lg">
                <img
                  src={selectedOrder.mockupImageUrl}
                  alt={selectedOrder.designTitle}
                  className="w-24 h-24 object-cover rounded-lg"
                />
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">{selectedOrder.designTitle}</h3>
                  <p className="text-gray-600">by {selectedOrder.creatorName}</p>
                  <div className="flex items-center gap-4 mt-2 text-sm">
                    <span>{selectedOrder.variant.color} - {selectedOrder.variant.size}</span>
                    <span>Qty: {selectedOrder.quantity}</span>
                    <span className="font-medium">${selectedOrder.total.toFixed(2)}</span>
                  </div>
                </div>
                <Badge className={getStatusColor(selectedOrder.status)} size="lg">
                  {getStatusIcon(selectedOrder.status)}
                  <span className="ml-1 capitalize">{selectedOrder.status.replace('_', ' ')}</span>
                </Badge>
              </div>

              <Tabs defaultValue="tracking" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="tracking">Tracking</TabsTrigger>
                  <TabsTrigger value="shipping">Shipping</TabsTrigger>
                  <TabsTrigger value="support">Support</TabsTrigger>
                </TabsList>

                <TabsContent value="tracking" className="space-y-6">
                  {/* Status Timeline */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Order Progress</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {selectedOrder.statusHistory.map((status, index) => (
                          <div key={status.id} className="flex gap-4">
                            <div className="flex flex-col items-center">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                status.isCompleted 
                                  ? status.isCurrent 
                                    ? 'bg-blue-500 text-white' 
                                    : 'bg-green-500 text-white'
                                  : 'bg-gray-200 text-gray-500'
                              }`}>
                                {getStatusIcon(status.status)}
                              </div>
                              {index < selectedOrder.statusHistory.length - 1 && (
                                <div className={`w-0.5 h-8 mt-2 ${
                                  status.isCompleted ? 'bg-green-500' : 'bg-gray-200'
                                }`} />
                              )}
                            </div>
                            
                            <div className="flex-1 pb-4">
                              <div className="flex items-center justify-between">
                                <h4 className="font-medium">{status.title}</h4>
                                <span className="text-sm text-gray-500">
                                  {new Date(status.timestamp).toLocaleString()}
                                </span>
                              </div>
                              <p className="text-gray-600 text-sm">{status.description}</p>
                              {status.location && (
                                <p className="text-gray-500 text-xs flex items-center gap-1 mt-1">
                                  <MapPin className="w-3 h-3" />
                                  {status.location}
                                </p>
                              )}
                              {status.estimatedDate && (
                                <p className="text-blue-600 text-xs flex items-center gap-1 mt-1">
                                  <Calendar className="w-3 h-3" />
                                  Estimated: {new Date(status.estimatedDate).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Tracking Number */}
                  {selectedOrder.shipping.trackingNumber && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Tracking Information</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                          <div>
                            <div className="font-medium">Tracking Number</div>
                            <div className="font-mono text-lg">{selectedOrder.shipping.trackingNumber}</div>
                            <div className="text-sm text-gray-600">Carrier: {selectedOrder.shipping.carrier}</div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => copyTrackingNumber(selectedOrder.shipping.trackingNumber!)}
                            >
                              <Copy className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => openCarrierTracking(selectedOrder.shipping.carrier, selectedOrder.shipping.trackingNumber!)}
                            >
                              <ExternalLink className="w-4 h-4 mr-2" />
                              Track on {selectedOrder.shipping.carrier}
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="shipping" className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle>Shipping Address</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div className="font-medium">{selectedOrder.shipping.address.name}</div>
                          <div>{selectedOrder.shipping.address.street}</div>
                          <div>
                            {selectedOrder.shipping.address.city}, {selectedOrder.shipping.address.state} {selectedOrder.shipping.address.zipCode}
                          </div>
                          <div>{selectedOrder.shipping.address.country}</div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Delivery Information</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span>Shipping Method</span>
                            <span className="font-medium">{selectedOrder.shipping.method}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Estimated Delivery</span>
                            <span className="font-medium">
                              {new Date(selectedOrder.shipping.estimatedDelivery).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Carrier</span>
                            <span className="font-medium">{selectedOrder.shipping.carrier}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                <TabsContent value="support" className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle>Order Actions</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {selectedOrder.support.canCancel && (
                          <Button variant="outline" className="w-full justify-start text-red-600">
                            <AlertCircle className="w-4 h-4 mr-2" />
                            Cancel Order
                          </Button>
                        )}
                        
                        {selectedOrder.support.canReturn && (
                          <Button variant="outline" className="w-full justify-start">
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Request Return
                          </Button>
                        )}
                        
                        <Button variant="outline" className="w-full justify-start">
                          <MessageCircle className="w-4 h-4 mr-2" />
                          Contact Support
                        </Button>
                        
                        <Button variant="outline" className="w-full justify-start">
                          <Download className="w-4 h-4 mr-2" />
                          Download Invoice
                        </Button>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Order Information</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex justify-between">
                          <span>Order Number</span>
                          <span className="font-medium">{selectedOrder.orderNumber}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Order Date</span>
                          <span className="font-medium">
                            {new Date(selectedOrder.orderDate).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Payment Method</span>
                          <span className="font-medium">
                            {selectedOrder.payment.method}
                            {selectedOrder.payment.last4 && ` ****${selectedOrder.payment.last4}`}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Return Window</span>
                          <span className="font-medium">{selectedOrder.support.returnWindow}</span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Star, Users, Clock, CheckCircle } from 'lucide-react';

interface Review {
  id: string;
  name: string;
  design: string;
  rating: number;
  comment: string;
  timeAgo: string;
  verified: boolean;
}

interface RecentOrder {
  id: string;
  design: string;
  location: string;
  timeAgo: string;
}

const SAMPLE_REVIEWS: Review[] = [
  {
    id: '1',
    name: 'Sarah M.',
    design: 'Neon Dragon',
    rating: 5,
    comment: 'Amazing quality! The AI nailed exactly what I wanted.',
    timeAgo: '2 hours ago',
    verified: true
  },
  {
    id: '2', 
    name: 'Mike T.',
    design: 'Vintage Sunset',
    rating: 5,
    comment: 'Super fast delivery and the design looks perfect on the shirt.',
    timeAgo: '5 hours ago',
    verified: true
  },
  {
    id: '3',
    name: 'Alex K.',
    design: 'Geometric Wolf',
    rating: 4,
    comment: 'Creative design, great fit. Will definitely order again!',
    timeAgo: '1 day ago',
    verified: true
  },
  {
    id: '4',
    name: 'Emma R.',
    design: 'Street Art Cat',
    rating: 5,
    comment: 'Love how unique my design turned out. Gets compliments everywhere!',
    timeAgo: '2 days ago',
    verified: true
  }
];

const RECENT_ORDERS: RecentOrder[] = [
  { id: '1', design: 'Cool Dragon Design', location: 'New York', timeAgo: '3 min ago' },
  { id: '2', design: 'Minimalist Mountains', location: 'California', timeAgo: '7 min ago' },
  { id: '3', design: 'Cyberpunk Robot', location: 'Texas', timeAgo: '12 min ago' },
  { id: '4', design: 'Vintage Flowers', location: 'Florida', timeAgo: '18 min ago' },
  { id: '5', design: 'Abstract Waves', location: 'Washington', timeAgo: '25 min ago' }
];

export const SocialProof = () => {
  const [currentReview, setCurrentReview] = useState(0);
  const [currentOrder, setCurrentOrder] = useState(0);
  const [showUrgency, setShowUrgency] = useState(true);

  // Rotate reviews every 4 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentReview(prev => (prev + 1) % SAMPLE_REVIEWS.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Rotate recent orders every 3 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentOrder(prev => (prev + 1) % RECENT_ORDERS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Hide urgency banner after 10 seconds
  useEffect(() => {
    const timer = setTimeout(() => setShowUrgency(false), 10000);
    return () => clearTimeout(timer);
  }, []);

  const review = SAMPLE_REVIEWS[currentReview];
  const order = RECENT_ORDERS[currentOrder];

  if (!review || !order) {
    return null; // Safety check
  }

  return (
    <div className="space-y-4">
      {/* Urgency Banner */}
      {showUrgency && (
        <Card className="bg-gradient-to-r from-red-50 to-orange-50 border-orange-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-center gap-2 text-center">
              <Clock className="w-4 h-4 text-orange-600 animate-pulse" />
              <span className="text-sm font-medium text-orange-800">
                🔥 <strong>47 people</strong> are viewing this page right now
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Customer Reviews */}
      <Card className="border-green-200 bg-green-50/50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium text-green-800">{review.name}</span>
                {review.verified && (
                  <Badge variant="outline" className="text-xs bg-green-100 text-green-700 border-green-300">
                    Verified Purchase
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1 mb-2">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3 h-3 ${
                      i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
                    }`}
                  />
                ))}
                <span className="text-xs text-green-600 ml-1">"{review.design}"</span>
              </div>
              <p className="text-sm text-green-700 mb-1">"{review.comment}"</p>
              <span className="text-xs text-green-600">{review.timeAgo}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Orders */}
      <Card className="border-blue-200 bg-blue-50/50">
        <CardContent className="p-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600" />
            <div className="flex-1">
              <span className="text-sm text-blue-800">
                Someone in <strong>{order.location}</strong> just ordered 
                <span className="font-medium"> "{order.design}"</span>
              </span>
              <div className="text-xs text-blue-600">{order.timeAgo}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Overall Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="bg-purple-50 border-purple-200">
          <CardContent className="p-3 text-center">
            <div className="text-lg font-bold text-purple-800">15,000+</div>
            <div className="text-xs text-purple-600">Designs Created</div>
          </CardContent>
        </Card>
        <Card className="bg-indigo-50 border-indigo-200">
          <CardContent className="p-3 text-center">
            <div className="text-lg font-bold text-indigo-800">4.9/5</div>
            <div className="text-xs text-indigo-600">Avg Rating</div>
          </CardContent>
        </Card>
        <Card className="bg-pink-50 border-pink-200">
          <CardContent className="p-3 text-center">
            <div className="text-lg font-bold text-pink-800">98%</div>
            <div className="text-xs text-pink-600">Love Their Shirt</div>
          </CardContent>
        </Card>
      </div>

      {/* Trust Badges */}
      <div className="flex justify-center items-center gap-4 py-2">
        <div className="flex items-center gap-1 text-xs text-gray-600">
          <CheckCircle className="w-3 h-3 text-green-500" />
          <span>Secure Payments</span>
        </div>
        <div className="flex items-center gap-1 text-xs text-gray-600">
          <CheckCircle className="w-3 h-3 text-green-500" />
          <span>Free Returns</span>
        </div>
        <div className="flex items-center gap-1 text-xs text-gray-600">
          <CheckCircle className="w-3 h-3 text-green-500" />
          <span>24/7 Support</span>
        </div>
      </div>
    </div>
  );
};

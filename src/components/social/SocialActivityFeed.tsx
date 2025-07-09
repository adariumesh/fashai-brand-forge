import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  Activity, 
  Heart, 
  ShoppingCart, 
  Users, 
  Palette, 
  BookOpen, 
  Award, 
  Trophy, 
  MessageCircle, 
  Share2,
  Eye,
  Clock,
  TrendingUp,
  User,
  RefreshCw
} from 'lucide-react';

interface ActivityItem {
  id: string;
  user_id: string;
  activity_type: string;
  activity_data: Record<string, unknown>;
  created_at: string;
  target_user_id?: string;
  target_design_id?: string;
  target_collection_id?: string;
  profiles: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string;
    is_verified: boolean;
  };
  target_user_profile?: {
    username: string;
    display_name: string;
  };
  target_design?: {
    title: string;
    asset_url: string;
  };
  target_collection?: {
    name: string;
  };
}

interface SocialActivityFeedProps {
  showFollowingOnly?: boolean;
  userId?: string;
  limit?: number;
  className?: string;
}

export const SocialActivityFeed: React.FC<SocialActivityFeedProps> = ({
  showFollowingOnly = false,
  userId,
  limit = 20,
  className = ''
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadActivities();
  }, [user, showFollowingOnly, userId, limit]);

  const loadActivities = async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('user_activity_feed')
        .select(`
          *,
          profiles!user_id(
            id,
            username,
            display_name,
            avatar_url,
            is_verified
          ),
          target_user_profile:profiles!target_user_id(
            username,
            display_name
          ),
          target_design:published_designs!target_design_id(
            title,
            designs(asset_url)
          ),
          target_collection:user_collections!target_collection_id(
            name
          )
        `)
        .eq('is_public', true)
        .order('created_at', { ascending: false })
        .limit(limit);

      // Filter by specific user if provided
      if (userId) {
        query = query.eq('user_id', userId);
      }

      // Filter by following only if user is authenticated and option is enabled
      if (showFollowingOnly && user) {
        const { data: following } = await supabase
          .from('user_follows')
          .select('following_id')
          .eq('follower_id', user.id);

        if (following && following.length > 0) {
          const followingIds = following.map(f => f.following_id);
          query = query.in('user_id', followingIds);
        } else {
          // If user follows no one, show empty feed
          setActivities([]);
          return;
        }
      }

      const { data, error } = await query;

      if (error) throw error;

      setActivities(data || []);
    } catch (error) {
      console.error('Error loading activities:', error);
      toast({
        title: "Error",
        description: "Failed to load activity feed",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadActivities();
    setRefreshing(false);
  };

  const getActivityIcon = (activityType: string) => {
    switch (activityType) {
      case 'design_published':
        return <Palette className="w-4 h-4 text-blue-600" />;
      case 'design_liked':
        return <Heart className="w-4 h-4 text-red-500" />;
      case 'design_purchased':
        return <ShoppingCart className="w-4 h-4 text-green-600" />;
      case 'user_followed':
        return <Users className="w-4 h-4 text-purple-600" />;
      case 'collection_created':
        return <BookOpen className="w-4 h-4 text-orange-600" />;
      case 'achievement_earned':
        return <Award className="w-4 h-4 text-yellow-600" />;
      case 'badge_awarded':
        return <Trophy className="w-4 h-4 text-gold-600" />;
      default:
        return <Activity className="w-4 h-4 text-gray-600" />;
    }
  };

  const getActivityMessage = (activity: ActivityItem) => {
    const { activity_type, profiles, target_user_profile, target_design, target_collection } = activity;
    const userName = profiles.display_name || profiles.username;

    switch (activity_type) {
      case 'design_published':
        return (
          <span>
            <strong>{userName}</strong> published a new design
            {target_design && (
              <span className="text-blue-600 ml-1">"{target_design.title}"</span>
            )}
          </span>
        );
      case 'design_liked':
        return (
          <span>
            <strong>{userName}</strong> liked a design
            {target_design && (
              <span className="text-blue-600 ml-1">"{target_design.title}"</span>
            )}
          </span>
        );
      case 'design_purchased':
        return (
          <span>
            <strong>{userName}</strong> purchased a design
            {target_design && (
              <span className="text-blue-600 ml-1">"{target_design.title}"</span>
            )}
          </span>
        );
      case 'user_followed':
        return (
          <span>
            <strong>{userName}</strong> started following
            {target_user_profile && (
              <span className="text-blue-600 ml-1">
                {target_user_profile.display_name || target_user_profile.username}
              </span>
            )}
          </span>
        );
      case 'collection_created':
        return (
          <span>
            <strong>{userName}</strong> created a new collection
            {target_collection && (
              <span className="text-blue-600 ml-1">"{target_collection.name}"</span>
            )}
          </span>
        );
      case 'achievement_earned':
        return (
          <span>
            <strong>{userName}</strong> earned an achievement
            {activity.activity_data?.achievement_title && (
              <span className="text-blue-600 ml-1">"{activity.activity_data.achievement_title}"</span>
            )}
          </span>
        );
      case 'badge_awarded':
        return (
          <span>
            <strong>{userName}</strong> received a badge
            {activity.activity_data?.badge_title && (
              <span className="text-blue-600 ml-1">"{activity.activity_data.badge_title}"</span>
            )}
          </span>
        );
      default:
        return <span><strong>{userName}</strong> performed an activity</span>;
    }
  };

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) {
      return `${diffInSeconds}s ago`;
    } else if (diffInSeconds < 3600) {
      return `${Math.floor(diffInSeconds / 60)}m ago`;
    } else if (diffInSeconds < 86400) {
      return `${Math.floor(diffInSeconds / 3600)}h ago`;
    } else {
      return `${Math.floor(diffInSeconds / 86400)}d ago`;
    }
  };

  const handleUserClick = (username: string) => {
    window.location.href = `/profile/${username}`;
  };

  const handleDesignClick = (designId: string) => {
    window.location.href = `/storefront?design=${designId}`;
  };

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Activity Feed
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                <div className="flex-1 space-y-1">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            {showFollowingOnly ? 'Following' : 'Activity Feed'}
          </CardTitle>
          <Button
            onClick={handleRefresh}
            variant="ghost"
            size="sm"
            disabled={refreshing}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <div className="text-center py-12">
            <Activity className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <p className="text-gray-600 mb-2">No activity yet</p>
            <p className="text-sm text-gray-500">
              {showFollowingOnly 
                ? "Follow some creators to see their activity here"
                : "Activity will appear here as users interact with the platform"
              }
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((activity) => (
              <div key={activity.id} className="flex items-start gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors">
                <div className="relative">
                  <Avatar 
                    className="w-10 h-10 cursor-pointer"
                    onClick={() => handleUserClick(activity.profiles.username)}
                  >
                    <AvatarImage src={activity.profiles.avatar_url} alt={activity.profiles.username} />
                    <AvatarFallback>
                      {activity.profiles.display_name?.charAt(0) || activity.profiles.username.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-white rounded-full border-2 border-gray-100 flex items-center justify-center">
                    {getActivityIcon(activity.activity_type)}
                  </div>
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm">
                      {getActivityMessage(activity)}
                    </p>
                    {activity.profiles.is_verified && (
                      <Badge variant="secondary" className="text-xs">
                        Verified
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {getTimeAgo(activity.created_at)}
                    </span>
                  </div>
                </div>

                {/* Design thumbnail if applicable */}
                {activity.target_design && (
                  <div 
                    className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden cursor-pointer"
                    onClick={() => handleDesignClick(activity.target_design_id!)}
                  >
                    <img
                      src={activity.target_design.asset_url}
                      alt={activity.target_design.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
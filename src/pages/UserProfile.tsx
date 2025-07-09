import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth.tsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Header } from '@/components/layout/Header';
import { 
  User, 
  MapPin, 
  Link, 
  Calendar, 
  Star, 
  Eye, 
  Heart, 
  ShoppingCart, 
  Users, 
  Grid3X3,
  List,
  MessageCircle,
  UserPlus,
  UserMinus,
  Share2,
  Settings,
  Award,
  Trophy,
  Target,
  BarChart3,
  BookOpen,
  Clock,
  CheckCircle,
  ExternalLink,
  Instagram,
  Twitter,
  Linkedin,
  Globe,
  Mail,
  Phone,
  Edit,
  Camera,
  Upload,
  Palette,
  Sparkles,
  TrendingUp,
  Activity
} from 'lucide-react';

interface UserProfile {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string;
  cover_image_url: string;
  website_url: string;
  location: string;
  specialties: string[];
  is_verified: boolean;
  is_featured_creator: boolean;
  creator_since: string;
  total_followers: number;
  total_following: number;
  total_designs: number;
  total_sales: number;
  profile_views: number;
  profile_completion_score: number;
  social_links: Record<string, string>;
  achievements: Record<string, unknown>;
  creator_stats: Record<string, unknown>;
  recent_designs: RecentDesign[];
  featured_collections: FeaturedCollection[];
  activity_summary: Record<string, unknown>;
}

interface RecentDesign {
  id: string;
  title: string;
  asset_url: string;
  view_count: number;
  like_count: number;
  created_at: string;
}

interface FeaturedCollection {
  id: string;
  name: string;
  description: string;
  design_count: number;
  cover_design_url: string;
}

interface UserCollection {
  id: string;
  name: string;
  description: string;
  design_count: number;
  is_public: boolean;
  cover_design_url: string;
  created_at: string;
}

interface UserActivity {
  id: string;
  activity_type: string;
  activity_data: Record<string, unknown>;
  created_at: string;
  target_user_id?: string;
  target_design_id?: string;
}

export const UserProfile: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [activeTab, setActiveTab] = useState('designs');
  const [collections, setCollections] = useState<UserCollection[]>([]);
  const [activities, setActivities] = useState<UserActivity[]>([]);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);

  useEffect(() => {
    if (username) {
      loadUserProfile();
      loadUserCollections();
      loadUserActivities();
    }
  }, [username, user, loadUserProfile, loadUserCollections, loadUserActivities]);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      
      // Get user profile by username
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('username', username)
        .single();

      if (profileError) throw profileError;

      // Get detailed profile with stats
      const { data: detailedProfile, error: detailError } = await supabase
        .rpc<UserProfile[]>('get_user_profile', { profile_user_id: profileData.id });

      if (detailError) throw detailError;

      if (detailedProfile && detailedProfile.length > 0) {
        setProfile(detailedProfile[0]);
        setFollowersCount(detailedProfile[0].total_followers);
        setFollowingCount(detailedProfile[0].total_following);
        setIsOwnProfile(user?.id === detailedProfile[0].id);
      }

      // Check if current user is following this profile
      if (user && user.id !== profileData.id) {
        const { data: followData } = await supabase
          .from('user_follows')
          .select('id')
          .eq('follower_id', user.id)
          .eq('following_id', profileData.id)
          .single();

        setIsFollowing(!!followData);
      }

      // Track profile view
      if (user && user.id !== profileData.id) {
        await supabase
          .from('profile_views')
          .insert({
            profile_id: profileData.id,
            viewer_id: user.id,
            view_source: 'direct'
          });
      }

    } catch (error) {
      console.error('Error loading user profile:', error);
      toast({
        title: "Error",
        description: "Failed to load user profile",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadUserCollections = async () => {
    if (!profile) return;

    try {
      const { data, error } = await supabase
        .from('user_collections')
        .select(`
          *,
          published_designs!cover_design_id(
            designs(asset_url)
          )
        `)
        .eq('user_id', profile.id)
        .eq('is_public', true)
        .order('sort_order', { ascending: true });

      if (error) throw error;
      setCollections(data || []);
    } catch (error) {
      console.error('Error loading collections:', error);
    }
  };

  const loadUserActivities = async () => {
    if (!profile) return;

    try {
      const { data, error } = await supabase
        .from('user_activity_feed')
        .select('*')
        .eq('user_id', profile.id)
        .eq('is_public', true)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setActivities(data || []);
    } catch (error) {
      console.error('Error loading activities:', error);
    }
  };

  const handleFollowToggle = async () => {
    if (!user || !profile) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to follow users",
        variant: "destructive"
      });
      return;
    }

    try {
      if (isFollowing) {
        // Unfollow
        const { error } = await supabase
          .from('user_follows')
          .delete()
          .eq('follower_id', user.id)
          .eq('following_id', profile.id);

        if (error) throw error;
        
        setIsFollowing(false);
        setFollowersCount(prev => prev - 1);
        
        toast({
          title: "Unfollowed",
          description: `You are no longer following ${profile.display_name || profile.username}`,
        });
      } else {
        // Follow
        const { error } = await supabase
          .from('user_follows')
          .insert({
            follower_id: user.id,
            following_id: profile.id
          });

        if (error) throw error;
        
        setIsFollowing(true);
        setFollowersCount(prev => prev + 1);
        
        toast({
          title: "Following",
          description: `You are now following ${profile.display_name || profile.username}`,
        });
      }
    } catch (error) {
      console.error('Error toggling follow:', error);
      toast({
        title: "Error",
        description: "Failed to update follow status",
        variant: "destructive"
      });
    }
  };

  const handleSendMessage = () => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to send messages",
        variant: "destructive"
      });
      return;
    }
    
    // Navigate to messages page with recipient
    navigate(`/messages?to=${profile?.username}`);
  };

  const handleShare = async () => {
    const url = window.location.href;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${profile?.display_name || profile?.username} - Fashai Brand Forge`,
          text: `Check out ${profile?.display_name || profile?.username}'s creative designs`,
          url: url
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } else {
      // Fallback to clipboard
      await navigator.clipboard.writeText(url);
      toast({
        title: "Link Copied",
        description: "Profile link copied to clipboard",
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long'
    });
  };

  const getActivityIcon = (activityType: string) => {
    switch (activityType) {
      case 'design_published':
        return <Palette className="w-4 h-4" />;
      case 'design_liked':
        return <Heart className="w-4 h-4" />;
      case 'design_purchased':
        return <ShoppingCart className="w-4 h-4" />;
      case 'user_followed':
        return <Users className="w-4 h-4" />;
      case 'collection_created':
        return <BookOpen className="w-4 h-4" />;
      case 'achievement_earned':
        return <Award className="w-4 h-4" />;
      case 'badge_awarded':
        return <Trophy className="w-4 h-4" />;
      default:
        return <Activity className="w-4 h-4" />;
    }
  };

  const getActivityMessage = (activity: UserActivity) => {
    switch (activity.activity_type) {
      case 'design_published':
        return 'Published a new design';
      case 'design_liked':
        return 'Liked a design';
      case 'design_purchased':
        return 'Purchased a design';
      case 'user_followed':
        return 'Started following a creator';
      case 'collection_created':
        return 'Created a new collection';
      case 'achievement_earned':
        return 'Earned an achievement';
      case 'badge_awarded':
        return 'Received a badge';
      default:
        return 'Activity';
    }
  };

  const getSocialIcon = (platform: string) => {
    switch (platform) {
      case 'twitter':
        return <Twitter className="w-4 h-4" />;
      case 'instagram':
        return <Instagram className="w-4 h-4" />;
      case 'linkedin':
        return <Linkedin className="w-4 h-4" />;
      case 'website':
        return <Globe className="w-4 h-4" />;
      default:
        return <ExternalLink className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
        <Header user={user} />
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-48 bg-gray-200 rounded-lg mb-8"></div>
            <div className="flex items-center gap-4 mb-6">
              <div className="w-24 h-24 bg-gray-200 rounded-full"></div>
              <div className="space-y-2">
                <div className="h-6 bg-gray-200 rounded w-48"></div>
                <div className="h-4 bg-gray-200 rounded w-32"></div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white rounded-lg p-6">
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
        <Header user={user} />
        <div className="container mx-auto px-4 py-8">
          <Card className="max-w-md mx-auto">
            <CardContent className="p-8 text-center">
              <User className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h2 className="text-2xl font-bold mb-2">Profile Not Found</h2>
              <p className="text-gray-600 mb-4">
                The profile you're looking for doesn't exist or has been removed.
              </p>
              <Button onClick={() => navigate('/storefront')}>
                Browse Designs
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-8">
        {/* Cover Image */}
        <div className="relative h-48 md:h-64 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg mb-8 overflow-hidden">
          {profile.cover_image_url && (
            <img
              src={profile.cover_image_url}
              alt="Cover"
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-black bg-opacity-20"></div>
        </div>

        {/* Profile Header */}
        <div className="relative -mt-16 mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-end gap-6">
            {/* Avatar */}
            <div className="relative">
              <Avatar className="w-32 h-32 border-4 border-white shadow-lg">
                <AvatarImage src={profile.avatar_url} alt={profile.username} />
                <AvatarFallback className="text-2xl font-bold">
                  {profile.display_name?.charAt(0) || profile.username.charAt(0)}
                </AvatarFallback>
              </Avatar>
              {profile.is_verified && (
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-white" />
                </div>
              )}
            </div>

            {/* Profile Info */}
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <h1 className="text-3xl font-bold text-gray-900">
                  {profile.display_name || profile.username}
                </h1>
                {profile.is_featured_creator && (
                  <Badge variant="secondary" className="bg-gold-100 text-gold-800">
                    <Trophy className="w-3 h-3 mr-1" />
                    Featured Creator
                  </Badge>
                )}
              </div>
              
              <p className="text-gray-600 text-lg">@{profile.username}</p>
              
              {profile.bio && (
                <p className="text-gray-700 max-w-2xl">{profile.bio}</p>
              )}

              {/* Profile Stats */}
              <div className="flex items-center gap-6 mt-4">
                <div className="flex items-center gap-1">
                  <Users className="w-4 h-4 text-gray-500" />
                  <span className="font-semibold">{followersCount}</span>
                  <span className="text-gray-600">followers</span>
                </div>
                <div className="flex items-center gap-1">
                  <Users className="w-4 h-4 text-gray-500" />
                  <span className="font-semibold">{followingCount}</span>
                  <span className="text-gray-600">following</span>
                </div>
                <div className="flex items-center gap-1">
                  <Palette className="w-4 h-4 text-gray-500" />
                  <span className="font-semibold">{profile.total_designs}</span>
                  <span className="text-gray-600">designs</span>
                </div>
                <div className="flex items-center gap-1">
                  <ShoppingCart className="w-4 h-4 text-gray-500" />
                  <span className="font-semibold">{profile.total_sales}</span>
                  <span className="text-gray-600">sales</span>
                </div>
              </div>

              {/* Profile Details */}
              <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-gray-600">
                {profile.location && (
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    <span>{profile.location}</span>
                  </div>
                )}
                
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>Creator since {formatDate(profile.creator_since)}</span>
                </div>
                
                <div className="flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  <span>{profile.profile_views.toLocaleString()} profile views</span>
                </div>
              </div>

              {/* Social Links */}
              {profile.social_links && Object.keys(profile.social_links).length > 0 && (
                <div className="flex items-center gap-3 mt-4">
                  {Object.entries(profile.social_links).map(([platform, url]) => (
                    <a
                      key={platform}
                      href={url as string}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-600 hover:text-blue-600 transition-colors"
                    >
                      {getSocialIcon(platform)}
                    </a>
                  ))}
                  
                  {profile.website_url && (
                    <a
                      href={profile.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-600 hover:text-blue-600 transition-colors"
                    >
                      <Globe className="w-4 h-4" />
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3">
              {isOwnProfile ? (
                <>
                  <Button
                    onClick={() => navigate('/creator')}
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    <BarChart3 className="w-4 h-4" />
                    Dashboard
                  </Button>
                  <Button
                    onClick={() => navigate('/profile/edit')}
                    className="flex items-center gap-2"
                  >
                    <Edit className="w-4 h-4" />
                    Edit Profile
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    onClick={handleFollowToggle}
                    variant={isFollowing ? "outline" : "default"}
                    className="flex items-center gap-2"
                  >
                    {isFollowing ? (
                      <>
                        <UserMinus className="w-4 h-4" />
                        Unfollow
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        Follow
                      </>
                    )}
                  </Button>
                  
                  <Button
                    onClick={handleSendMessage}
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Message
                  </Button>
                </>
              )}
              
              <Button
                onClick={handleShare}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <Share2 className="w-4 h-4" />
                Share
              </Button>
            </div>
          </div>
        </div>

        {/* Specialties */}
        {profile.specialties && profile.specialties.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold mb-3">Specialties</h3>
            <div className="flex flex-wrap gap-2">
              {profile.specialties.map((specialty, index) => (
                <Badge key={index} variant="secondary">
                  {specialty}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Profile Completion (Own Profile Only) */}
        {isOwnProfile && profile.profile_completion_score < 100 && (
          <Card className="mb-8">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold">Complete Your Profile</h3>
                  <p className="text-gray-600">
                    {profile.profile_completion_score}% complete
                  </p>
                </div>
                <Button
                  onClick={() => navigate('/profile/edit')}
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <Edit className="w-4 h-4" />
                  Edit Profile
                </Button>
              </div>
              <Progress value={profile.profile_completion_score} className="w-full" />
            </CardContent>
          </Card>
        )}

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="designs">Designs</TabsTrigger>
            <TabsTrigger value="collections">Collections</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
            <TabsTrigger value="about">About</TabsTrigger>
          </TabsList>

          {/* Designs Tab */}
          <TabsContent value="designs" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Designs</CardTitle>
              </CardHeader>
              <CardContent>
                {profile.recent_designs && profile.recent_designs.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {profile.recent_designs.map((design: RecentDesign, index: number) => (
                      <div key={index} className="group cursor-pointer">
                        <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden mb-3">
                          <img
                            src={design.asset_url}
                            alt={design.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                        </div>
                        <h4 className="font-medium truncate">{design.title}</h4>
                        <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                          <span className="flex items-center gap-1">
                            <Eye className="w-3 h-3" />
                            {design.view_count}
                          </span>
                          <span className="flex items-center gap-1">
                            <Heart className="w-3 h-3" />
                            {design.like_count}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Palette className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <p className="text-gray-600">No designs yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Collections Tab */}
          <TabsContent value="collections" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Collections</CardTitle>
              </CardHeader>
              <CardContent>
                {collections.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {collections.map((collection) => (
                      <div key={collection.id} className="group cursor-pointer">
                        <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden mb-3">
                          {collection.cover_design_url ? (
                            <img
                              src={collection.cover_design_url}
                              alt={collection.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <BookOpen className="w-12 h-12 text-gray-300" />
                            </div>
                          )}
                        </div>
                        <h4 className="font-medium truncate">{collection.name}</h4>
                        <p className="text-sm text-gray-600 mt-1">
                          {collection.design_count} designs
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <BookOpen className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <p className="text-gray-600">No public collections yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Activity Tab */}
          <TabsContent value="activity" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                {activities.length > 0 ? (
                  <div className="space-y-4">
                    {activities.map((activity) => (
                      <div key={activity.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          {getActivityIcon(activity.activity_type)}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{getActivityMessage(activity)}</p>
                          <p className="text-sm text-gray-600">
                            {new Date(activity.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Activity className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <p className="text-gray-600">No recent activity</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* About Tab */}
          <TabsContent value="about" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Profile Stats */}
              <Card>
                <CardHeader>
                  <CardTitle>Profile Stats</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Total Designs</span>
                      <span className="font-semibold">{profile.total_designs}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Total Sales</span>
                      <span className="font-semibold">{profile.total_sales}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Profile Views</span>
                      <span className="font-semibold">{profile.profile_views.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Creator Since</span>
                      <span className="font-semibold">{formatDate(profile.creator_since)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Achievements */}
              <Card>
                <CardHeader>
                  <CardTitle>Achievements</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12">
                    <Award className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <p className="text-gray-600">Achievements coming soon</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};
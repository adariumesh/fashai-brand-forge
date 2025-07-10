import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { 
  User, 
  Crown, 
  Star, 
  Heart, 
  Eye, 
  Share2, 
  ShoppingCart, 
  Calendar, 
  MapPin, 
  Link, 
  Mail,
  Twitter,
  Instagram,
  Globe,
  Award,
  TrendingUp,
  Users,
  Zap,
  Gift,
  Target,
  BarChart,
  DollarSign,
  Download,
  Edit,
  Settings,
  Plus,
  Grid,
  List,
  Filter,
  Search,
  ExternalLink,
  MessageCircle,
  BookOpen,
  Palette,
  Camera,
  Video,
  FileText,
  Bookmark,
  Clock,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

interface CreatorProfile {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  avatar: string;
  coverImage: string;
  location: string;
  joinedDate: string;
  isVerified: boolean;
  isPremium: boolean;
  stats: {
    followers: number;
    following: number;
    totalDesigns: number;
    totalSales: number;
    totalEarnings: number;
    averageRating: number;
    totalReviews: number;
    profileViews: number;
  };
  socialLinks: {
    website?: string;
    twitter?: string;
    instagram?: string;
    behance?: string;
    dribbble?: string;
  };
  badges: Array<{
    id: string;
    name: string;
    description: string;
    icon: React.ReactNode;
    color: string;
    earnedDate: string;
  }>;
  specialties: string[];
  featured: boolean;
}

interface CreatorDesign {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  mockupUrl: string;
  price: number;
  sales: number;
  likes: number;
  views: number;
  createdAt: string;
  tags: string[];
  category: string;
  featured: boolean;
  trending: boolean;
}

interface CreatorProfileProps {
  creatorId: string;
  isOwnProfile?: boolean;
  onFollow?: (creatorId: string) => void;
  onMessage?: (creatorId: string) => void;
  onShare?: (creatorData: Record<string, unknown>) => void;
}

export const CreatorProfile: React.FC<CreatorProfileProps> = ({
  creatorId,
  isOwnProfile = false,
  onFollow,
  onMessage,
  onShare
}) => {
  const { toast } = useToast();

  // State management
  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [designs, setDesigns] = useState<CreatorDesign[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'sales'>('recent');
  const [searchQuery, setSearchQuery] = useState('');

  // Sample creator profile data
  const sampleProfile: CreatorProfile = {
    id: 'creator-1',
    username: 'alexchen',
    displayName: 'Alex Chen',
    bio: 'Digital artist and AI enthusiast creating cyberpunk and futuristic designs. Passionate about merging technology with creativity to produce stunning visual experiences.',
    avatar: '/avatars/alex-chen.jpg',
    coverImage: '/covers/alex-chen-cover.jpg',
    location: 'San Francisco, CA',
    joinedDate: '2023-03-15T00:00:00Z',
    isVerified: true,
    isPremium: true,
    stats: {
      followers: 12400,
      following: 347,
      totalDesigns: 156,
      totalSales: 2847,
      totalEarnings: 28470.50,
      averageRating: 4.8,
      totalReviews: 1234,
      profileViews: 89250
    },
    socialLinks: {
      website: 'https://alexchen.art',
      twitter: 'alexchen_art',
      instagram: 'alexchen.designs',
      behance: 'alexchen',
      dribbble: 'alexchen'
    },
    badges: [
      {
        id: 'top-seller',
        name: 'Top Seller',
        description: 'Achieved $10,000+ in sales',
        icon: <Crown className="w-4 h-4" />,
        color: 'bg-yellow-500',
        earnedDate: '2024-06-15T00:00:00Z'
      },
      {
        id: 'trending-artist',
        name: 'Trending Artist',
        description: 'Had 5+ designs trending in a month',
        icon: <TrendingUp className="w-4 h-4" />,
        color: 'bg-orange-500',
        earnedDate: '2024-08-20T00:00:00Z'
      },
      {
        id: 'community-favorite',
        name: 'Community Favorite',
        description: '1000+ followers and 4.5+ rating',
        icon: <Heart className="w-4 h-4" />,
        color: 'bg-red-500',
        earnedDate: '2024-09-10T00:00:00Z'
      },
      {
        id: 'verified-creator',
        name: 'Verified Creator',
        description: 'Identity verified and trusted creator',
        icon: <CheckCircle className="w-4 h-4" />,
        color: 'bg-blue-500',
        earnedDate: '2024-04-01T00:00:00Z'
      }
    ],
    specialties: ['Cyberpunk', 'AI Art', 'Futuristic', 'Gaming', 'Neon'],
    featured: true
  };

  // Sample designs data
  const sampleDesigns: CreatorDesign[] = [
    {
      id: 'design-1',
      title: 'Neon Dragon Warrior',
      description: 'Cyberpunk-style dragon with glowing neon effects',
      imageUrl: '/designs/neon-dragon.png',
      mockupUrl: '/mockups/neon-dragon-tshirt.jpg',
      price: 24.99,
      sales: 89,
      likes: 1247,
      views: 8930,
      createdAt: '2024-12-14T10:30:00Z',
      tags: ['cyberpunk', 'dragon', 'neon', 'gaming'],
      category: 'ai-art',
      featured: true,
      trending: true
    },
    {
      id: 'design-2',
      title: 'Future City Skyline',
      description: 'Futuristic cityscape with holographic elements',
      imageUrl: '/designs/future-city.png',
      mockupUrl: '/mockups/future-city-poster.jpg',
      price: 19.99,
      sales: 67,
      likes: 892,
      views: 6740,
      createdAt: '2024-12-10T15:20:00Z',
      tags: ['futuristic', 'city', 'hologram', 'sci-fi'],
      category: 'ai-art',
      featured: false,
      trending: false
    },
    {
      id: 'design-3',
      title: 'Retro Wave Synthwave',
      description: 'Vintage 80s synthwave aesthetic with neon grid',
      imageUrl: '/designs/retro-wave.png',
      mockupUrl: '/mockups/retro-wave-tshirt.jpg',
      price: 22.99,
      sales: 134,
      likes: 1456,
      views: 12400,
      createdAt: '2024-12-05T09:15:00Z',
      tags: ['synthwave', '80s', 'retro', 'vintage'],
      category: 'vintage',
      featured: true,
      trending: false
    }
  ];

  useEffect(() => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setProfile(sampleProfile);
      setDesigns(sampleDesigns);
      setLoading(false);
    }, 1000);
  }, [creatorId]);

  const handleFollow = () => {
    setIsFollowing(!isFollowing);
    if (onFollow) {
      onFollow(creatorId);
    }
    
    const action = isFollowing ? 'Unfollowed' : 'Following';
    toast({
      title: `${action} ${profile?.displayName}`,
      description: isFollowing 
        ? `You are no longer following ${profile?.displayName}` 
        : `You are now following ${profile?.displayName}`,
      duration: 3000
    });
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `Check out ${profile?.displayName}'s designs`,
        text: `Amazing creator on FashAI Brand Forge: ${profile?.bio?.slice(0, 100)}...`,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast({
        title: "Profile Link Copied",
        description: "Creator profile link copied to clipboard",
        duration: 3000
      });
    }

    if (onShare && profile) {
      onShare({
        creatorId: profile.id,
        displayName: profile.displayName,
        bio: profile.bio,
        url: window.location.href
      });
    }
  };

  const filteredDesigns = designs.filter(design => {
    if (filterCategory !== 'all' && design.category !== filterCategory) return false;
    if (searchQuery && !design.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'popular':
        return b.likes - a.likes;
      case 'sales':
        return b.sales - a.sales;
      case 'recent':
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toLocaleString();
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-48 bg-gray-200 rounded-lg mb-6"></div>
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-6"></div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2">Creator Not Found</h3>
          <p className="text-gray-600">The creator profile you're looking for doesn't exist.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Cover Image */}
      <div className="relative h-48 md:h-64 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg overflow-hidden">
        <img
          src={profile.coverImage}
          alt="Cover"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black bg-opacity-20" />
        
        {isOwnProfile && (
          <Button
            variant="secondary"
            size="sm"
            className="absolute top-4 right-4"
            onClick={() => setShowEditModal(true)}
          >
            <Edit className="w-4 h-4 mr-2" />
            Edit Profile
          </Button>
        )}
      </div>

      {/* Profile Header */}
      <div className="relative">
        <div className="flex flex-col md:flex-row gap-6 items-start">
          {/* Avatar */}
          <div className="relative -mt-16 md:-mt-20">
            <img
              src={profile.avatar}
              alt={profile.displayName}
              className="w-32 h-32 rounded-full border-4 border-white shadow-lg object-cover"
            />
            {profile.isVerified && (
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-white" />
              </div>
            )}
          </div>

          {/* Profile Info */}
          <div className="flex-1">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <h1 className="text-2xl md:text-3xl font-bold">{profile.displayName}</h1>
                  {profile.isVerified && (
                    <Badge className="bg-blue-100 text-blue-800">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Verified
                    </Badge>
                  )}
                  {profile.isPremium && (
                    <Badge className="bg-yellow-100 text-yellow-800">
                      <Crown className="w-3 h-3 mr-1" />
                      Premium
                    </Badge>
                  )}
                </div>
                <p className="text-gray-600 text-lg mb-2">@{profile.username}</p>
                <p className="text-gray-700 max-w-2xl">{profile.bio}</p>
                
                <div className="flex items-center gap-4 mt-3 text-sm text-gray-600">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {profile.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    Joined {new Date(profile.joinedDate).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              {!isOwnProfile && (
                <div className="flex gap-2">
                  <Button onClick={handleFollow} size="lg">
                    <Users className="w-4 h-4 mr-2" />
                    {isFollowing ? 'Unfollow' : 'Follow'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => onMessage && onMessage(creatorId)}
                    size="lg"
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Message
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleShare}
                    size="lg"
                  >
                    <Share2 className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4 mt-6">
          <div className="text-center">
            <div className="text-2xl font-bold">{formatNumber(profile.stats.followers)}</div>
            <div className="text-sm text-gray-600">Followers</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">{formatNumber(profile.stats.following)}</div>
            <div className="text-sm text-gray-600">Following</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">{profile.stats.totalDesigns}</div>
            <div className="text-sm text-gray-600">Designs</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">{formatNumber(profile.stats.totalSales)}</div>
            <div className="text-sm text-gray-600">Sales</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">${formatNumber(profile.stats.totalEarnings)}</div>
            <div className="text-sm text-gray-600">Earned</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold flex items-center justify-center gap-1">
              <Star className="w-5 h-5 text-yellow-500 fill-current" />
              {profile.stats.averageRating}
            </div>
            <div className="text-sm text-gray-600">Rating</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">{formatNumber(profile.stats.totalReviews)}</div>
            <div className="text-sm text-gray-600">Reviews</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">{formatNumber(profile.stats.profileViews)}</div>
            <div className="text-sm text-gray-600">Views</div>
          </div>
        </div>
      </div>

      {/* Badges and Specialties */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="w-5 h-5" />
              Achievements
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {profile.badges.map((badge) => (
                <div
                  key={badge.id}
                  className="flex items-center gap-3 p-3 border rounded-lg hover:shadow-md transition-shadow"
                  title={badge.description}
                >
                  <div className={`w-8 h-8 rounded-full ${badge.color} flex items-center justify-center text-white`}>
                    {badge.icon}
                  </div>
                  <div>
                    <div className="font-medium text-sm">{badge.name}</div>
                    <div className="text-xs text-gray-600">
                      {new Date(badge.earnedDate).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="w-5 h-5" />
              Specialties & Links
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="text-sm font-medium mb-2">Specialties</div>
                <div className="flex flex-wrap gap-2">
                  {profile.specialties.map((specialty) => (
                    <Badge key={specialty} variant="secondary">
                      {specialty}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-sm font-medium mb-2">Social Links</div>
                <div className="flex flex-wrap gap-2">
                  {profile.socialLinks.website && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={profile.socialLinks.website} target="_blank" rel="noopener noreferrer">
                        <Globe className="w-4 h-4 mr-1" />
                        Website
                      </a>
                    </Button>
                  )}
                  {profile.socialLinks.twitter && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={`https://twitter.com/${profile.socialLinks.twitter}`} target="_blank" rel="noopener noreferrer">
                        <Twitter className="w-4 h-4 mr-1" />
                        Twitter
                      </a>
                    </Button>
                  )}
                  {profile.socialLinks.instagram && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={`https://instagram.com/${profile.socialLinks.instagram}`} target="_blank" rel="noopener noreferrer">
                        <Instagram className="w-4 h-4 mr-1" />
                        Instagram
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Portfolio */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Portfolio ({filteredDesigns.length} designs)
            </CardTitle>
            
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              >
                {viewMode === 'grid' ? <List className="w-4 h-4" /> : <Grid className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <Input
              placeholder="Search designs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="md:w-64"
            />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            >
              <option value="all">All Categories</option>
              <option value="ai-art">AI Art</option>
              <option value="vintage">Vintage</option>
              <option value="minimalist">Minimalist</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'popular' | 'sales')}
              className="px-3 py-2 border rounded-lg"
            >
              <option value="recent">Most Recent</option>
              <option value="popular">Most Popular</option>
              <option value="sales">Best Selling</option>
            </select>
          </div>

          {/* Designs Grid */}
          <div className={`grid gap-6 ${
            viewMode === 'grid' 
              ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' 
              : 'grid-cols-1'
          }`}>
            {filteredDesigns.map((design) => (
              <Card key={design.id} className="group cursor-pointer hover:shadow-lg transition-all">
                <div className="relative">
                  <div className="aspect-square bg-gray-100 overflow-hidden">
                    <img
                      src={design.mockupUrl}
                      alt={design.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  
                  {/* Overlay Badges */}
                  <div className="absolute top-3 left-3 flex gap-2">
                    {design.featured && (
                      <Badge className="bg-purple-500 text-white">
                        <Crown className="w-3 h-3 mr-1" />
                        Featured
                      </Badge>
                    )}
                    {design.trending && (
                      <Badge className="bg-orange-500 text-white">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        Trending
                      </Badge>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="secondary">
                        <ShoppingCart className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="secondary">
                        <Share2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                <CardContent className="p-4">
                  <h3 className="font-semibold text-lg line-clamp-1 group-hover:text-blue-600 transition-colors">
                    {design.title}
                  </h3>
                  <p className="text-gray-600 text-sm line-clamp-2 mt-1">{design.description}</p>
                  
                  <div className="flex items-center justify-between mt-3">
                    <div className="font-bold text-lg">${design.price}</div>
                    <div className="flex items-center gap-3 text-sm text-gray-600">
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {formatNumber(design.views)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Heart className="w-3 h-3" />
                        {formatNumber(design.likes)}
                      </span>
                      <span className="flex items-center gap-1">
                        <ShoppingCart className="w-3 h-3" />
                        {design.sales}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1 mt-3">
                    {design.tags.slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredDesigns.length === 0 && (
            <div className="text-center py-12">
              <Search className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No designs found</h3>
              <p className="text-gray-600">Try adjusting your search or filters</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
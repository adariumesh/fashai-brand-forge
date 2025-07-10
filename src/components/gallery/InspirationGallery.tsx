import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { 
  Search,
  Filter,
  Grid,
  List,
  Heart,
  Share,
  Download,
  Eye,
  Star,
  TrendingUp,
  Calendar,
  User,
  Tag,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Copy,
  Palette,
  Layers,
  Image,
  Type,
  Sparkles,
  Crown,
  Fire,
  Clock,
  Users,
  ThumbsUp,
  MessageCircle,
  MoreHorizontal,
  Play,
  Zap,
  Target,
  Award,
  Coffee,
  Briefcase,
  Camera,
  Music,
  Gift,
  Lightbulb
} from 'lucide-react';

interface InspirationGalleryProps {
  onDesignSelect?: (design: InspirationDesign) => void;
  onTemplateUse?: (templateId: string) => void;
  onColorPaletteExtract?: (colors: string[]) => void;
  initialCategory?: string;
  showHeader?: boolean;
}

interface InspirationDesign {
  id: string;
  title: string;
  description: string;
  designer: {
    id: string;
    name: string;
    avatar: string;
    verified: boolean;
    followers: number;
  };
  category: string;
  subcategory?: string;
  tags: string[];
  thumbnail: string;
  images: string[];
  colors: string[];
  styles: string[];
  tools: string[];
  dimensions: { width: number; height: number };
  createdAt: string;
  stats: {
    views: number;
    likes: number;
    saves: number;
    shares: number;
    comments: number;
  };
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  isPremium: boolean;
  isTrending: boolean;
  isNew: boolean;
  hasTemplate: boolean;
  templateId?: string;
  license: 'free' | 'premium' | 'exclusive';
}

interface TrendingCategory {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  count: number;
  growth: number;
  color: string;
}

export const InspirationGallery: React.FC<InspirationGalleryProps> = ({
  onDesignSelect,
  onTemplateUse,
  onColorPaletteExtract,
  initialCategory = 'trending',
  showHeader = true
}) => {
  const { user } = useAuth();
  const { toast } = useToast();

  // State management
  const [loading, setLoading] = useState(true);
  const [designs, setDesigns] = useState<InspirationDesign[]>([]);
  const [filteredDesigns, setFilteredDesigns] = useState<InspirationDesign[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'trending' | 'recent' | 'popular' | 'saves'>('trending');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedDesign, setSelectedDesign] = useState<InspirationDesign | null>(null);
  const [showDesignModal, setShowDesignModal] = useState(false);
  const [savedDesigns, setSavedDesigns] = useState<Set<string>>(new Set());
  const [likedDesigns, setLikedDesigns] = useState<Set<string>>(new Set());

  // Sample data - in real app, this would come from API
  const trendingCategories: TrendingCategory[] = [
    {
      id: 'business',
      name: 'Business',
      description: 'Professional designs for corporate use',
      icon: <Briefcase className="w-5 h-5" />,
      count: 1240,
      growth: 15.2,
      color: 'bg-blue-500'
    },
    {
      id: 'social',
      name: 'Social Media',
      description: 'Eye-catching social content',
      icon: <Camera className="w-5 h-5" />,
      count: 2380,
      growth: 22.8,
      color: 'bg-pink-500'
    },
    {
      id: 'marketing',
      name: 'Marketing',
      description: 'Promotional and advertising materials',
      icon: <Target className="w-5 h-5" />,
      count: 890,
      growth: 12.5,
      color: 'bg-green-500'
    },
    {
      id: 'events',
      name: 'Events',
      description: 'Event posters and invitations',
      icon: <Calendar className="w-5 h-5" />,
      count: 650,
      growth: 18.7,
      color: 'bg-purple-500'
    },
    {
      id: 'personal',
      name: 'Personal',
      description: 'Personal projects and creativity',
      icon: <Heart className="w-5 h-5" />,
      count: 1560,
      growth: 9.3,
      color: 'bg-red-500'
    },
    {
      id: 'ai-generated',
      name: 'AI Generated',
      description: 'AI-powered creative designs',
      icon: <Sparkles className="w-5 h-5" />,
      count: 780,
      growth: 45.2,
      color: 'bg-yellow-500'
    }
  ];

  const sampleDesigns: InspirationDesign[] = [
    {
      id: 'design-1',
      title: 'Modern Minimalist Business Card',
      description: 'Clean and professional business card design with subtle gradients',
      designer: {
        id: 'designer-1',
        name: 'Sarah Chen',
        avatar: '/avatars/sarah.jpg',
        verified: true,
        followers: 12400
      },
      category: 'business',
      subcategory: 'business-cards',
      tags: ['minimalist', 'professional', 'gradient', 'typography'],
      thumbnail: '/inspiration/business-card-1.jpg',
      images: ['/inspiration/business-card-1.jpg', '/inspiration/business-card-1-back.jpg'],
      colors: ['#ffffff', '#f8f9fa', '#6c757d', '#0066cc'],
      styles: ['minimalist', 'modern', 'professional'],
      tools: ['typography', 'shapes', 'gradients'],
      dimensions: { width: 400, height: 250 },
      createdAt: '2024-12-10',
      stats: {
        views: 15680,
        likes: 892,
        saves: 234,
        shares: 45,
        comments: 23
      },
      difficulty: 'beginner',
      isPremium: false,
      isTrending: true,
      isNew: false,
      hasTemplate: true,
      templateId: 'template-business-1',
      license: 'free'
    },
    {
      id: 'design-2',
      title: 'Vibrant Social Media Campaign',
      description: 'Bold and colorful Instagram post series with dynamic layouts',
      designer: {
        id: 'designer-2',
        name: 'Alex Rodriguez',
        avatar: '/avatars/alex.jpg',
        verified: false,
        followers: 3200
      },
      category: 'social',
      subcategory: 'instagram',
      tags: ['colorful', 'dynamic', 'campaign', 'series'],
      thumbnail: '/inspiration/social-campaign-1.jpg',
      images: ['/inspiration/social-campaign-1.jpg', '/inspiration/social-campaign-2.jpg'],
      colors: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#f9ca24'],
      styles: ['bold', 'vibrant', 'dynamic'],
      tools: ['ai-generation', 'typography', 'effects'],
      dimensions: { width: 400, height: 400 },
      createdAt: '2024-12-12',
      stats: {
        views: 8920,
        likes: 456,
        saves: 123,
        shares: 67,
        comments: 12
      },
      difficulty: 'intermediate',
      isPremium: true,
      isTrending: true,
      isNew: true,
      hasTemplate: true,
      templateId: 'template-social-1',
      license: 'premium'
    },
    {
      id: 'design-3',
      title: 'Event Poster - Music Festival',
      description: 'Energetic music festival poster with custom illustrations',
      designer: {
        id: 'designer-3',
        name: 'Maya Patel',
        avatar: '/avatars/maya.jpg',
        verified: true,
        followers: 8900
      },
      category: 'events',
      subcategory: 'concerts',
      tags: ['music', 'festival', 'illustration', 'energetic'],
      thumbnail: '/inspiration/festival-poster-1.jpg',
      images: ['/inspiration/festival-poster-1.jpg'],
      colors: ['#1a1a1a', '#ff0066', '#00ffff', '#ffff00'],
      styles: ['energetic', 'artistic', 'custom'],
      tools: ['vector-drawing', 'typography', 'effects'],
      dimensions: { width: 400, height: 600 },
      createdAt: '2024-12-08',
      stats: {
        views: 12340,
        likes: 678,
        saves: 189,
        shares: 34,
        comments: 28
      },
      difficulty: 'advanced',
      isPremium: false,
      isTrending: false,
      isNew: false,
      hasTemplate: false,
      license: 'free'
    },
    {
      id: 'design-4',
      title: 'AI-Generated Brand Identity',
      description: 'Complete brand identity created with AI assistance',
      designer: {
        id: 'designer-4',
        name: 'David Kim',
        avatar: '/avatars/david.jpg',
        verified: true,
        followers: 15600
      },
      category: 'ai-generated',
      subcategory: 'branding',
      tags: ['ai', 'branding', 'identity', 'logo'],
      thumbnail: '/inspiration/ai-brand-1.jpg',
      images: ['/inspiration/ai-brand-1.jpg', '/inspiration/ai-brand-2.jpg'],
      colors: ['#667eea', '#764ba2', '#ffffff', '#f8f9fa'],
      styles: ['modern', 'sophisticated', 'tech'],
      tools: ['ai-generation', 'vector-drawing', 'typography'],
      dimensions: { width: 800, height: 600 },
      createdAt: '2024-12-14',
      stats: {
        views: 6780,
        likes: 312,
        saves: 98,
        shares: 22,
        comments: 8
      },
      difficulty: 'advanced',
      isPremium: true,
      isTrending: true,
      isNew: true,
      hasTemplate: true,
      templateId: 'template-ai-1',
      license: 'premium'
    }
  ];

  // Filter and search logic
  useEffect(() => {
    let filtered = [...designs];

    // Filter by category
    if (selectedCategory !== 'all' && selectedCategory !== 'trending') {
      filtered = filtered.filter(design => design.category === selectedCategory);
    } else if (selectedCategory === 'trending') {
      filtered = filtered.filter(design => design.isTrending);
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(design => 
        design.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        design.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        design.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Filter by selected tags
    if (selectedTags.length > 0) {
      filtered = filtered.filter(design =>
        selectedTags.every(tag => design.tags.includes(tag))
      );
    }

    // Sort results
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'recent':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'popular':
          return b.stats.views - a.stats.views;
        case 'saves':
          return b.stats.saves - a.stats.saves;
        case 'trending':
        default:
          return (b.stats.likes + b.stats.saves) - (a.stats.likes + a.stats.saves);
      }
    });

    setFilteredDesigns(filtered);
  }, [designs, selectedCategory, searchQuery, selectedTags, sortBy]);

  // Load sample data
  useEffect(() => {
    setLoading(true);
    setTimeout(() => {
      setDesigns(sampleDesigns);
      setLoading(false);
    }, 1000);
  }, []);

  const handleDesignClick = (design: InspirationDesign) => {
    setSelectedDesign(design);
    setShowDesignModal(true);
    if (onDesignSelect) {
      onDesignSelect(design);
    }
  };

  const handleLike = (designId: string) => {
    const newLiked = new Set(likedDesigns);
    if (newLiked.has(designId)) {
      newLiked.delete(designId);
    } else {
      newLiked.add(designId);
    }
    setLikedDesigns(newLiked);
    
    toast({
      title: newLiked.has(designId) ? "Liked!" : "Unliked",
      description: newLiked.has(designId) ? "Added to your likes" : "Removed from likes",
      duration: 2000
    });
  };

  const handleSave = (designId: string) => {
    const newSaved = new Set(savedDesigns);
    if (newSaved.has(designId)) {
      newSaved.delete(designId);
    } else {
      newSaved.add(designId);
    }
    setSavedDesigns(newSaved);
    
    toast({
      title: newSaved.has(designId) ? "Saved!" : "Unsaved",
      description: newSaved.has(designId) ? "Added to your collection" : "Removed from collection",
      duration: 2000
    });
  };

  const handleUseTemplate = (design: InspirationDesign) => {
    if (design.hasTemplate && design.templateId && onTemplateUse) {
      onTemplateUse(design.templateId);
      toast({
        title: "Template Loading",
        description: `Opening ${design.title} template`,
        duration: 2000
      });
    }
  };

  const handleExtractColors = (design: InspirationDesign) => {
    if (onColorPaletteExtract) {
      onColorPaletteExtract(design.colors);
      toast({
        title: "Colors Extracted",
        description: `Added ${design.colors.length} colors to your palette`,
        duration: 2000
      });
    }
  };

  const allTags = Array.from(new Set(designs.flatMap(d => d.tags))).sort();

  if (loading) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            Inspiration Gallery
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="aspect-[4/3] w-full rounded-lg" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {showHeader && (
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Sparkles className="w-6 h-6" />
              Inspiration Gallery
            </h1>
            <p className="text-gray-600">Discover trending designs and creative ideas</p>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('grid')}
            >
              <Grid className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('list')}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Trending Categories */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {trendingCategories.map((category) => (
          <Card
            key={category.id}
            className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
              selectedCategory === category.id ? 'ring-2 ring-blue-500' : ''
            }`}
            onClick={() => setSelectedCategory(category.id)}
          >
            <CardContent className="p-4 text-center">
              <div className={`w-12 h-12 ${category.color} rounded-lg flex items-center justify-center text-white mx-auto mb-2`}>
                {category.icon}
              </div>
              <h3 className="font-medium text-sm mb-1">{category.name}</h3>
              <p className="text-xs text-gray-600 mb-2">{category.count} designs</p>
              <Badge variant="outline" className="text-xs">
                <TrendingUp className="w-3 h-3 mr-1" />
                +{category.growth}%
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search designs, styles, or creators..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="trending">Trending</SelectItem>
                <SelectItem value="recent">Most Recent</SelectItem>
                <SelectItem value="popular">Most Popular</SelectItem>
                <SelectItem value="saves">Most Saved</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Tag Filters */}
          <div className="flex flex-wrap gap-2">
            {allTags.slice(0, 10).map((tag) => (
              <Button
                key={tag}
                variant={selectedTags.includes(tag) ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  if (selectedTags.includes(tag)) {
                    setSelectedTags(selectedTags.filter(t => t !== tag));
                  } else {
                    setSelectedTags([...selectedTags, tag]);
                  }
                }}
                className="h-7 text-xs"
              >
                <Tag className="w-3 h-3 mr-1" />
                {tag}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          {filteredDesigns.length} design{filteredDesigns.length !== 1 ? 's' : ''} found
        </p>
        
        {selectedTags.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedTags([])}
          >
            Clear filters
          </Button>
        )}
      </div>

      {/* Design Grid/List */}
      <div className={`grid gap-6 ${
        viewMode === 'grid' 
          ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' 
          : 'grid-cols-1'
      }`}>
        {filteredDesigns.map((design) => (
          <Card key={design.id} className="group cursor-pointer hover:shadow-lg transition-all duration-300">
            <div className="relative">
              <div 
                className="aspect-[4/3] bg-gray-100 rounded-t-lg overflow-hidden"
                onClick={() => handleDesignClick(design)}
              >
                <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
                  <Image className="w-12 h-12 text-gray-400" />
                </div>
                
                {/* Overlay with quick actions */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary">
                      <Eye className="w-4 h-4" />
                    </Button>
                    {design.hasTemplate && (
                      <Button 
                        size="sm" 
                        variant="secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUseTemplate(design);
                        }}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Badges */}
              <div className="absolute top-2 left-2 flex gap-1">
                {design.isNew && (
                  <Badge className="text-xs bg-green-500">New</Badge>
                )}
                {design.isTrending && (
                  <Badge className="text-xs bg-red-500">
                    <Fire className="w-3 h-3 mr-1" />
                    Trending
                  </Badge>
                )}
                {design.isPremium && (
                  <Badge className="text-xs bg-yellow-500">
                    <Crown className="w-3 h-3 mr-1" />
                    Pro
                  </Badge>
                )}
              </div>
              
              {/* Action buttons */}
              <div className="absolute top-2 right-2 flex gap-1">
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-8 h-8 p-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLike(design.id);
                  }}
                >
                  <Heart className={`w-4 h-4 ${likedDesigns.has(design.id) ? 'fill-red-500 text-red-500' : ''}`} />
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-8 h-8 p-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSave(design.id);
                  }}
                >
                  {savedDesigns.has(design.id) ? (
                    <BookmarkCheck className="w-4 h-4 text-blue-500" />
                  ) : (
                    <Bookmark className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
            
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-sm truncate">{design.title}</h3>
                  <p className="text-xs text-gray-600 line-clamp-2">{design.description}</p>
                </div>
              </div>
              
              {/* Designer info */}
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center">
                  <User className="w-3 h-3 text-gray-600" />
                </div>
                <span className="text-xs text-gray-600">{design.designer.name}</span>
                {design.designer.verified && (
                  <Badge variant="outline" className="text-xs h-4">
                    <Award className="w-2 h-2 mr-1" />
                  </Badge>
                )}
              </div>
              
              {/* Stats */}
              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    <span>{design.stats.views.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Heart className="w-3 h-3" />
                    <span>{design.stats.likes}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Bookmark className="w-3 h-3" />
                    <span>{design.stats.saves}</span>
                  </div>
                </div>
                
                <Badge variant="outline" className="text-xs">
                  {design.difficulty}
                </Badge>
              </div>
              
              {/* Color palette preview */}
              <div className="flex items-center gap-1 mt-3">
                {design.colors.slice(0, 4).map((color, index) => (
                  <div
                    key={index}
                    className="w-4 h-4 rounded-full border border-gray-200"
                    style={{ backgroundColor: color }}
                  />
                ))}
                {design.colors.length > 4 && (
                  <span className="text-xs text-gray-500 ml-1">+{design.colors.length - 4}</span>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Design Detail Modal */}
      <Dialog open={showDesignModal} onOpenChange={setShowDesignModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedDesign && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between">
                  <span>{selectedDesign.title}</span>
                  <div className="flex items-center gap-2">
                    {selectedDesign.hasTemplate && (
                      <Button
                        size="sm"
                        onClick={() => handleUseTemplate(selectedDesign)}
                      >
                        <Copy className="w-4 h-4 mr-2" />
                        Use Template
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleExtractColors(selectedDesign)}
                    >
                      <Palette className="w-4 h-4 mr-2" />
                      Extract Colors
                    </Button>
                  </div>
                </DialogTitle>
                <DialogDescription>
                  By {selectedDesign.designer.name} • {selectedDesign.stats.views.toLocaleString()} views
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-6">
                {/* Main image */}
                <div className="aspect-[4/3] bg-gray-100 rounded-lg flex items-center justify-center">
                  <Image className="w-16 h-16 text-gray-400" />
                </div>
                
                {/* Design info */}
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-medium mb-2">Description</h3>
                    <p className="text-sm text-gray-600">{selectedDesign.description}</p>
                    
                    <h3 className="font-medium mt-4 mb-2">Tags</h3>
                    <div className="flex flex-wrap gap-1">
                      {selectedDesign.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="font-medium mb-2">Color Palette</h3>
                    <div className="grid grid-cols-4 gap-2 mb-4">
                      {selectedDesign.colors.map((color, index) => (
                        <div key={index} className="space-y-1">
                          <div
                            className="w-full h-12 rounded border border-gray-200"
                            style={{ backgroundColor: color }}
                          />
                          <p className="text-xs text-center font-mono">{color}</p>
                        </div>
                      ))}
                    </div>
                    
                    <h3 className="font-medium mb-2">Tools Used</h3>
                    <div className="flex flex-wrap gap-1">
                      {selectedDesign.tools.map((tool) => (
                        <Badge key={tool} variant="secondary" className="text-xs">
                          {tool}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
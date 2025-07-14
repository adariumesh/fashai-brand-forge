import React, { useState, useEffect } from 'react';
import { FAMOUS_DESIGNS, type FamousDesign } from '@/data/famousDesigns';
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
  Crown,
  Clock,
  Palette,
  Brush,
  Image,
  Copy,
  Lightbulb,
  BookOpen,
  Award,
  Sparkles,
  Play,
  Info,
  ExternalLink,
  ArrowRight,
  History,
  Layers,
  Zap,
  Target,
  Coffee,
  Bookmark,
  BookmarkCheck
} from 'lucide-react';

interface FamousDesign {
  id: string;
  title: string;
  artist: string;
  period: string;
  movement: string;
  year: string;
  description: string;
  imageUrl: string;
  category: string;
  style: string;
  techniques: string[];
  colors: string[];
  inspiration: string;
  aiPrompt: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  popularity: number;
  isIconic: boolean;
  isNew: boolean;
  tags: string[];
  context: {
    biography: string;
    historicalContext: string;
    impact: string;
    technique: string;
  };
  recreationGuide: {
    steps: string[];
    tips: string[];
    tools: string[];
  };
}

interface FamousDesignsGalleryProps {
  onDesignSelect?: (design: FamousDesign) => void;
  onStyleTransfer?: (design: FamousDesign) => void;
  onRecreateWithAI?: (prompt: string) => void;
  initialCategory?: string;
  showHeader?: boolean;
}

interface ArtMovement {
  id: string;
  name: string;
  period: string;
  description: string;
  characteristics: string[];
  keyArtists: string[];
  designCount: number;
  color: string;
}

export const FamousDesignsGallery: React.FC<FamousDesignsGalleryProps> = ({
  onDesignSelect,
  onStyleTransfer,
  onRecreateWithAI,
  initialCategory = 'all',
  showHeader = true
}) => {
  const { user } = useAuth();
  const { toast } = useToast();

  // State management
  const [loading, setLoading] = useState(true);
  const [designs, setDesigns] = useState<FamousDesign[]>([]);
  const [filteredDesigns, setFilteredDesigns] = useState<FamousDesign[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedMovement, setSelectedMovement] = useState<string>('all');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'popularity' | 'chronological' | 'difficulty' | 'recent'>('popularity');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedDesign, setSelectedDesign] = useState<FamousDesign | null>(null);
  const [showDesignModal, setShowDesignModal] = useState(false);
  const [showEducationalContent, setShowEducationalContent] = useState(false);
  const [savedDesigns, setSavedDesigns] = useState<Set<string>>(new Set());
  const [likedDesigns, setLikedDesigns] = useState<Set<string>>(new Set());

  // Art movements data
  const artMovements: ArtMovement[] = [
    {
      id: 'impressionism',
      name: 'Impressionism',
      period: '1860s-1890s',
      description: 'Emphasis on light, color, and everyday subjects',
      characteristics: ['Light and shadow', 'Visible brushstrokes', 'Natural lighting'],
      keyArtists: ['Monet', 'Renoir', 'Degas'],
      designCount: 8,
      color: 'bg-blue-500'
    },
    {
      id: 'cubism',
      name: 'Cubism',
      period: '1907-1920s',
      description: 'Abstract geometric forms and multiple perspectives',
      characteristics: ['Geometric shapes', 'Multiple viewpoints', 'Fragmented objects'],
      keyArtists: ['Picasso', 'Braque', 'Gris'],
      designCount: 6,
      color: 'bg-purple-500'
    },
    {
      id: 'pop-art',
      name: 'Pop Art',
      period: '1950s-1960s',
      description: 'Popular culture and mass media imagery',
      characteristics: ['Bold colors', 'Commercial imagery', 'Screen printing'],
      keyArtists: ['Warhol', 'Lichtenstein', 'Hockney'],
      designCount: 7,
      color: 'bg-pink-500'
    },
    {
      id: 'art-deco',
      name: 'Art Deco',
      period: '1920s-1940s',
      description: 'Geometric patterns and luxurious materials',
      characteristics: ['Geometric patterns', 'Metallic colors', 'Luxury aesthetics'],
      keyArtists: ['Cassandre', 'Erte', 'Tamara de Lempicka'],
      designCount: 5,
      color: 'bg-amber-500'
    },
    {
      id: 'bauhaus',
      name: 'Bauhaus',
      period: '1919-1933',
      description: 'Form follows function, minimal aesthetics',
      characteristics: ['Clean lines', 'Primary colors', 'Functional design'],
      keyArtists: ['Gropius', 'Klee', 'Kandinsky'],
      designCount: 4,
      color: 'bg-gray-500'
    },
    {
      id: 'surrealism',
      name: 'Surrealism',
      period: '1920s-1940s',
      description: 'Dreams, unconscious mind, and fantasy',
      characteristics: ['Dreamlike imagery', 'Impossible combinations', 'Symbolic content'],
      keyArtists: ['Dali', 'Magritte', 'Ernst'],
      designCount: 6,
      color: 'bg-indigo-500'
    }
  ];

  // Categories for filtering
  const categories = [
    { id: 'all', name: 'All Designs', count: designs.length },
    { id: 'classic-art', name: 'Classic Art', count: designs.filter(d => d.category === 'classic-art').length },
    { id: 'modern-art', name: 'Modern Art', count: designs.filter(d => d.category === 'modern-art').length },
    { id: 'design-movements', name: 'Design Movements', count: designs.filter(d => d.category === 'design-movements').length },
    { id: 'typography', name: 'Typography', count: designs.filter(d => d.category === 'typography').length },
    { id: 'posters', name: 'Vintage Posters', count: designs.filter(d => d.category === 'posters').length },
    { id: 'patterns', name: 'Patterns & Textures', count: designs.filter(d => d.category === 'patterns').length }
  ];

  // Time periods for filtering
  const timePeriods = [
    { id: 'all', name: 'All Periods' },
    { id: 'renaissance', name: 'Renaissance (1400-1600)' },
    { id: 'baroque', name: 'Baroque (1600-1750)' },
    { id: 'impressionism', name: 'Impressionism (1860-1890)' },
    { id: 'modern', name: 'Modern (1900-1950)' },
    { id: 'contemporary', name: 'Contemporary (1950+)' }
  ];

  // Filter and search logic
  useEffect(() => {
    let filtered = [...designs];

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(design => design.category === selectedCategory);
    }

    // Filter by movement
    if (selectedMovement !== 'all') {
      filtered = filtered.filter(design => design.movement === selectedMovement);
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(design => 
        design.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        design.artist.toLowerCase().includes(searchQuery.toLowerCase()) ||
        design.movement.toLowerCase().includes(searchQuery.toLowerCase()) ||
        design.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Sort results
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'chronological':
          return parseInt(a.year) - parseInt(b.year);
        case 'difficulty':
          const difficultyOrder = { beginner: 1, intermediate: 2, advanced: 3 };
          return difficultyOrder[a.difficulty] - difficultyOrder[b.difficulty];
        case 'recent':
          return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
        case 'popularity':
        default:
          return b.popularity - a.popularity;
      }
    });

    setFilteredDesigns(filtered);
  }, [designs, selectedCategory, selectedMovement, searchQuery, sortBy]);

  // Load famous designs data
  useEffect(() => {
    setLoading(true);
    // Simulate loading time for smooth UX
    setTimeout(() => {
      setDesigns(FAMOUS_DESIGNS);
      setLoading(false);
    }, 800);
  }, []);

  const handleDesignClick = (design: FamousDesign) => {
    setSelectedDesign(design);
    setShowDesignModal(true);
    if (onDesignSelect) {
      onDesignSelect(design);
    }
  };

  const handleRecreateWithAI = (design: FamousDesign) => {
    if (onRecreateWithAI) {
      onRecreateWithAI(design.aiPrompt);
      toast({
        title: "🎨 Creating Your Design",
        description: `Generating ${design.title} inspired design for purchase`,
        duration: 3000
      });
    }
  };

  const handleStyleTransfer = (design: FamousDesign) => {
    if (onStyleTransfer) {
      onStyleTransfer(design);
      toast({
        title: "Style Transfer Activated",
        description: `Applying ${design.movement} style to your design`,
        duration: 3000
      });
    }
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

  if (loading) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Crown className="w-5 h-5" />
            Famous Designs Gallery
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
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
              <Crown className="w-6 h-6 text-amber-500" />
              Famous Designs Gallery
            </h1>
            <p className="text-gray-600">Explore masterpieces and iconic designs throughout history</p>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowEducationalContent(!showEducationalContent)}
            >
              <BookOpen className="w-4 h-4 mr-2" />
              Learn
            </Button>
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

      {/* Art Movements Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {artMovements.map((movement) => (
          <Card
            key={movement.id}
            className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
              selectedMovement === movement.id ? 'ring-2 ring-amber-500' : ''
            }`}
            onClick={() => setSelectedMovement(selectedMovement === movement.id ? 'all' : movement.id)}
          >
            <CardContent className="p-4 text-center">
              <div className={`w-12 h-12 ${movement.color} rounded-lg flex items-center justify-center text-white mx-auto mb-2`}>
                <Palette className="w-5 h-5" />
              </div>
              <h3 className="font-medium text-sm mb-1">{movement.name}</h3>
              <p className="text-xs text-gray-600 mb-2">{movement.period}</p>
              <Badge variant="outline" className="text-xs">
                {movement.designCount} designs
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
                placeholder="Search by artist, title, movement, or style..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name} ({category.count})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="popularity">Most Popular</SelectItem>
                <SelectItem value="chronological">Chronological</SelectItem>
                <SelectItem value="difficulty">Difficulty</SelectItem>
                <SelectItem value="recent">Recently Added</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Educational Content Panel */}
      {showEducationalContent && (
        <Card className="bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-800">
              <BookOpen className="w-5 h-5" />
              Art History & Design Context
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {artMovements.slice(0, 3).map((movement) => (
                <div key={movement.id} className="space-y-2">
                  <h4 className="font-semibold text-amber-800">{movement.name}</h4>
                  <p className="text-sm text-amber-700">{movement.description}</p>
                  <div className="flex flex-wrap gap-1">
                    {movement.characteristics.slice(0, 3).map((char, idx) => (
                      <Badge key={idx} variant="outline" className="text-xs border-amber-300 text-amber-700">
                        {char}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          {filteredDesigns.length} masterpiece{filteredDesigns.length !== 1 ? 's' : ''} found
        </p>
        
        {(selectedCategory !== 'all' || selectedMovement !== 'all' || searchQuery) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSelectedCategory('all');
              setSelectedMovement('all');
              setSearchQuery('');
            }}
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
                    <Button 
                      size="sm" 
                      variant="secondary"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRecreateWithAI(design);
                      }}
                    >
                      <Zap className="w-4 h-4" />
                    </Button>
                    <Button 
                      size="sm" 
                      variant="secondary"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStyleTransfer(design);
                      }}
                    >
                      <Palette className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
              
              {/* Badges */}
              <div className="absolute top-2 left-2 flex gap-1">
                {design.isIconic && (
                  <Badge className="text-xs bg-amber-500">
                    <Crown className="w-3 h-3 mr-1" />
                    Iconic
                  </Badge>
                )}
                {design.isNew && (
                  <Badge className="text-xs bg-green-500">New</Badge>
                )}
                <Badge className={`text-xs ${
                  design.difficulty === 'beginner' ? 'bg-green-500' :
                  design.difficulty === 'intermediate' ? 'bg-yellow-500' : 'bg-red-500'
                }`}>
                  {design.difficulty}
                </Badge>
              </div>
              
              {/* Action buttons */}
              <div className="absolute top-2 right-2">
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
              <div className="space-y-2">
                <h3 className="font-medium text-sm truncate">{design.title}</h3>
                <p className="text-xs text-gray-600">by {design.artist} • {design.year}</p>
                <p className="text-xs text-gray-500 line-clamp-2">{design.description}</p>
                
                {/* Movement and period */}
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">
                    {design.movement}
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {design.period}
                  </Badge>
                </div>
                
                {/* Color palette preview */}
                <div className="flex items-center gap-1 mt-2">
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
                
                {/* Action buttons */}
                <div className="flex gap-2 pt-2">
                  <Button 
                    size="sm" 
                    className="flex-1 text-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRecreateWithAI(design);
                    }}
                  >
                    <Zap className="w-3 h-3 mr-1" />
                    Recreate & Buy
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="flex-1 text-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStyleTransfer(design);
                    }}
                  >
                    <Palette className="w-3 h-3 mr-1" />
                    Style
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Design Detail Modal */}
      <Dialog open={showDesignModal} onOpenChange={setShowDesignModal}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          {selectedDesign && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between">
                  <div>
                    <span className="flex items-center gap-2">
                      {selectedDesign.isIconic && <Crown className="w-5 h-5 text-amber-500" />}
                      {selectedDesign.title}
                    </span>
                    <p className="text-sm text-gray-600 font-normal">
                      by {selectedDesign.artist} • {selectedDesign.year} • {selectedDesign.movement}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleRecreateWithAI(selectedDesign)}
                    >
                      <Zap className="w-4 h-4 mr-2" />
                      Recreate & Buy Now
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleStyleTransfer(selectedDesign)}
                    >
                      <Palette className="w-4 h-4 mr-2" />
                      Apply Style
                    </Button>
                  </div>
                </DialogTitle>
              </DialogHeader>
              
              <div className="space-y-6">
                {/* Main image */}
                <div className="aspect-[4/3] bg-gray-100 rounded-lg flex items-center justify-center">
                  <Image className="w-16 h-16 text-gray-400" />
                </div>
                
                <Tabs defaultValue="overview" className="w-full">
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="context">Context</TabsTrigger>
                    <TabsTrigger value="technique">Technique</TabsTrigger>
                    <TabsTrigger value="recreate">How to Recreate</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="overview" className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h3 className="font-medium mb-2">Description</h3>
                        <p className="text-sm text-gray-600 mb-4">{selectedDesign.description}</p>
                        
                        <h3 className="font-medium mb-2">Tags & Style</h3>
                        <div className="flex flex-wrap gap-1 mb-4">
                          {selectedDesign.tags.map((tag) => (
                            <Badge key={tag} variant="outline" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                        
                        <h3 className="font-medium mb-2">Techniques Used</h3>
                        <div className="flex flex-wrap gap-1">
                          {selectedDesign.techniques.map((technique) => (
                            <Badge key={technique} variant="secondary" className="text-xs">
                              {technique}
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
                        
                        <h3 className="font-medium mb-2">AI Recreation Prompt</h3>
                        <div className="bg-gray-50 p-3 rounded text-sm font-mono">
                          {selectedDesign.aiPrompt}
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="context" className="space-y-4">
                    <div className="space-y-4">
                      <div>
                        <h3 className="font-medium mb-2 flex items-center gap-2">
                          <History className="w-4 h-4" />
                          Historical Context
                        </h3>
                        <p className="text-sm text-gray-600">{selectedDesign.context.historicalContext}</p>
                      </div>
                      
                      <div>
                        <h3 className="font-medium mb-2 flex items-center gap-2">
                          <Award className="w-4 h-4" />
                          Artist Biography
                        </h3>
                        <p className="text-sm text-gray-600">{selectedDesign.context.biography}</p>
                      </div>
                      
                      <div>
                        <h3 className="font-medium mb-2 flex items-center gap-2">
                          <Target className="w-4 h-4" />
                          Cultural Impact
                        </h3>
                        <p className="text-sm text-gray-600">{selectedDesign.context.impact}</p>
                      </div>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="technique" className="space-y-4">
                    <div>
                      <h3 className="font-medium mb-2 flex items-center gap-2">
                        <Brush className="w-4 h-4" />
                        Artistic Technique
                      </h3>
                      <p className="text-sm text-gray-600 mb-4">{selectedDesign.context.technique}</p>
                      
                      <h3 className="font-medium mb-2">Key Characteristics</h3>
                      <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                        {selectedDesign.techniques.map((technique, idx) => (
                          <li key={idx}>{technique}</li>
                        ))}
                      </ul>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="recreate" className="space-y-4">
                    <div className="space-y-4">
                      <div>
                        <h3 className="font-medium mb-2 flex items-center gap-2">
                          <Lightbulb className="w-4 h-4" />
                          Recreation Steps
                        </h3>
                        <ol className="list-decimal list-inside space-y-2 text-sm text-gray-600">
                          {selectedDesign.recreationGuide.steps.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ol>
                      </div>
                      
                      <div>
                        <h3 className="font-medium mb-2 flex items-center gap-2">
                          <Target className="w-4 h-4" />
                          Pro Tips
                        </h3>
                        <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                          {selectedDesign.recreationGuide.tips.map((tip, idx) => (
                            <li key={idx}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                      
                      <div>
                        <h3 className="font-medium mb-2 flex items-center gap-2">
                          <Layers className="w-4 h-4" />
                          Recommended Tools
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {selectedDesign.recreationGuide.tools.map((tool) => (
                            <Badge key={tool} variant="outline" className="text-xs">
                              {tool}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FamousDesignsGallery;
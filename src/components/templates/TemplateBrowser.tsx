import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { templateService, DesignTemplate, TemplateSearchParams } from '@/services/templateService';
import { 
  Search, 
  Grid, 
  List, 
  Filter, 
  Star,
  Clock,
  Users,
  Download,
  Eye,
  Heart,
  Loader2,
  Sparkles,
  TrendingUp,
  Palette,
  Zap,
  Play,
  ArrowRight,
  Crown,
  Award,
  Target,
  RefreshCw
} from 'lucide-react';

interface TemplateBrowserProps {
  onTemplateSelect: (template: DesignTemplate) => void;
  onTemplateApply?: (templateId: string) => void;
  currentCanvasData?: string;
  showCategories?: boolean;
  maxHeight?: string;
}

export const TemplateBrowser: React.FC<TemplateBrowserProps> = ({
  onTemplateSelect,
  onTemplateApply,
  currentCanvasData,
  showCategories = true,
  maxHeight = '600px'
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const searchTimeoutRef = useRef<NodeJS.Timeout>();

  // State management
  const [searchQuery, setSearchQuery] = useState('');
  const [templates, setTemplates] = useState<DesignTemplate[]>([]);
  const [featuredTemplates, setFeaturedTemplates] = useState<DesignTemplate[]>([]);
  const [quickStartTemplates, setQuickStartTemplates] = useState<{
    beginner: DesignTemplate[];
    popular: DesignTemplate[];
    trending: DesignTemplate[];
    recommended: DesignTemplate[];
  } | null>(null);
  const [suggestedTemplates, setSuggestedTemplates] = useState<DesignTemplate[]>([]);
  const [categories, setCategories] = useState<{ category: string; count: number; subcategories: string[] }[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [applyingIds, setApplyingIds] = useState<Set<string>>(new Set());
  
  const [activeTab, setActiveTab] = useState<'featured' | 'search' | 'quick-start' | 'categories' | 'suggestions'>('featured');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [showPremiumOnly, setShowPremiumOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'popular' | 'recent' | 'rating' | 'name'>('popular');
  const [showFilters, setShowFilters] = useState(false);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Load initial data
  useEffect(() => {
    loadInitialData();
  }, []);

  // Search with debounce
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (searchQuery.trim() || selectedCategory !== 'all' || selectedDifficulty !== 'all') {
      searchTimeoutRef.current = setTimeout(() => {
        performSearch();
      }, 500);
    } else {
      setTemplates([]);
      setCurrentPage(1);
      setTotalPages(1);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery, selectedCategory, selectedDifficulty, sortBy, showPremiumOnly]);

  // Load suggestions when canvas data changes
  useEffect(() => {
    if (currentCanvasData) {
      loadTemplateSuggestions();
    }
  }, [currentCanvasData]);

  const loadInitialData = async () => {
    try {
      setLoading(true);

      const [
        featuredResult,
        quickStartResult,
        categoriesResult
      ] = await Promise.allSettled([
        templateService.getFeaturedTemplates(12),
        templateService.getQuickStartTemplates(),
        templateService.getTemplateCategories()
      ]);

      if (featuredResult.status === 'fulfilled') {
        setFeaturedTemplates(featuredResult.value);
      }

      if (quickStartResult.status === 'fulfilled') {
        setQuickStartTemplates(quickStartResult.value);
      }

      if (categoriesResult.status === 'fulfilled') {
        setCategories(categoriesResult.value);
      }

    } catch (error) {
      console.error('Error loading initial data:', error);
      toast({
        title: "Loading Error",
        description: "Failed to load templates. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const performSearch = async (page = 1) => {
    try {
      setSearchLoading(true);
      
      const params: TemplateSearchParams = {
        query: searchQuery || undefined,
        category: selectedCategory !== 'all' ? selectedCategory as DesignTemplate['category'] : undefined,
        difficulty: selectedDifficulty !== 'all' ? selectedDifficulty as DesignTemplate['difficulty_level'] : undefined,
        is_premium: showPremiumOnly || undefined,
        sort_by: sortBy,
        page,
        per_page: 24
      };

      const results = await templateService.searchTemplates(params);
      
      if (page === 1) {
        setTemplates(results.templates);
      } else {
        setTemplates(prev => [...prev, ...results.templates]);
      }
      
      setCurrentPage(page);
      setTotalPages(results.total_pages);
      setActiveTab('search');

    } catch (error) {
      console.error('Error performing search:', error);
      toast({
        title: "Search Error",
        description: "Failed to search templates. Please try again.",
        variant: "destructive"
      });
    } finally {
      setSearchLoading(false);
    }
  };

  const loadTemplateSuggestions = async () => {
    if (!currentCanvasData) return;

    try {
      const suggestions = await templateService.getTemplateSuggestions(currentCanvasData, 8);
      setSuggestedTemplates(suggestions);
    } catch (error) {
      console.error('Error loading template suggestions:', error);
    }
  };

  const handleTemplateApply = async (template: DesignTemplate) => {
    try {
      setApplyingIds(prev => new Set(prev).add(template.id));
      
      if (onTemplateApply) {
        await onTemplateApply(template.id);
      } else {
        onTemplateSelect(template);
      }
      
      toast({
        title: "Template Applied",
        description: `Applied "${template.name}" to your canvas`,
        duration: 3000
      });

    } catch (error) {
      console.error('Error applying template:', error);
      toast({
        title: "Error",
        description: "Failed to apply template. Please try again.",
        variant: "destructive"
      });
    } finally {
      setApplyingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(template.id);
        return newSet;
      });
    }
  };

  const handleLoadMore = () => {
    if (currentPage < totalPages && !searchLoading) {
      performSearch(currentPage + 1);
    }
  };

  const getDifficultyColor = (difficulty: DesignTemplate['difficulty_level']) => {
    switch (difficulty) {
      case 'beginner':
        return 'bg-green-100 text-green-800';
      case 'intermediate':
        return 'bg-yellow-100 text-yellow-800';
      case 'advanced':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const renderTemplateGrid = (templateList: DesignTemplate[], showApplyButton = true) => (
    <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
      {templateList.map((template) => (
        <Card key={template.id} className="group hover:shadow-lg transition-all duration-200 cursor-pointer">
          <div className="relative">
            <div className={`${viewMode === 'grid' ? 'aspect-[4/3]' : 'aspect-video'} bg-gray-100 rounded-t-lg overflow-hidden`}>
              <img
                src={template.thumbnail_url}
                alt={template.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                loading="lazy"
              />
              
              {/* Hover overlay */}
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-opacity duration-200 flex items-center justify-center">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => onTemplateSelect(template)}
                    className="bg-white text-gray-900 hover:bg-gray-100"
                  >
                    <Eye className="w-4 h-4 mr-1" />
                    Preview
                  </Button>
                  {showApplyButton && (
                    <Button
                      size="sm"
                      onClick={() => handleTemplateApply(template)}
                      disabled={applyingIds.has(template.id)}
                      className="bg-blue-600 text-white hover:bg-blue-700"
                    >
                      {applyingIds.has(template.id) ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Play className="w-4 h-4 mr-1" />
                      )}
                      Use
                    </Button>
                  )}
                </div>
              </div>

              {/* Premium badge */}
              {template.is_premium && (
                <div className="absolute top-2 left-2">
                  <Badge className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white">
                    <Crown className="w-3 h-3 mr-1" />
                    Pro
                  </Badge>
                </div>
              )}

              {/* Featured badge */}
              {template.is_featured && (
                <div className="absolute top-2 right-2">
                  <Badge className="bg-blue-100 text-blue-800">
                    <Star className="w-3 h-3 mr-1" />
                    Featured
                  </Badge>
                </div>
              )}
            </div>
            
            {/* Template info */}
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900 truncate">{template.name}</h3>
                  <p className="text-sm text-gray-600 truncate">{template.description}</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between mb-3">
                <Badge variant="outline" className="text-xs">
                  {template.category}
                </Badge>
                <Badge className={`text-xs ${getDifficultyColor(template.difficulty_level)}`}>
                  {template.difficulty_level}
                </Badge>
              </div>
              
              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {template.usage_count}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {template.estimated_time}m
                  </span>
                  {template.rating > 0 && (
                    <span className="flex items-center gap-1">
                      <Star className="w-3 h-3 fill-current text-yellow-400" />
                      {template.rating.toFixed(1)}
                    </span>
                  )}
                </div>
              </div>

              {/* Color palette preview */}
              {template.color_palette.length > 0 && (
                <div className="mt-3 flex items-center gap-1">
                  <Palette className="w-3 h-3 text-gray-400" />
                  <div className="flex gap-1">
                    {template.color_palette.slice(0, 4).map((color, index) => (
                      <div
                        key={index}
                        className="w-3 h-3 rounded-full border border-gray-300"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                    {template.color_palette.length > 4 && (
                      <div className="w-3 h-3 rounded-full bg-gray-200 flex items-center justify-center text-xs text-gray-600">
                        +{template.color_palette.length - 4}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </div>
        </Card>
      ))}
    </div>
  );

  const renderQuickStartSections = () => {
    if (!quickStartTemplates) return null;

    return (
      <div className="space-y-8">
        {/* Beginner Section */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
              <Target className="w-4 h-4 text-green-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Perfect for Beginners</h3>
              <p className="text-sm text-gray-600">Easy-to-customize templates to get you started</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {quickStartTemplates.beginner.map((template) => (
              <Card key={template.id} className="group hover:shadow-md transition-shadow cursor-pointer">
                <div className="aspect-[4/3] bg-gray-100 rounded-t-lg overflow-hidden">
                  <img
                    src={template.thumbnail_url}
                    alt={template.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    onClick={() => handleTemplateApply(template)}
                  />
                </div>
                <CardContent className="p-3">
                  <h4 className="font-medium text-sm text-gray-900 truncate">{template.name}</h4>
                  <div className="flex items-center justify-between mt-2">
                    <Badge className="text-xs bg-green-100 text-green-800">
                      {template.estimated_time}m
                    </Badge>
                    <Button size="sm" variant="ghost" onClick={() => handleTemplateApply(template)}>
                      <Play className="w-3 h-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Popular Section */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <Award className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Most Popular</h3>
              <p className="text-sm text-gray-600">Templates loved by our community</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {quickStartTemplates.popular.map((template) => (
              <Card key={template.id} className="group hover:shadow-md transition-shadow cursor-pointer">
                <div className="aspect-[4/3] bg-gray-100 rounded-t-lg overflow-hidden">
                  <img
                    src={template.thumbnail_url}
                    alt={template.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    onClick={() => handleTemplateApply(template)}
                  />
                </div>
                <CardContent className="p-3">
                  <h4 className="font-medium text-sm text-gray-900 truncate">{template.name}</h4>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-1 text-xs text-gray-600">
                      <Users className="w-3 h-3" />
                      {template.usage_count}
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => handleTemplateApply(template)}>
                      <Play className="w-3 h-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Trending Section */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-orange-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Trending Now</h3>
              <p className="text-sm text-gray-600">What's hot in design right now</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {quickStartTemplates.trending.map((template) => (
              <Card key={template.id} className="group hover:shadow-md transition-shadow cursor-pointer">
                <div className="aspect-[4/3] bg-gray-100 rounded-t-lg overflow-hidden">
                  <img
                    src={template.thumbnail_url}
                    alt={template.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    onClick={() => handleTemplateApply(template)}
                  />
                </div>
                <CardContent className="p-3">
                  <h4 className="font-medium text-sm text-gray-900 truncate">{template.name}</h4>
                  <div className="flex items-center justify-between mt-2">
                    <Badge className="text-xs bg-orange-100 text-orange-800">
                      Trending
                    </Badge>
                    <Button size="sm" variant="ghost" onClick={() => handleTemplateApply(template)}>
                      <Play className="w-3 h-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
          <p className="text-sm text-gray-600">Loading templates...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col" style={{ maxHeight }}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">Design Templates</h2>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
            >
              {viewMode === 'grid' ? <List className="w-4 h-4" /> : <Grid className="w-4 h-4" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={loadInitialData}
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.category} value={cat.category}>
                    {cat.category} ({cat.count})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
              <SelectTrigger>
                <SelectValue placeholder="Difficulty" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={(value) => setSortBy(value as any)}>
              <SelectTrigger>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="popular">Popular</SelectItem>
                <SelectItem value="recent">Recent</SelectItem>
                <SelectItem value="rating">Rating</SelectItem>
                <SelectItem value="name">Name</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant={showPremiumOnly ? "default" : "outline"}
              onClick={() => setShowPremiumOnly(!showPremiumOnly)}
              className="flex items-center gap-2"
            >
              <Crown className="w-4 h-4" />
              Premium
            </Button>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="mx-4 mt-4 grid w-full grid-cols-5">
            <TabsTrigger value="featured">Featured</TabsTrigger>
            <TabsTrigger value="quick-start">Quick Start</TabsTrigger>
            <TabsTrigger value="search">Search</TabsTrigger>
            {showCategories && <TabsTrigger value="categories">Categories</TabsTrigger>}
            {suggestedTemplates.length > 0 && <TabsTrigger value="suggestions">For You</TabsTrigger>}
          </TabsList>

          <div className="flex-1 overflow-y-auto">
            <TabsContent value="featured" className="p-4 m-0">
              {renderTemplateGrid(featuredTemplates)}
            </TabsContent>

            <TabsContent value="quick-start" className="p-4 m-0">
              {renderQuickStartSections()}
            </TabsContent>

            <TabsContent value="search" className="p-4 m-0">
              {searchQuery || selectedCategory !== 'all' || selectedDifficulty !== 'all' ? (
                <div>
                  {searchLoading && currentPage === 1 ? (
                    <div className="flex items-center justify-center h-32">
                      <Loader2 className="w-6 h-6 animate-spin" />
                    </div>
                  ) : (
                    <>
                      {renderTemplateGrid(templates)}
                      {templates.length > 0 && currentPage < totalPages && (
                        <div className="mt-6 text-center">
                          <Button
                            onClick={handleLoadMore}
                            disabled={searchLoading}
                            variant="outline"
                          >
                            {searchLoading ? (
                              <Loader2 className="w-4 h-4 animate-spin mr-2" />
                            ) : null}
                            Load More Templates
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Search for templates to get started</p>
                </div>
              )}
            </TabsContent>

            {showCategories && (
              <TabsContent value="categories" className="p-4 m-0">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {categories.map((category) => (
                    <Card key={category.category} className="hover:shadow-md transition-shadow cursor-pointer">
                      <CardContent className="p-4 text-center">
                        <h3 className="font-medium text-gray-900 capitalize">{category.category}</h3>
                        <p className="text-sm text-gray-600">{category.count} templates</p>
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-3"
                          onClick={() => {
                            setSelectedCategory(category.category);
                            setActiveTab('search');
                          }}
                        >
                          Explore
                          <ArrowRight className="w-3 h-3 ml-1" />
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            )}

            {suggestedTemplates.length > 0 && (
              <TabsContent value="suggestions" className="p-4 m-0">
                <div className="mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-5 h-5 text-purple-500" />
                    <h3 className="text-lg font-semibold text-gray-900">Suggested for Your Design</h3>
                  </div>
                  <p className="text-sm text-gray-600">Templates that complement your current canvas</p>
                </div>
                {renderTemplateGrid(suggestedTemplates)}
              </TabsContent>
            )}
          </div>
        </Tabs>
      </div>
    </div>
  );
};
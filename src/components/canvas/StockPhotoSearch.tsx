import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { stockPhotoService, StockPhoto, StockPhotoSearchParams } from '@/services/stockPhotoService';
import { 
  Search, 
  Image, 
  Download, 
  Heart, 
  User, 
  Filter, 
  Grid, 
  List, 
  RefreshCw,
  Loader2,
  ChevronDown,
  Star,
  Palette,
  Crop,
  ImageIcon
} from 'lucide-react';

interface StockPhotoSearchProps {
  onImageSelect: (imageData: {
    url: string;
    width: number;
    height: number;
    attribution: string;
  }) => void;
  onClose?: () => void;
  canvasColors?: string[];
  canvasTheme?: string;
}

export const StockPhotoSearch: React.FC<StockPhotoSearchProps> = ({
  onImageSelect,
  onClose,
  canvasColors = [],
  canvasTheme
}) => {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [photos, setPhotos] = useState<StockPhoto[]>([]);
  const [curatedCollections, setCuratedCollections] = useState<{ category: string; photos: StockPhoto[] }[]>([]);
  const [trendingPhotos, setTrendingPhotos] = useState<StockPhoto[]>([]);
  const [recommendedPhotos, setRecommendedPhotos] = useState<StockPhoto[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'search' | 'trending' | 'curated' | 'recommended'>('search');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchParams, setSearchParams] = useState<StockPhotoSearchParams>({
    query: '',
    per_page: 30,
    order_by: 'popular'
  });
  const [showFilters, setShowFilters] = useState(false);
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());
  const searchTimeoutRef = useRef<NodeJS.Timeout>();

  // Load initial data
  useEffect(() => {
    loadInitialData();
  }, []);

  // Search with debounce
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (searchQuery.trim()) {
      searchTimeoutRef.current = setTimeout(() => {
        performSearch();
      }, 500);
    } else {
      setPhotos([]);
      setCurrentPage(1);
      setTotalPages(1);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery, searchParams, performSearch]);

  const loadInitialData = async () => {
    try {
      setLoading(true);

      const [collections, trending, recommended] = await Promise.allSettled([
        stockPhotoService.getCuratedCollections(),
        stockPhotoService.getTrendingPhotos(),
        stockPhotoService.getPhotoRecommendations(canvasColors, canvasTheme)
      ]);

      if (collections.status === 'fulfilled') {
        setCuratedCollections(collections.value);
      }

      if (trending.status === 'fulfilled') {
        setTrendingPhotos(trending.value);
      }

      if (recommended.status === 'fulfilled') {
        setRecommendedPhotos(recommended.value);
      }

    } catch (error) {
      console.error('Error loading initial data:', error);
      toast({
        title: "Loading Error",
        description: "Failed to load stock photos. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const performSearch = useCallback(async (page = 1) => {
    if (!searchQuery.trim()) return;

    try {
      setSearchLoading(true);
      
      const params = {
        ...searchParams,
        query: searchQuery,
        page
      };

      const results = await stockPhotoService.searchMultipleServices(params);
      
      if (page === 1) {
        setPhotos(results.results);
      } else {
        setPhotos(prev => [...prev, ...results.results]);
      }
      
      setCurrentPage(page);
      setTotalPages(results.total_pages);
      setActiveTab('search');

    } catch (error) {
      console.error('Error performing search:', error);
      toast({
        title: "Search Error",
        description: "Failed to search photos. Please try again.",
        variant: "destructive"
      });
    } finally {
      setSearchLoading(false);
    }
  }, [searchQuery, searchParams]);

  const handleImageSelect = async (photo: StockPhoto) => {
    try {
      setDownloadingIds(prev => new Set(prev).add(photo.id));
      
      const imageData = await stockPhotoService.downloadImageForCanvas(photo, 'regular');
      onImageSelect(imageData);
      
      toast({
        title: "Image Added",
        description: `Added "${photo.description || 'Stock photo'}" to canvas`,
        duration: 3000
      });

    } catch (error) {
      console.error('Error selecting image:', error);
      toast({
        title: "Error",
        description: "Failed to add image to canvas. Please try again.",
        variant: "destructive"
      });
    } finally {
      setDownloadingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(photo.id);
        return newSet;
      });
    }
  };

  const handleLoadMore = () => {
    if (currentPage < totalPages && !searchLoading) {
      performSearch(currentPage + 1);
    }
  };

  const handleFilterChange = useCallback((key: keyof StockPhotoSearchParams, value: string) => {
    setSearchParams(prev => ({
      ...prev,
      [key]: value
    }));
  }, []);

  const getPopularSearches = () => [
    'business', 'technology', 'nature', 'food', 'travel', 'lifestyle', 
    'abstract', 'minimal', 'office', 'team', 'celebration', 'workspace'
  ];

  const renderPhotoGrid = (photoList: StockPhoto[]) => (
    <div className={`grid gap-3 ${viewMode === 'grid' ? 'grid-cols-2' : 'grid-cols-1'}`}>
      {photoList.map((photo) => (
        <Card key={photo.id} className="group hover:shadow-lg transition-all duration-200 cursor-pointer">
          <div className="relative">
            <div className={`${viewMode === 'grid' ? 'aspect-square' : 'aspect-video'} bg-gray-100 rounded-t-lg overflow-hidden`}>
              <img
                src={photo.urls.small}
                alt={photo.alt_description}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                loading="lazy"
              />
              
              {/* Hover overlay */}
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-opacity duration-200 flex items-center justify-center">
                <Button
                  onClick={() => handleImageSelect(photo)}
                  disabled={downloadingIds.has(photo.id)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-white text-gray-900 hover:bg-gray-100"
                >
                  {downloadingIds.has(photo.id) ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Download className="w-4 h-4 mr-2" />
                  )}
                  Use Image
                </Button>
              </div>
            </div>
            
            {/* Photo info */}
            <CardContent className="p-3">
              <div className="flex items-center gap-2 mb-2">
                <img
                  src={photo.user.profile_image.small}
                  alt={photo.user.name}
                  className="w-6 h-6 rounded-full"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {photo.user.name}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {photo.description || photo.alt_description}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Heart className="w-3 h-3" />
                    {photo.likes}
                  </span>
                  <span className="flex items-center gap-1">
                    <Crop className="w-3 h-3" />
                    {photo.width}×{photo.height}
                  </span>
                </div>
                <div 
                  className="w-4 h-4 rounded-full border border-gray-300"
                  style={{ backgroundColor: photo.color }}
                />
              </div>
            </CardContent>
          </div>
        </Card>
      ))}
    </div>
  );

  const renderCuratedCollections = () => (
    <div className="space-y-6">
      {curatedCollections.map((collection) => (
        <div key={collection.category}>
          <h3 className="text-lg font-semibold text-gray-900 mb-3 capitalize">
            {collection.category}
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {collection.photos.slice(0, 6).map((photo) => (
              <div key={photo.id} className="aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-pointer group">
                <img
                  src={photo.urls.thumb}
                  alt={photo.alt_description}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  onClick={() => handleImageSelect(photo)}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
          <p className="text-sm text-gray-600">Loading stock photos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">Stock Photos</h2>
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
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search millions of photos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Select value={searchParams.orientation} onValueChange={(value) => handleFilterChange('orientation', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Orientation" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="landscape">Landscape</SelectItem>
                <SelectItem value="portrait">Portrait</SelectItem>
                <SelectItem value="squarish">Square</SelectItem>
              </SelectContent>
            </Select>

            <Select value={searchParams.color} onValueChange={(value) => handleFilterChange('color', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Color" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="black_and_white">B&W</SelectItem>
                <SelectItem value="black">Black</SelectItem>
                <SelectItem value="white">White</SelectItem>
                <SelectItem value="yellow">Yellow</SelectItem>
                <SelectItem value="orange">Orange</SelectItem>
                <SelectItem value="red">Red</SelectItem>
                <SelectItem value="purple">Purple</SelectItem>
                <SelectItem value="magenta">Magenta</SelectItem>
                <SelectItem value="green">Green</SelectItem>
                <SelectItem value="teal">Teal</SelectItem>
                <SelectItem value="blue">Blue</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Popular Searches */}
        {!searchQuery && (
          <div className="mt-3">
            <p className="text-xs text-gray-500 mb-2">Popular searches:</p>
            <div className="flex flex-wrap gap-1">
              {getPopularSearches().slice(0, 6).map((term) => (
                <Badge
                  key={term}
                  variant="outline"
                  className="cursor-pointer hover:bg-gray-100"
                  onClick={() => setSearchQuery(term)}
                >
                  {term}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="mx-4 mt-4 grid w-full grid-cols-4">
            <TabsTrigger value="search">Search</TabsTrigger>
            <TabsTrigger value="trending">Trending</TabsTrigger>
            <TabsTrigger value="curated">Categories</TabsTrigger>
            <TabsTrigger value="recommended">For You</TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto">
            <TabsContent value="search" className="p-4 m-0">
              {searchQuery ? (
                <div>
                  {searchLoading && currentPage === 1 ? (
                    <div className="flex items-center justify-center h-32">
                      <Loader2 className="w-6 h-6 animate-spin" />
                    </div>
                  ) : (
                    <>
                      {renderPhotoGrid(photos)}
                      {photos.length > 0 && currentPage < totalPages && (
                        <div className="mt-6 text-center">
                          <Button
                            onClick={handleLoadMore}
                            disabled={searchLoading}
                            variant="outline"
                          >
                            {searchLoading ? (
                              <Loader2 className="w-4 h-4 animate-spin mr-2" />
                            ) : null}
                            Load More
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <ImageIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Search for photos to get started</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="trending" className="p-4 m-0">
              {renderPhotoGrid(trendingPhotos)}
            </TabsContent>

            <TabsContent value="curated" className="p-4 m-0">
              {renderCuratedCollections()}
            </TabsContent>

            <TabsContent value="recommended" className="p-4 m-0">
              {recommendedPhotos.length > 0 ? (
                renderPhotoGrid(recommendedPhotos)
              ) : (
                <div className="text-center py-8">
                  <Star className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Add elements to your canvas to get personalized recommendations</p>
                </div>
              )}
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
};
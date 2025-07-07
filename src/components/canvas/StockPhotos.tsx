import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Image as ImageIcon,
  Search,
  Download,
  Heart,
  User,
  Loader2,
  Camera,
  Palette,
  Grid,
  Sparkles,
  Eye,
  ChevronLeft,
  ChevronRight,
  ExternalLink
} from 'lucide-react';
import { 
  UnsplashService,
  UnsplashPhoto,
  UnsplashCollection,
  UnsplashSearchParams
} from '@/utils/unsplashService';
import * as fabric from 'fabric';

interface StockPhotosProps {
  canvas: fabric.Canvas | null;
  className?: string;
  onPhotoSelected?: (photo: UnsplashPhoto) => void;
}

export const StockPhotos: React.FC<StockPhotosProps> = ({
  canvas,
  className = '',
  onPhotoSelected
}) => {
  const [unsplashService] = useState(() => new UnsplashService());
  const [photos, setPhotos] = useState<UnsplashPhoto[]>([]);
  const [collections, setCollections] = useState<UnsplashCollection[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('trending');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedOrientation, setSelectedOrientation] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const categories = [
    { id: 'trending', name: 'Trending', icon: Sparkles },
    { id: 'backgrounds', name: 'Backgrounds', icon: Grid },
    { id: 'textures', name: 'Textures', icon: Palette },
    { id: 'people', name: 'People', icon: User },
    { id: 'objects', name: 'Objects', icon: Camera },
    { id: 'collections', name: 'Collections', icon: ImageIcon }
  ];

  const colors = [
    { id: '', name: 'Any Color', color: 'linear-gradient(45deg, #ff0000, #00ff00, #0000ff)' },
    { id: 'black_and_white', name: 'B&W', color: 'linear-gradient(45deg, #000, #fff)' },
    { id: 'black', name: 'Black', color: '#000000' },
    { id: 'white', name: 'White', color: '#ffffff' },
    { id: 'blue', name: 'Blue', color: '#0066cc' },
    { id: 'green', name: 'Green', color: '#00cc66' },
    { id: 'red', name: 'Red', color: '#cc0000' },
    { id: 'yellow', name: 'Yellow', color: '#cccc00' },
    { id: 'orange', name: 'Orange', color: '#ff6600' },
    { id: 'purple', name: 'Purple', color: '#6600cc' }
  ];

  const orientations = [
    { id: '', name: 'Any' },
    { id: 'landscape', name: 'Landscape' },
    { id: 'portrait', name: 'Portrait' },
    { id: 'squarish', name: 'Square' }
  ];

  // Load initial content
  useEffect(() => {
    loadContent();
  }, [selectedCategory, currentPage]);

  // Load search suggestions
  useEffect(() => {
    if (searchQuery.length > 2) {
      loadSuggestions();
    } else {
      setSuggestions([]);
    }
  }, [searchQuery]);

  const loadContent = useCallback(async () => {
    if (!unsplashService.isConfigured()) {
      console.warn('Unsplash service not configured');
      return;
    }

    setLoading(true);
    try {
      if (selectedCategory === 'collections') {
        const collectionsData = await unsplashService.getCuratedCollections({
          page: currentPage,
          perPage: 12
        });
        setCollections(collectionsData);
        setPhotos([]);
      } else if (selectedCategory === 'trending') {
        const trendingPhotos = await unsplashService.getTrendingPhotos({
          page: currentPage,
          perPage: 20
        });
        setPhotos(trendingPhotos);
        setCollections([]);
      } else {
        const designPhotos = await unsplashService.getDesignPhotos(
          selectedCategory as 'backgrounds' | 'textures' | 'patterns' | 'objects' | 'people'
        );
        setPhotos(designPhotos);
        setCollections([]);
      }
    } catch (error) {
      console.error('Failed to load content:', error);
    } finally {
      setLoading(false);
    }
  }, [unsplashService, selectedCategory, currentPage]);

  const loadSuggestions = useCallback(async () => {
    try {
      const suggestionList = await unsplashService.getSearchSuggestions(searchQuery);
      setSuggestions(suggestionList);
    } catch (error) {
      console.error('Failed to load suggestions:', error);
    }
  }, [unsplashService, searchQuery]);

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) {
      loadContent();
      return;
    }

    setLoading(true);
    try {
      const searchParams: UnsplashSearchParams = {
        query: searchQuery,
        page: currentPage,
        perPage: 20
      };

      if (selectedColor) {
        searchParams.color = selectedColor as any;
      }

      if (selectedOrientation) {
        searchParams.orientation = selectedOrientation as any;
      }

      const result = await unsplashService.searchPhotos(searchParams);
      setPhotos(result.results);
      setTotalPages(result.totalPages);
      setCollections([]);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  }, [unsplashService, searchQuery, selectedColor, selectedOrientation, currentPage]);

  const handlePhotoClick = useCallback(async (photo: UnsplashPhoto) => {
    if (!canvas) return;

    try {
      // Get optimized image URL
      const imageUrl = await unsplashService.getDownloadUrl(photo, 'regular');
      
      // Add to canvas
      fabric.Image.fromURL(imageUrl, (img) => {
        // Scale image to fit canvas while maintaining aspect ratio
        const maxWidth = 400;
        const maxHeight = 300;
        const scale = Math.min(maxWidth / img.width!, maxHeight / img.height!);
        
        img.set({
          left: (canvas.width || 400) / 2,
          top: (canvas.height || 500) / 2,
          originX: 'center',
          originY: 'center',
          scaleX: scale,
          scaleY: scale
        });

        // Add attribution as metadata
        img.set({
          metadata: {
            source: 'unsplash',
            attribution: unsplashService.getAttributionText(photo),
            photographer: photo.user.name,
            photoId: photo.id
          }
        });

        canvas.add(img);
        canvas.setActiveObject(img);
        canvas.renderAll();
      });

      onPhotoSelected?.(photo);
    } catch (error) {
      console.error('Failed to add photo to canvas:', error);
    }
  }, [canvas, unsplashService, onPhotoSelected]);

  const handleCollectionClick = useCallback(async (collection: UnsplashCollection) => {
    setLoading(true);
    try {
      const collectionPhotos = await unsplashService.getCollectionPhotos(collection.id, {
        perPage: 20
      });
      setPhotos(collectionPhotos);
      setCollections([]);
    } catch (error) {
      console.error('Failed to load collection photos:', error);
    } finally {
      setLoading(false);
    }
  }, [unsplashService]);

  const handleSuggestionClick = (suggestion: string) => {
    setSearchQuery(suggestion);
    setSuggestions([]);
    // Trigger search after query is set
    setTimeout(() => handleSearch(), 100);
  };

  const handlePopularSearch = (term: string) => {
    setSearchQuery(term);
    setTimeout(() => handleSearch(), 100);
  };

  if (!unsplashService.isConfigured()) {
    return (
      <Card className={`border-[var(--color-warning-200)] ${className}`}>
        <CardHeader>
          <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
            <ImageIcon className="w-5 h-5 text-[var(--color-warning-600)]" />
            Stock Photos Not Available
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-body text-[var(--color-text-secondary)]">
            Unsplash API key not configured. Please add your Unsplash access key to use stock photography.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`space-y-[var(--space-4)] ${className}`}>
      {/* Stock Photos Header */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
            <ImageIcon className="w-5 h-5 text-[var(--color-accent-600)]" />
            Professional Stock Photos
            <Badge className="bg-[var(--color-success-100)] text-[var(--color-success-700)]">
              Free to Use
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-[var(--space-4)]">
          
          {/* Search */}
          <div className="space-y-[var(--space-3)]">
            <div className="flex gap-[var(--space-2)]">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" />
                <Input
                  placeholder="Search for photos..."
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
              </div>
              <Button onClick={handleSearch} disabled={loading}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </Button>
            </div>

            {/* Search Suggestions */}
            {suggestions.length > 0 && (
              <div className="flex flex-wrap gap-[var(--space-2)]">
                {suggestions.map((suggestion) => (
                  <Button
                    key={suggestion}
                    variant="outline"
                    size="sm"
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="text-xs"
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            )}

            {/* Popular Searches */}
            {!searchQuery && (
              <div className="space-y-2">
                <label className="text-small font-medium">Popular for Design:</label>
                <div className="flex flex-wrap gap-[var(--space-2)]">
                  {unsplashService.getPopularDesignSearches().slice(0, 6).map((term) => (
                    <Button
                      key={term}
                      variant="ghost"
                      size="sm"
                      onClick={() => handlePopularSearch(term)}
                      className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-accent-600)]"
                    >
                      {term}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Filters */}
          <div className="space-y-[var(--space-3)]">
            {/* Color Filter */}
            <div className="space-y-2">
              <label className="text-small font-medium">Color</label>
              <div className="flex flex-wrap gap-[var(--space-2)]">
                {colors.slice(0, 6).map(({ id, name, color }) => (
                  <Button
                    key={id}
                    variant={selectedColor === id ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedColor(id)}
                    className="flex items-center gap-[var(--space-2)]"
                  >
                    <div 
                      className="w-3 h-3 rounded-full border border-[var(--color-border)]"
                      style={{ background: color }}
                    />
                    <span className="text-xs">{name}</span>
                  </Button>
                ))}
              </div>
            </div>

            {/* Orientation Filter */}
            <div className="space-y-2">
              <label className="text-small font-medium">Orientation</label>
              <div className="flex gap-[var(--space-2)]">
                {orientations.map(({ id, name }) => (
                  <Button
                    key={id}
                    variant={selectedOrientation === id ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedOrientation(id)}
                    className="text-xs"
                  >
                    {name}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-[var(--space-4)]">
              {categories.map(({ id, name, icon: Icon }) => (
                <Button
                  key={id}
                  variant={selectedCategory === id ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => {
                    setSelectedCategory(id);
                    setCurrentPage(1);
                  }}
                  className="flex items-center gap-[var(--space-1)]"
                >
                  <Icon className="w-3 h-3" />
                  {name}
                </Button>
              ))}
            </div>
            
            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center gap-[var(--space-2)]">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(prev => prev - 1)}
                >
                  <ChevronLeft className="w-3 h-3" />
                </Button>
                <span className="text-xs text-[var(--color-text-muted)]">
                  {currentPage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage(prev => prev + 1)}
                >
                  <ChevronRight className="w-3 h-3" />
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-[var(--color-text-muted)]" />
              <p className="text-small text-[var(--color-text-muted)]">Loading photos...</p>
            </div>
          ) : selectedCategory === 'collections' && collections.length > 0 ? (
            /* Collections Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--space-4)]">
              {collections.map((collection) => (
                <div
                  key={collection.id}
                  className="group cursor-pointer bg-[var(--color-surface)] rounded-[var(--radius-lg)] p-[var(--space-3)] border border-[var(--color-border)] hover:border-[var(--color-accent-300)] transition-smooth"
                  onClick={() => handleCollectionClick(collection)}
                >
                  <div className="aspect-video bg-[var(--color-background)] rounded-[var(--radius-md)] mb-[var(--space-3)] overflow-hidden">
                    <img
                      src={collection.coverPhoto.urls.small}
                      alt={collection.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-smooth"
                    />
                  </div>
                  <div>
                    <h3 className="text-small font-medium text-[var(--color-text-primary)] mb-1">
                      {collection.title}
                    </h3>
                    <p className="text-xs text-[var(--color-text-muted)] mb-2">
                      {collection.totalPhotos} photos by {collection.user.name}
                    </p>
                    {collection.description && (
                      <p className="text-xs text-[var(--color-text-secondary)] line-clamp-2">
                        {collection.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : photos.length > 0 ? (
            /* Photos Grid */
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-[var(--space-3)]">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="group relative cursor-pointer bg-[var(--color-surface)] rounded-[var(--radius-lg)] overflow-hidden border border-[var(--color-border)] hover:border-[var(--color-accent-300)] transition-smooth"
                  onClick={() => handlePhotoClick(photo)}
                >
                  <div className="aspect-square bg-[var(--color-background)] overflow-hidden">
                    <img
                      src={photo.urls.small}
                      alt={photo.altDescription || photo.description || 'Unsplash photo'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-smooth"
                    />
                  </div>
                  
                  {/* Photo Info Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-smooth">
                    <div className="absolute bottom-[var(--space-2)] left-[var(--space-2)] right-[var(--space-2)]">
                      <div className="flex items-center justify-between text-white text-xs">
                        <div className="flex items-center gap-[var(--space-1)]">
                          <User className="w-3 h-3" />
                          <span>{photo.user.name}</span>
                        </div>
                        <div className="flex items-center gap-[var(--space-2)]">
                          <div className="flex items-center gap-1">
                            <Heart className="w-3 h-3" />
                            <span>{photo.likes}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Download className="w-3 h-3" />
                            <span>{photo.downloads}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Action Button */}
                  <div className="absolute top-[var(--space-2)] right-[var(--space-2)] opacity-0 group-hover:opacity-100 transition-smooth">
                    <Button
                      size="sm"
                      className="h-8 w-8 p-0 bg-white/20 backdrop-blur-sm border-white/20 hover:bg-white/30"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePhotoClick(photo);
                      }}
                    >
                      <Download className="w-3 h-3 text-white" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <ImageIcon className="w-8 h-8 mx-auto mb-4 text-[var(--color-text-muted)]" />
              <h3 className="text-body font-[var(--font-weight-semibold)] text-[var(--color-text-primary)] mb-2">
                No photos found
              </h3>
              <p className="text-small text-[var(--color-text-muted)] mb-4">
                Try a different search term or browse categories
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Usage Tips */}
      <Card className="border-[var(--color-surface-hover)]">
        <CardContent className="p-[var(--space-4)]">
          <div className="text-xs text-[var(--color-text-muted)] space-y-1">
            <div className="font-medium text-[var(--color-text-secondary)]">📸 Stock Photo Tips:</div>
            <div>• All photos are free to use with attribution</div>
            <div>• Click any photo to add it to your design</div>
            <div>• Use color filters to match your brand palette</div>
            <div>• Search for specific concepts or objects</div>
            <div>• High-resolution versions available for print</div>
            <div>• Attribution automatically tracked</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
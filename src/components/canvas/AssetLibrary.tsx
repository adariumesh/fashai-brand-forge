import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useDebouncedCallback } from 'use-debounce';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { assetLibraryService, AssetItem, AssetCollection, AssetSearchParams } from '@/services/assetLibraryService';
import { 
  Search, 
  Upload, 
  Image, 
  Download, 
  Heart, 
  Grid, 
  List, 
  Filter, 
  Star,
  FolderOpen,
  Plus,
  Loader2,
  Tag,
  Palette,
  Shapes,
  FileImage,
  Move3D,
  Eye,
  MoreVertical,
  Trash2,
  Edit,
  Copy,
  Share2
} from 'lucide-react';

interface AssetLibraryProps {
  onAssetSelect: (assetData: {
    url: string;
    type: string;
    dimensions: { width: number; height: number };
    metadata: AssetItem['metadata'];
  }) => void;
  onClose?: () => void;
  canvasColors?: string[];
  canvasStyle?: string;
  usedAssets?: string[];
}

export const AssetLibrary: React.FC<AssetLibraryProps> = ({
  onAssetSelect,
  onClose,
  canvasColors = [],
  canvasStyle,
  usedAssets = []
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State management
  const [searchQuery, setSearchQuery] = useState('');
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [featuredCollections, setFeaturedCollections] = useState<AssetCollection[]>([]);
  const [popularAssets, setPopularAssets] = useState<AssetItem[]>([]);
  const [userAssets, setUserAssets] = useState<AssetItem[]>([]);
  const [recommendedAssets, setRecommendedAssets] = useState<AssetItem[]>([]);
  const [categories, setCategories] = useState<{ category: string; count: number }[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  
  const [activeTab, setActiveTab] = useState<'search' | 'popular' | 'collections' | 'uploads' | 'recommended'>('popular');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<AssetItem['type'] | 'all'>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'recent' | 'name'>('popular');
  const [showFilters, setShowFilters] = useState(false);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());
  const [selectedAssets, setSelectedAssets] = useState<Set<string>>(new Set());

  // Use proper debouncing hook instead of manual setTimeout

  // Load initial data
  useEffect(() => {
    loadInitialData();
  }, []);

  // Debounced search with proper hook
  const debouncedSearch = useDebouncedCallback(
    () => {
      if (searchQuery.trim() || selectedCategory !== 'all' || selectedType !== 'all') {
        performSearch();
      } else {
        setAssets([]);
        setCurrentPage(1);
        setTotalPages(1);
      }
    },
    500
  );

  // Trigger debounced search when parameters change
  useEffect(() => {
    debouncedSearch();
  }, [searchQuery, selectedCategory, selectedType, sortBy, debouncedSearch]);

  const loadInitialData = async () => {
    try {
      setLoading(true);

      const [
        collectionsResult,
        popularResult,
        categoriesResult,
        userAssetsResult,
        recommendedResult
      ] = await Promise.allSettled([
        assetLibraryService.getFeaturedCollections(),
        assetLibraryService.getPopularAssets(30),
        assetLibraryService.getCategories(),
        user ? assetLibraryService.getUserAssets() : Promise.resolve([]),
        assetLibraryService.getAssetRecommendations(canvasColors, canvasStyle, usedAssets)
      ]);

      if (collectionsResult.status === 'fulfilled') {
        setFeaturedCollections(collectionsResult.value);
      }

      if (popularResult.status === 'fulfilled') {
        setPopularAssets(popularResult.value);
      }

      if (categoriesResult.status === 'fulfilled') {
        setCategories(categoriesResult.value);
      }

      if (userAssetsResult.status === 'fulfilled') {
        setUserAssets(userAssetsResult.value);
      }

      if (recommendedResult.status === 'fulfilled') {
        setRecommendedAssets(recommendedResult.value);
      }

    } catch (error) {
      console.error('Error loading initial data:', error);
      toast({
        title: "Loading Error",
        description: "Failed to load asset library. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const performSearch = async (page = 1) => {
    try {
      setSearchLoading(true);
      
      const params: AssetSearchParams = {
        query: searchQuery || undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        type: selectedType !== 'all' ? selectedType : undefined,
        sort_by: sortBy,
        page,
        per_page: 30
      };

      const results = await assetLibraryService.searchAssets(params);
      
      if (page === 1) {
        setAssets(results.assets);
      } else {
        setAssets(prev => [...prev, ...results.assets]);
      }
      
      setCurrentPage(page);
      setTotalPages(results.total_pages);
      setActiveTab('search');

    } catch (error) {
      console.error('Error performing search:', error);
      toast({
        title: "Search Error",
        description: "Failed to search assets. Please try again.",
        variant: "destructive"
      });
    } finally {
      setSearchLoading(false);
    }
  };

  const handleAssetSelect = async (asset: AssetItem) => {
    try {
      setDownloadingIds(prev => new Set(prev).add(asset.id));
      
      const assetData = await assetLibraryService.downloadAsset(asset.id);
      onAssetSelect(assetData);
      
      toast({
        title: "Asset Added",
        description: `Added "${asset.name}" to canvas`,
        duration: 3000
      });

    } catch (error) {
      console.error('Error selecting asset:', error);
      toast({
        title: "Error",
        description: "Failed to add asset to canvas. Please try again.",
        variant: "destructive"
      });
    } finally {
      setDownloadingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(asset.id);
        return newSet;
      });
    }
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    try {
      setUploadLoading(true);

      // Security validation
      const { FileUploadSecurity, useSecureFileUpload } = await import('@/utils/fileUploadSecurity');
      const { validateAndUpload } = useSecureFileUpload();

      const fileArray = Array.from(files);
      const validationResult = await validateAndUpload(fileArray, 'images', user?.id);

      if (!validationResult.success) {
        const errors = validationResult.errors || [];
        toast({
          title: "Upload Failed",
          description: errors[0]?.message || "File validation failed",
          variant: "destructive"
        });
        return;
      }

      const secureFiles = validationResult.files || [];

      for (const secureFile of secureFiles) {
        const metadata = {
          name: secureFile.sanitizedName.replace(/\.[^/.]+$/, ""),
          category: 'uploaded',
          tags: ['user-upload'],
          type: 'uploaded' as const,
          is_public: false,
          original_name: secureFile.originalName,
          file_hash: secureFile.hash,
          file_size: secureFile.size
        };

        await assetLibraryService.uploadAsset(secureFile.file, metadata);
      }

      // Refresh user assets
      if (user) {
        const updatedUserAssets = await assetLibraryService.getUserAssets();
        setUserAssets(updatedUserAssets);
      }

      toast({
        title: "Upload Successful",
        description: `Uploaded ${secureFiles.length} asset(s) successfully.`,
        duration: 3000
      });

    } catch (error) {
      console.error('Error uploading files:', error);
      toast({
        title: "Upload Error",
        description: "Failed to upload files. Please try again.",
        variant: "destructive"
      });
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handleFileUpload(e.dataTransfer.files);
  }, []);

  const handleLoadMore = () => {
    if (currentPage < totalPages && !searchLoading) {
      performSearch(currentPage + 1);
    }
  };

  const getAssetTypeIcon = (type: AssetItem['type']) => {
    switch (type) {
      case 'icon':
        return <Star className="w-4 h-4" />;
      case 'graphic':
        return <FileImage className="w-4 h-4" />;
      case 'shape':
        return <Shapes className="w-4 h-4" />;
      case 'vector':
        return <Move3D className="w-4 h-4" />;
      case 'uploaded':
        return <Upload className="w-4 h-4" />;
      default:
        return <Image className="w-4 h-4" />;
    }
  };

  const renderAssetGrid = (assetList: AssetItem[]) => (
    <div className={`grid gap-3 ${viewMode === 'grid' ? 'grid-cols-3' : 'grid-cols-1'}`}>
      {assetList.map((asset) => (
        <Card key={asset.id} className="group hover:shadow-lg transition-all duration-200 cursor-pointer">
          <div className="relative">
            <div className={`${viewMode === 'grid' ? 'aspect-square' : 'aspect-video'} bg-gray-100 rounded-t-lg overflow-hidden`}>
              <img
                src={asset.thumbnail_url}
                alt={asset.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                loading="lazy"
              />
              
              {/* Hover overlay */}
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-opacity duration-200 flex items-center justify-center">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleAssetSelect(asset)}
                    disabled={downloadingIds.has(asset.id)}
                    className="bg-white text-gray-900 hover:bg-gray-100"
                  >
                    {downloadingIds.has(asset.id) ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="bg-white/90 hover:bg-white"
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Asset type badge */}
              <div className="absolute top-2 left-2">
                <Badge variant="secondary" className="bg-white/90 text-gray-700">
                  {getAssetTypeIcon(asset.type)}
                  <span className="ml-1 text-xs">{asset.type}</span>
                </Badge>
              </div>
            </div>
            
            {/* Asset info */}
            <CardContent className="p-3">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {asset.name}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {asset.category}
                  </p>
                </div>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                  <MoreVertical className="w-3 h-3" />
                </Button>
              </div>
              
              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Download className="w-3 h-3" />
                    {asset.download_count}
                  </span>
                  <span className="flex items-center gap-1">
                    <Heart className="w-3 h-3" />
                    {asset.like_count}
                  </span>
                </div>
                <span className="text-xs text-gray-400">
                  {asset.dimensions.width}×{asset.dimensions.height}
                </span>
              </div>

              {/* Tags */}
              {asset.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {asset.tags.slice(0, 3).map((tag, index) => (
                    <Badge key={index} variant="outline" className="text-xs px-1 py-0">
                      {tag}
                    </Badge>
                  ))}
                  {asset.tags.length > 3 && (
                    <Badge variant="outline" className="text-xs px-1 py-0">
                      +{asset.tags.length - 3}
                    </Badge>
                  )}
                </div>
              )}
            </CardContent>
          </div>
        </Card>
      ))}
    </div>
  );

  const renderCollections = () => (
    <div className="space-y-6">
      {featuredCollections.map((collection) => (
        <div key={collection.id}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{collection.name}</h3>
              <p className="text-sm text-gray-600">{collection.description}</p>
            </div>
            <Badge variant="outline">
              {collection.asset_count} assets
            </Badge>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {collection.assets.slice(0, 8).map((asset) => (
              <div key={asset.id} className="aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-pointer group">
                <img
                  src={asset.thumbnail_url}
                  alt={asset.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  onClick={() => handleAssetSelect(asset)}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  const renderUploadArea = () => (
    <div className="space-y-6">
      {/* Upload Area */}
      <div
        className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/gif,image/webp"
          className="hidden"
          onChange={(e) => handleFileUpload(e.target.files)}
        />
        
        <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        
        <div className="space-y-2">
          <p className="text-lg font-medium text-gray-900">Upload your assets</p>
          <p className="text-sm text-gray-600">
            Drag and drop images here, or click to browse
          </p>
        </div>
        
        <Button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadLoading}
          className="mt-4"
        >
          {uploadLoading ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <Plus className="w-4 h-4 mr-2" />
          )}
          Choose Files
        </Button>
      </div>

      {/* User Assets */}
      {userAssets.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Your Assets</h3>
          {renderAssetGrid(userAssets)}
        </div>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
          <p className="text-sm text-gray-600">Loading asset library...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">Asset Library</h2>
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
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search assets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="grid grid-cols-3 gap-3">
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

            <Select value={selectedType} onValueChange={(value) => setSelectedType(value as AssetItem['type'] | 'all')}>
              <SelectTrigger>
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="icon">Icons</SelectItem>
                <SelectItem value="graphic">Graphics</SelectItem>
                <SelectItem value="shape">Shapes</SelectItem>
                <SelectItem value="vector">Vectors</SelectItem>
                <SelectItem value="uploaded">Uploaded</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={(value) => setSortBy(value as 'popular' | 'recent' | 'name')}>
              <SelectTrigger>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="popular">Popular</SelectItem>
                <SelectItem value="recent">Recent</SelectItem>
                <SelectItem value="name">Name</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="mx-4 mt-4 grid w-full grid-cols-5">
            <TabsTrigger value="popular">Popular</TabsTrigger>
            <TabsTrigger value="search">Search</TabsTrigger>
            <TabsTrigger value="collections">Collections</TabsTrigger>
            <TabsTrigger value="uploads">Upload</TabsTrigger>
            <TabsTrigger value="recommended">For You</TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto">
            <TabsContent value="popular" className="p-4 m-0">
              {renderAssetGrid(popularAssets)}
            </TabsContent>

            <TabsContent value="search" className="p-4 m-0">
              {searchQuery || selectedCategory !== 'all' || selectedType !== 'all' ? (
                <div>
                  {searchLoading && currentPage === 1 ? (
                    <div className="flex items-center justify-center h-32">
                      <Loader2 className="w-6 h-6 animate-spin" />
                    </div>
                  ) : (
                    <>
                      {renderAssetGrid(assets)}
                      {assets.length > 0 && currentPage < totalPages && (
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
                  <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Search for assets to get started</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="collections" className="p-4 m-0">
              {renderCollections()}
            </TabsContent>

            <TabsContent value="uploads" className="p-4 m-0">
              {renderUploadArea()}
            </TabsContent>

            <TabsContent value="recommended" className="p-4 m-0">
              {recommendedAssets.length > 0 ? (
                renderAssetGrid(recommendedAssets)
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
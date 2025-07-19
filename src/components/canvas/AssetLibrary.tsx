import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Canvas, FabricImage } from 'fabric';
import { 
  Search, 
  Upload, 
  Star, 
  Heart, 
  Download,
  Filter,
  Grid3x3,
  List,
  Folder,
  Image,
  Sparkles,
  TrendingUp
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Asset {
  id: string;
  name: string;
  url: string;
  thumbnail_url?: string;
  type: 'image' | 'svg' | 'icon' | 'template';
  category: string;
  tags: string[];
  is_public: boolean;
  usage_count: number;
  size?: number;
  dimensions?: { width: number; height: number };
}

interface AssetLibraryProps {
  canvas: Canvas | null;
  onAssetAdd?: (asset: Asset) => void;
}

type TabValue = "search" | "popular" | "collections" | "uploads" | "recommended";

export const AssetLibrary: React.FC<AssetLibraryProps> = ({
  canvas,
  onAssetAdd
}) => {
  const { toast } = useToast();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeTab, setActiveTab] = useState<TabValue>("search");
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(false);
  const [favoriteAssets, setFavoriteAssets] = useState<string[]>([]);

  // Mock asset data for development
  const mockAssets: Asset[] = [
    {
      id: '1',
      name: 'Abstract Shape',
      url: 'https://picsum.photos/200/200?random=1',
      type: 'image',
      category: 'shapes',
      tags: ['abstract', 'geometric', 'modern'],
      is_public: true,
      usage_count: 25
    },
    {
      id: '2', 
      name: 'Vintage Logo',
      url: 'https://picsum.photos/200/200?random=2',
      type: 'svg',
      category: 'logos',
      tags: ['vintage', 'retro', 'classic'],
      is_public: true,
      usage_count: 15
    },
    {
      id: '3',
      name: 'Minimalist Icon',
      url: 'https://picsum.photos/200/200?random=3', 
      type: 'icon',
      category: 'icons',
      tags: ['minimalist', 'clean', 'simple'],
      is_public: true,
      usage_count: 30
    }
  ];

  useEffect(() => {
    loadAssets();
  }, [activeTab, searchQuery, selectedCategory]);

  const loadAssets = async () => {
    setLoading(true);
    try {
      // Mock loading delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      let filteredAssets = mockAssets;
      
      // Filter by search query
      if (searchQuery) {
        filteredAssets = filteredAssets.filter(asset =>
          asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          asset.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
        );
      }
      
      // Filter by category
      if (selectedCategory !== 'all') {
        filteredAssets = filteredAssets.filter(asset => asset.category === selectedCategory);
      }
      
      // Sort based on tab
      switch (activeTab) {
        case 'popular':
          filteredAssets.sort((a, b) => b.usage_count - a.usage_count);
          break;
        case 'recommended':
          filteredAssets.sort(() => Math.random() - 0.5); // Random for demo
          break;
        default:
          break;
      }
      
      setAssets(filteredAssets);
    } catch (error) {
      console.error('Failed to load assets:', error);
      toast({
        title: "Loading Failed",
        description: "Could not load assets. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAssetClick = async (asset: Asset) => {
    if (!canvas) return;

    try {
      const img = await FabricImage.fromURL(asset.url);
      
      // Scale image to reasonable size
      const maxSize = 200;
      const scale = Math.min(maxSize / img.width!, maxSize / img.height!);
      img.scale(scale);
      
      // Position in center of canvas
      img.set({
        left: canvas.width! / 2,
        top: canvas.height! / 2,
        originX: 'center',
        originY: 'center'
      });
      
      canvas.add(img);
      canvas.setActiveObject(img);
      canvas.renderAll();
      
      if (onAssetAdd) {
        onAssetAdd(asset);
      }
      
      toast({
        title: "Asset Added! 🎨",
        description: `${asset.name} has been added to your canvas.`,
      });
      
    } catch (error) {
      console.error('Failed to add asset:', error);
      toast({
        title: "Failed to Add Asset",
        description: "Could not add the asset to canvas. Please try again.",
        variant: "destructive"
      });
    }
  };

  const toggleFavorite = (assetId: string) => {
    setFavoriteAssets(prev => 
      prev.includes(assetId) 
        ? prev.filter(id => id !== assetId)
        : [...prev, assetId]
    );
  };

  const handleUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file && canvas) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const imgUrl = event.target?.result as string;
          FabricImage.fromURL(imgUrl).then((img) => {
            // Scale to fit canvas
            const maxSize = 300;
            const scale = Math.min(maxSize / img.width!, maxSize / img.height!);
            img.scale(scale);
            
            img.set({
              left: canvas.width! / 2,
              top: canvas.height! / 2,
              originX: 'center',
              originY: 'center'
            });
            
            canvas.add(img);
            canvas.renderAll();
            
            toast({
              title: "Image Uploaded! 📸",
              description: "Your image has been added to the canvas.",
            });
          });
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const categories = [
    { id: 'all', name: 'All Assets', count: mockAssets.length },
    { id: 'shapes', name: 'Shapes', count: mockAssets.filter(a => a.category === 'shapes').length },
    { id: 'logos', name: 'Logos', count: mockAssets.filter(a => a.category === 'logos').length },
    { id: 'icons', name: 'Icons', count: mockAssets.filter(a => a.category === 'icons').length },
    { id: 'templates', name: 'Templates', count: mockAssets.filter(a => a.category === 'templates').length }
  ];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Image className="w-5 h-5" />
          Asset Library
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search assets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as TabValue)}>
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="search" className="text-xs">
              <Search className="w-3 h-3" />
            </TabsTrigger>
            <TabsTrigger value="popular" className="text-xs">
              <TrendingUp className="w-3 h-3" />
            </TabsTrigger>
            <TabsTrigger value="collections" className="text-xs">
              <Folder className="w-3 h-3" />
            </TabsTrigger>
            <TabsTrigger value="uploads" className="text-xs">
              <Upload className="w-3 h-3" />
            </TabsTrigger>
            <TabsTrigger value="recommended" className="text-xs">
              <Sparkles className="w-3 h-3" />
            </TabsTrigger>
          </TabsList>

          <TabsContent value="search" className="space-y-4">
            {/* Categories */}
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <Button
                  key={category.id}
                  variant={selectedCategory === category.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory(category.id)}
                  className="text-xs"
                >
                  {category.name}
                  <Badge variant="secondary" className="ml-1 text-xs">
                    {category.count}
                  </Badge>
                </Button>
              ))}
            </div>

            {/* View Controls */}
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">
                {assets.length} assets found
              </span>
              <div className="flex gap-1">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                >
                  <Grid3x3 className="w-4 h-4" />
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

            {/* Assets Grid/List */}
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
              </div>
            ) : (
              <div className={viewMode === 'grid' ? 'grid grid-cols-2 gap-3' : 'space-y-2'}>
                {assets.map((asset) => (
                  <div
                    key={asset.id}
                    className={`border rounded-lg p-3 hover:bg-gray-50 cursor-pointer transition-colors ${
                      viewMode === 'list' ? 'flex items-center gap-3' : ''
                    }`}
                    onClick={() => handleAssetClick(asset)}
                  >
                    <img
                      src={asset.thumbnail_url || asset.url}
                      alt={asset.name}
                      className={`rounded object-cover ${
                        viewMode === 'grid' ? 'w-full h-24' : 'w-12 h-12'
                      }`}
                    />
                    <div className={`${viewMode === 'grid' ? 'mt-2' : 'flex-1'}`}>
                      <h4 className="font-medium text-sm">{asset.name}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {asset.type}
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {asset.usage_count} uses
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex flex-wrap gap-1">
                          {asset.tags.slice(0, 2).map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(asset.id);
                          }}
                          className="p-1"
                        >
                          <Heart 
                            className={`w-4 h-4 ${
                              favoriteAssets.includes(asset.id) 
                                ? 'fill-red-500 text-red-500' 
                                : 'text-gray-400'
                            }`}
                          />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && assets.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Image className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No assets found</p>
                <p className="text-sm">Try adjusting your search or category filter</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="uploads" className="space-y-4">
            <div className="text-center py-8">
              <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600 mb-4">Upload your own assets</p>
              <Button onClick={handleUpload}>
                <Upload className="w-4 h-4 mr-2" />
                Choose Files
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="popular">
            <div className="text-center py-8 text-gray-500">
              <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Popular assets coming soon</p>
            </div>
          </TabsContent>

          <TabsContent value="collections">
            <div className="text-center py-8 text-gray-500">
              <Folder className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Collections coming soon</p>
            </div>
          </TabsContent>

          <TabsContent value="recommended">
            <div className="text-center py-8 text-gray-500">
              <Sparkles className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Recommendations coming soon</p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

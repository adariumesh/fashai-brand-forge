import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  FolderOpen, 
  Upload, 
  Search, 
  Image, 
  Palette, 
  Type, 
  Star,
  Tag,
  Trash2,
  Download,
  Plus,
  Loader2,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { AssetManager, AssetMetadata, AssetSearchParams } from '@/utils/assetManager';

interface AssetLibraryProps {
  canvas: fabric.Canvas | null;
  className?: string;
  onAssetSelect?: (asset: AssetMetadata) => void;
}

export const AssetLibrary: React.FC<AssetLibraryProps> = ({ 
  canvas, 
  className = '',
  onAssetSelect 
}) => {
  const [assetManager] = useState(() => new AssetManager());
  const [assets, setAssets] = useState<AssetMetadata[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [searchParams, setSearchParams] = useState<AssetSearchParams>({});
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [uploadError, setUploadError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categories = [
    { id: 'all', label: 'All Assets', icon: FolderOpen },
    { id: 'image', label: 'Images', icon: Image },
    { id: 'svg', label: 'Vectors', icon: Star },
    { id: 'color', label: 'Colors', icon: Palette },
    { id: 'font', label: 'Fonts', icon: Type }
  ];

  // Load assets on component mount
  useEffect(() => {
    loadAssets();
  }, [searchParams]);

  const loadAssets = async () => {
    setLoading(true);
    try {
      const results = await assetManager.searchAssets({
        ...searchParams,
        limit: 50
      });
      setAssets(results);
    } catch (error) {
      console.error('Failed to load assets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query: string) => {
    setSearchParams(prev => ({ ...prev, query: query || undefined }));
  };

  const handleCategoryChange = (categoryId: string) => {
    setSelectedCategory(categoryId);
    setSearchParams(prev => ({
      ...prev,
      type: categoryId === 'all' ? undefined : categoryId as AssetMetadata['type']
    }));
  };

  const handleFileUpload = async (file: File) => {
    setUploadLoading(true);
    setUploadError(null);

    try {
      const metadata = {
        category: selectedCategory === 'all' ? 'uploads' : selectedCategory,
        tags: [selectedCategory === 'all' ? 'upload' : selectedCategory],
        is_public: false
      };

      const asset = await assetManager.uploadAsset(file, metadata);
      
      // Add to current list
      setAssets(prev => [asset, ...prev]);
      
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Upload failed');
    } finally {
      setUploadLoading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const addAssetToCanvas = async (asset: AssetMetadata) => {
    if (!canvas) return;

    try {
      // Record usage
      await assetManager.recordAssetUsage(asset.id);

      if (asset.type === 'image' || asset.type === 'svg') {
        // Add image/SVG to canvas
        const fabric = await import('fabric');
        
        if (asset.type === 'svg' && asset.url.includes('.svg')) {
          // Load as SVG
          fabric.loadSVGFromURL(asset.url, (objects, options) => {
            const group = new fabric.Group(objects, options);
            
            // Position at canvas center
            group.set({
              left: (canvas.width || 400) / 2,
              top: (canvas.height || 500) / 2,
              originX: 'center',
              originY: 'center'
            });

            // Scale to reasonable size
            const maxSize = 200;
            const bounds = group.getBoundingRect();
            const scale = Math.min(maxSize / bounds.width, maxSize / bounds.height);
            if (scale < 1) {
              group.scale(scale);
            }

            canvas.add(group);
            canvas.setActiveObject(group);
            canvas.renderAll();
          });
        } else {
          // Load as image
          fabric.Image.fromURL(asset.url, (img) => {
            // Position at canvas center
            img.set({
              left: (canvas.width || 400) / 2,
              top: (canvas.height || 500) / 2,
              originX: 'center',
              originY: 'center'
            });

            // Scale to reasonable size
            const maxSize = 200;
            const scale = Math.min(maxSize / (img.width || 1), maxSize / (img.height || 1));
            if (scale < 1) {
              img.scale(scale);
            }

            canvas.add(img);
            canvas.setActiveObject(img);
            canvas.renderAll();
          });
        }
      } else if (asset.type === 'color') {
        // Apply color to selected object
        const activeObject = canvas.getActiveObject();
        if (activeObject) {
          activeObject.set('fill', asset.metadata.color_value);
          canvas.renderAll();
        }
      }

      // Callback for external handling
      onAssetSelect?.(asset);
    } catch (error) {
      console.error('Failed to add asset to canvas:', error);
    }
  };

  const deleteAsset = async (asset: AssetMetadata) => {
    try {
      await assetManager.deleteAsset(asset.id);
      setAssets(prev => prev.filter(a => a.id !== asset.id));
    } catch (error) {
      console.error('Failed to delete asset:', error);
    }
  };

  const getAssetIcon = (type: AssetMetadata['type']) => {
    switch (type) {
      case 'image': return <Image className="w-4 h-4" />;
      case 'svg': return <Star className="w-4 h-4" />;
      case 'color': return <Palette className="w-4 h-4" />;
      case 'font': return <Type className="w-4 h-4" />;
      default: return <FolderOpen className="w-4 h-4" />;
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className={`space-y-[var(--space-4)] ${className}`}>
      {/* Asset Library Header */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
            <FolderOpen className="w-5 h-5 text-[var(--color-accent-600)]" />
            Asset Library
            {assets.length > 0 && (
              <Badge className="bg-[var(--color-accent-100)] text-[var(--color-accent-700)]">
                {assets.length} assets
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-[var(--space-6)]">
          
          {/* Search */}
          <div className="space-y-[var(--space-3)]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" />
              <Input
                placeholder="Search assets..."
                className="pl-10"
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Categories */}
          <div className="space-y-[var(--space-3)]">
            <label className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">
              Category
            </label>
            <div className="grid grid-cols-2 gap-[var(--space-2)]">
              {categories.map(({ id, label, icon: Icon }) => (
                <Button
                  key={id}
                  onClick={() => handleCategoryChange(id)}
                  variant={selectedCategory === id ? "default" : "outline"}
                  size="sm"
                  className="h-auto py-[var(--space-2)] flex items-center gap-[var(--space-2)] justify-start"
                >
                  <Icon className="w-3 h-3" />
                  <span className="text-xs">{label}</span>
                </Button>
              ))}
            </div>
          </div>

          {/* Upload */}
          <div className="space-y-[var(--space-3)]">
            <label className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">
              Upload Asset
            </label>
            <Button
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
              className="w-full"
              disabled={uploadLoading}
            >
              {uploadLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Choose File
                </>
              )}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.svg"
              onChange={handleFileSelect}
              className="hidden"
            />
            
            {uploadError && (
              <div className="p-2 bg-[var(--color-danger-50)] border border-[var(--color-danger-200)] rounded-[var(--radius-md)] text-xs">
                <div className="flex items-center gap-2 text-[var(--color-danger-700)]">
                  <AlertCircle className="w-3 h-3" />
                  {uploadError}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Assets Grid */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
            <Image className="w-5 h-5 text-[var(--color-accent-600)]" />
            Assets
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-[var(--color-text-muted)]" />
              <p className="text-small text-[var(--color-text-muted)]">Loading assets...</p>
            </div>
          ) : assets.length === 0 ? (
            <div className="text-center py-8">
              <FolderOpen className="w-8 h-8 mx-auto mb-4 text-[var(--color-text-muted)]" />
              <h3 className="text-body font-[var(--font-weight-semibold)] text-[var(--color-text-primary)] mb-2">
                No assets found
              </h3>
              <p className="text-small text-[var(--color-text-muted)] mb-4">
                Upload your first asset to get started
              </p>
              <Button
                onClick={() => fileInputRef.current?.click()}
                size="sm"
              >
                <Plus className="w-4 h-4 mr-2" />
                Upload Asset
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-[var(--space-3)] max-h-64 overflow-y-auto">
              {assets.map((asset) => (
                <div
                  key={asset.id}
                  className="group relative bg-[var(--color-surface)] rounded-[var(--radius-lg)] p-[var(--space-3)] border border-[var(--color-border)] hover:border-[var(--color-accent-300)] transition-smooth cursor-pointer"
                  onClick={() => addAssetToCanvas(asset)}
                >
                  {/* Asset Preview */}
                  <div className="aspect-square bg-[var(--color-background)] rounded-[var(--radius-md)] mb-[var(--space-2)] flex items-center justify-center overflow-hidden">
                    {asset.thumbnail_url ? (
                      <img
                        src={asset.thumbnail_url}
                        alt={asset.name}
                        className="w-full h-full object-cover"
                      />
                    ) : asset.type === 'color' ? (
                      <div
                        className="w-full h-full rounded-[var(--radius-md)]"
                        style={{ backgroundColor: asset.metadata.color_value }}
                      />
                    ) : (
                      <div className="text-[var(--color-text-muted)]">
                        {getAssetIcon(asset.type)}
                      </div>
                    )}
                  </div>

                  {/* Asset Info */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      {getAssetIcon(asset.type)}
                      <span className="text-xs font-medium text-[var(--color-text-primary)] truncate">
                        {asset.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {formatFileSize(asset.size)}
                      </span>
                      {asset.usage_count > 0 && (
                        <Badge className="text-xs bg-[var(--color-success-100)] text-[var(--color-success-700)]">
                          {asset.usage_count} uses
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Tags */}
                  {asset.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {asset.tags.slice(0, 2).map((tag, index) => (
                        <Badge
                          key={index}
                          className="text-xs bg-[var(--color-accent-50)] text-[var(--color-accent-700)]"
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Action Buttons (show on hover) */}
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                    <Button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteAsset(asset);
                      }}
                      size="sm"
                      variant="destructive"
                      className="h-6 w-6 p-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Usage Tips */}
      <Card className="border-[var(--color-surface-hover)]">
        <CardContent className="p-[var(--space-4)]">
          <div className="text-xs text-[var(--color-text-muted)] space-y-1">
            <div className="font-medium text-[var(--color-text-secondary)]">💡 Asset Tips:</div>
            <div>• Click any asset to add it to your canvas</div>
            <div>• Upload images, SVGs, and brand assets</div>
            <div>• Use tags to organize your assets</div>
            <div>• Assets are automatically optimized for print</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
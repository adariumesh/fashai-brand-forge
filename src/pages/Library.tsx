// MVP Library Page - Beautiful masonry grid with real database integration
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Search, Heart, Download, Eye, Palette, Plus, Trash2, RefreshCw, Upload } from 'lucide-react';
import { cleanupBrokenAssets, getCleanupSummary } from '@/utils/migrateBrokenAssets';
import { toast } from 'sonner';
import { logger } from '@/utils/logger';

interface DatabaseAsset {
  id: string;
  name: string;
  url: string;
  created_at: string;
  metadata: Record<string, unknown> | null;
  tags: string[] | null;
  category: string | null;
  user_id: string;
  status: string;
}

interface PrintifyUploadResult {
  id: string;
  file_name: string;
  height: number;
  width: number;
  size: number;
  preview_url: string;
  upload_time: string;
}

export interface Asset {
  id: string;
  name: string;
  url: string;
  created_at: string;
  metadata: {
    original_prompt?: string;
    generated_by?: string;
    created_from?: string;
    transparent_background?: boolean;
    base64_data?: string;
  };
  tags: string[];
  category: string;
}

const Library = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedAssets, setSelectedAssets] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  // const [isFilterOpen, setIsFilterOpen] = useState(false); // TODO: Implement filter functionality
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  const [isUploadingToPrintify, setIsUploadingToPrintify] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const initAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      setLoading(false);
      if (!session?.user) {
        navigate('/auth');
      }
    };

    void initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        if (!session?.user) {
          navigate('/auth');
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (user) {
      void fetchAssets();
    }
  }, [user, fetchAssets]);

  const fetchAssets = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('assets')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'active')  // Only show active assets (hides deleted/expired)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const dbAssets = data as DatabaseAsset[];

      // Remove duplicates and transform data
      const uniqueAssets = dbAssets.filter((asset, index, self) => 
        index === self.findIndex(a => a.url === asset.url && a.name === asset.name)
      );
      
      const transformedAssets: Asset[] = uniqueAssets.map(asset => ({
        id: asset.id,
        name: asset.name,
        url: asset.url,
        created_at: asset.created_at,
        metadata: (asset.metadata as Asset['metadata']) ?? {},
        tags: asset.tags ?? [],
        category: asset.category ?? 'ai_generated'
      }));

      setAssets(transformedAssets);
    } catch (error) {
      logger.error('Error fetching assets', {
        error: error instanceof Error ? error.message : String(error),
        userId: user?.id
      });
      toast.error('Failed to load design assets');
    }
  }, [user]);

  // Filter assets based on search term
  const filteredAssets = assets.filter(asset => 
    asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    asset.metadata.original_prompt?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Toggle asset selection (prevent selecting broken assets)
  const toggleAssetSelection = (assetId: string) => {
    // Check if this asset has failed to load
    const assetElement = document.querySelector(`[data-asset-id="${assetId}"]`);
    const hasError = assetElement?.querySelector('.error-placeholder');
    
    if (hasError) {
      toast.error('Cannot select expired asset. Please generate a new one.');
      return;
    }
    
    setSelectedAssets(prev => 
      prev.includes(assetId) 
        ? prev.filter(id => id !== assetId)
        : [...prev, assetId]
    );
  };

  // Legacy canvas navigation - removed, using direct Printify integration
  const handleUseInCanvas = () => {
    toast.info('Canvas feature has been replaced with direct Printify integration. Use "Upload to Printify" instead.');
  };

  // Generate more assets
  const handleGenerateMore = () => {
    navigate('/design');
  };

  // Delete selected assets
  const handleDeleteSelected = async () => {
    if (selectedAssets.length === 0) {
      toast.error('Please select assets to delete');
      return;
    }

    try {
      const { error } = await supabase
        .from('assets')
        .update({ status: 'deleted' })
        .in('id', selectedAssets);

      if (error) throw error;

      toast.success(`${selectedAssets.length} assets deleted`);
      setSelectedAssets([]);
      void fetchAssets();
    } catch (error) {
      logger.error('Delete error', {
        error: error instanceof Error ? error.message : String(error),
        userId: user?.id
      });
      toast.error('Failed to delete assets');
    }
  };

  // Download individual asset
  const handleDownloadAsset = (asset_url: string, name: string) => {
    const link = document.createElement('a');
    link.href = asset_url;
    link.download = `promptheos-${name.replace(/[^a-zA-Z0-9]/g, '-').substring(0, 30)}.png`;
    link.click();
    toast.success('Asset downloaded!');
  };

  // Upload selected assets to Printify
  const handleUploadToPrintify = async () => {
    if (selectedAssets.length === 0) {
      toast.error('Please select assets to upload to Printify');
      return;
    }

    setIsUploadingToPrintify(true);
    let uploadedCount = 0;
    let failedCount = 0;

    try {
      toast.loading(`Uploading ${selectedAssets.length} assets to Printify...`);

      for (const assetId of selectedAssets) {
        const asset = assets.find(a => a.id === assetId);
        if (!asset) continue;

        try {
          let base64: string;
          
          // Check if we have base64 data stored in metadata (faster)
          if (asset.metadata.base64_data) {
            logger.info('Using stored base64 for asset', { assetName: asset.name });
            base64 = asset.metadata.base64_data;
          } else {
            logger.info('Fetching image from URL for asset', { assetName: asset.name });
            // Fallback: Fetch image from Supabase Storage URL
            const response = await fetch(asset.url);
            if (!response.ok) {
              throw new Error(`Failed to fetch image: ${response.status}`);
            }
            
            const blob = await response.blob();
            
            // Convert blob to base64 for Printify upload  
            base64 = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
              reader.readAsDataURL(blob);
            });

            logger.info('Image processed for upload', { 
              assetName: asset.name,
              sizeKB: Math.round(blob.size / 1024)
            });
          }

          logger.info('Starting Printify upload', { assetName: asset.name });

          // Upload to Printify via Edge Function
          const fileName = `${asset.name.replace(/[^a-zA-Z0-9]/g, '-')}.png`;
          const payload = { base64Image: base64, fileName };
          
          logger.info('Calling Printify upload Edge Function', {
            assetName: asset.name,
            fileName,
            payloadSizeChars: JSON.stringify(payload).length
          });
          
          const uploadResponse = await fetch('https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/printify-image-upload', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            },
            body: JSON.stringify(payload)
          });

          logger.info('Printify upload response received', {
            assetName: asset.name,
            status: uploadResponse.status,
            statusText: uploadResponse.statusText
          });

          if (!uploadResponse.ok) {
            const errorText = await uploadResponse.text();
            logger.error('Printify upload failed', {
              assetName: asset.name,
              status: uploadResponse.status,
              errorText
            });
            throw new Error(`Upload failed: ${uploadResponse.status} - ${errorText}`);
          }

          const uploadResult = await uploadResponse.json() as PrintifyUploadResult;
          
          // Update asset with Printify image ID
          const { error: updateError } = await supabase
            .from('assets')
            .update({ 
              metadata: { 
                ...asset.metadata, 
                printify_image_id: uploadResult.id,
                uploaded_to_printify: new Date().toISOString()
              }
            })
            .eq('id', assetId);

          if (updateError) {
            logger.error('Failed to update asset metadata', {
              assetName: asset.name,
              error: updateError.message
            });
          }

          uploadedCount++;
          logger.business('Asset uploaded to Printify successfully', { 
            assetName: asset.name,
            printifyId: uploadResult.id
          });
          
        } catch (error) {
          logger.error('Failed to upload asset to Printify', {
            assetName: asset.name,
            error: error instanceof Error ? error.message : String(error),
            assetUrl: asset.url,
            hasBase64: !!asset.metadata.base64_data
          });
          failedCount++;
        }
      }

      toast.dismiss();
      
      if (uploadedCount > 0 && failedCount === 0) {
        toast.success(`Successfully uploaded ${uploadedCount} assets to Printify! Check your Printify dashboard.`);
      } else if (uploadedCount > 0 && failedCount > 0) {
        toast.warning(`Uploaded ${uploadedCount} assets, ${failedCount} failed. Check console for details.`);
      } else {
        toast.error('All uploads failed. Check your network connection and try again.');
      }

      // Refresh assets to show updated metadata
      await fetchAssets();
      setSelectedAssets([]);

    } catch (error) {
      logger.error('Upload to Printify failed', {
        error: error instanceof Error ? error.message : String(error),
        userId: user?.id
      });
      toast.error('Failed to upload to Printify. Check console for details.');
    } finally {
      setIsUploadingToPrintify(false);
    }
  };

  // Clean up broken/expired assets
  const handleCleanupBrokenAssets = async () => {
    if (!user) {
      toast.error('Please login first');
      return;
    }

    setIsCleaningUp(true);
    try {
      const report = await cleanupBrokenAssets(user.id);
      const summary = getCleanupSummary(report);
      
      toast.success(summary);
      
      // Refresh the library to hide expired assets
      if (report.brokenAssets > 0) {
        void fetchAssets();
      }
    } catch (error) {
      logger.error('Cleanup failed', {
        error: error instanceof Error ? error.message : String(error),
        userId: user?.id
      });
      toast.error('Failed to cleanup broken assets');
    } finally {
      setIsCleaningUp(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="w-16 h-16 border-4 border-promptheos-gold border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Header user={user} />
      
      {/* Header */}
      <header className="bg-white sticky top-16 z-10 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">Design Asset Gallery</h1>
              <p className="text-gray-500 text-sm mt-1">
                Select assets to layer on product templates in the canvas editor
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              {selectedAssets.length > 0 && (
                <div className="bg-promptheos-gold/20 text-promptheos-charcoal px-3 py-1.5 rounded-full text-sm font-medium">
                  {selectedAssets.length} asset{selectedAssets.length !== 1 ? 's' : ''} selected
                </div>
              )}
              
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => void handleCleanupBrokenAssets()}
                  variant="outline"
                  size="sm"
                  disabled={isCleaningUp}
                  className="border-orange-300 text-orange-600 hover:bg-orange-50"
                >
                  {isCleaningUp ? (
                    <div className="w-4 h-4 border-2 border-orange-600 border-t-transparent rounded-full animate-spin mr-2" />
                  ) : (
                    <RefreshCw className="w-4 h-4 mr-2" />
                  )}
                  {isCleaningUp ? 'Cleaning...' : 'Fix Broken'}
                </Button>
                
                <Button
                  onClick={handleGenerateMore}
                  size="sm"
                  className="gold-gradient text-promptheos-charcoal font-semibold"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Generate More
                </Button>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex flex-col sm:flex-row gap-3 mt-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search your design assets..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-full focus:ring-2 focus:ring-promptheos-gold focus:border-transparent bg-gray-50 focus:bg-white transition-colors text-sm"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Selection Actions */}
      {selectedAssets.length > 0 && (
        <div className="bg-promptheos-gold/5 border-b border-promptheos-gold/20 sticky top-40 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-promptheos-charcoal">
                {selectedAssets.length} asset{selectedAssets.length !== 1 ? 's' : ''} selected
              </span>
              <div className="flex gap-2">
                <Button
                  onClick={() => void handleUploadToPrintify()}
                  size="sm"
                  disabled={isUploadingToPrintify}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                >
                  {isUploadingToPrintify ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  ) : (
                    <Upload className="w-4 h-4 mr-2" />
                  )}
                  {isUploadingToPrintify ? 'Uploading...' : 'Upload to Printify'}
                </Button>
                <Button
                  onClick={handleUseInCanvas}
                  size="sm"
                  className="gold-gradient text-promptheos-charcoal font-semibold"
                  style={{ opacity: 0.5 }}
                  title="Canvas feature disabled - using Printify integration instead"
                  disabled
                >
                  <Palette className="w-4 h-4 mr-2" />
                  Canvas (Disabled)
                </Button>
                <Button
                  onClick={() => void handleDeleteSelected()}
                  variant="outline"
                  size="sm"
                  className="border-red-300 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Selected
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Results Count */}
        <div className="mb-4">
          <p className="text-gray-500 text-sm">
            {filteredAssets.length} asset{filteredAssets.length !== 1 ? 's' : ''} in your gallery
          </p>
        </div>

        {/* Assets Grid */}
        {filteredAssets.length === 0 ? (
          <Card className="text-center py-16">
            <div className="space-y-4">
              {assets.length === 0 ? (
                <>
                  <div className="w-16 h-16 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto">
                    <Plus className="w-8 h-8 text-promptheos-gold" />
                  </div>
                  <h3 className="text-xl font-semibold text-promptheos-charcoal">
                    No Assets Yet
                  </h3>
                  <p className="text-promptheos-muted-blue max-w-md mx-auto">
                    Generate your first design asset to start building your library. These assets can be layered on product templates in the canvas.
                  </p>
                  <Button
                    onClick={handleGenerateMore}
                    size="lg"
                    className="gold-gradient text-promptheos-charcoal font-semibold"
                  >
                    <Plus className="w-5 h-5 mr-2" />
                    Generate Your First Asset
                  </Button>
                </>
              ) : (
                <>
                  <div className="mx-auto h-16 w-16 text-gray-300">
                    <Search className="h-full w-full" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-700">No assets found</h3>
                  <p className="text-gray-400 text-sm">Try adjusting your search terms.</p>
                </>
              )}
            </div>
          </Card>
        ) : (
          /* Beautiful Pinterest-style Masonry Grid */
          <div className="columns-2 sm:columns-3 lg:columns-4 xl:columns-5 gap-4">
            {filteredAssets.map((asset) => (
              <div
                key={asset.id}
                className="break-inside-avoid mb-4"
              >
                <div 
                  className={`bg-white rounded-2xl overflow-hidden cursor-pointer group transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${
                    selectedAssets.includes(asset.id) ? 'ring-2 ring-promptheos-gold shadow-lg' : 'shadow-sm'
                  }`}
                  data-asset-id={asset.id}
                  onClick={() => toggleAssetSelection(asset.id)}
                >
                  <div className="relative overflow-hidden">
                    <div className="aspect-square bg-gray-100 overflow-hidden relative">
                      <img 
                        src={asset.url} 
                        alt={asset.name}
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500 bg-white"
                        onLoad={(e) => {
                          // Image loaded successfully - hide any error indicators
                          const container = e.currentTarget.parentElement;
                          const errorBadge = container?.querySelector('.error-badge');
                          if (errorBadge) errorBadge.remove();
                        }}
                        onError={(e) => {
                          logger.warn('Image failed to load', { assetUrl: asset.url, assetName: asset.name });
                          const target = e.target as HTMLImageElement;
                          const container = target.parentElement;
                          
                          // Replace with error placeholder
                          target.style.display = 'none';
                          
                          if (container && !container.querySelector('.error-placeholder')) {
                            const placeholder = document.createElement('div');
                            placeholder.className = 'error-placeholder absolute inset-0 flex flex-col items-center justify-center text-gray-400 p-4';
                            placeholder.innerHTML = `
                              <div class="text-3xl mb-2">🖼️</div>
                              <div class="text-xs text-center font-medium">Image Unavailable</div>
                              <div class="text-xs text-center text-gray-400 mt-1">URL may have expired</div>
                            `;
                            container.appendChild(placeholder);
                            
                            // Add error badge
                            const badge = document.createElement('div');
                            badge.className = 'error-badge absolute top-2 left-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full';
                            badge.textContent = 'Expired';
                            container.appendChild(badge);
                          }
                        }}
                      />
                      
                      {/* Status Indicators */}
                      <div className="absolute top-3 left-3 flex flex-col gap-1">
                        {asset.metadata.printify_image_id && (
                          <div className="bg-blue-600 text-white rounded-full p-1.5" title="Uploaded to Printify">
                            <Upload className="h-3 w-3" />
                          </div>
                        )}
                        {asset.metadata.base64_data && (
                          <div className="bg-green-600 text-white rounded-full p-1.5" title="Fast Upload Ready (Base64 Stored)">
                            <span className="text-xs font-bold">⚡</span>
                          </div>
                        )}
                      </div>
                      
                      {/* Selection Indicator */}
                      {selectedAssets.includes(asset.id) && (
                        <div className="absolute top-3 right-3 bg-promptheos-gold text-promptheos-charcoal rounded-full p-1.5">
                          <Heart className="h-3 w-3 fill-current" />
                        </div>
                      )}
                      
                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-end">
                        <div className="w-full p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <div className="flex items-center justify-between">
                            <div className="flex gap-2">
                              <button 
                                className="bg-white bg-opacity-90 backdrop-blur-sm p-2 rounded-full hover:bg-opacity-100 transition-colors"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  window.open(asset.url, '_blank');
                                }}
                              >
                                <Eye className="h-4 w-4 text-gray-700" />
                              </button>
                              <button 
                                className="bg-white bg-opacity-90 backdrop-blur-sm p-2 rounded-full hover:bg-opacity-100 transition-colors"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownloadAsset(asset.url, asset.name);
                                }}
                              >
                                <Download className="h-4 w-4 text-gray-700" />
                              </button>
                            </div>
                            <button className="bg-promptheos-gold text-promptheos-charcoal p-2 rounded-full hover:bg-promptheos-gold/80 transition-colors">
                              <Heart className={`h-4 w-4 ${selectedAssets.includes(asset.id) ? 'fill-current' : ''}`} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-3">
                    <div className="mb-2">
                      <h3 className="font-medium text-gray-900 text-sm leading-tight line-clamp-2 group-hover:text-promptheos-gold transition-colors">
                        {asset.name}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                      <div className="flex items-center gap-1">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-promptheos-gold/10 text-promptheos-charcoal">
                          {asset.category}
                        </span>
                        {asset.metadata.printify_image_id && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-blue-100 text-blue-700">
                            ✓ Printify
                          </span>
                        )}
                        {asset.metadata.base64_data && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-700">
                            ⚡ Fast
                          </span>
                        )}
                      </div>
                      <span className="text-gray-400">
                        {new Date(asset.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Instructions */}
        {filteredAssets.length > 0 && (
          <Card className="mt-8 bg-blue-50 border-blue-200">
            <div className="p-4 text-center">
              <p className="text-sm text-blue-800">
                💡 <strong>How to use:</strong> Select one or more assets, then click "Use in Canvas" to layer them on product templates. 
                Click the eye icon to preview or download icon to save assets locally.
              </p>
            </div>
          </Card>
        )}
      </main>
    </div>
  );
};

export default Library;
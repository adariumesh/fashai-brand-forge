// Library Thumbnail Overlay - Show assets without redirecting
import React, { useState, useEffect } from 'react';
import { X, Search, Image as ImageIcon, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCanvas } from '@/contexts/CanvasContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Asset {
  id: string;
  name: string;
  url: string;
  metadata: {
    original_prompt?: string;
  };
}

interface LibraryThumbnailOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string | null;
}

export const LibraryThumbnailOverlay: React.FC<LibraryThumbnailOverlayProps> = ({
  isOpen,
  onClose,
  userId
}) => {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const { addImageLayer, canvasState } = useCanvas();

  useEffect(() => {
    if (isOpen && userId) {
      fetchAssets();
    }
  }, [isOpen, userId]);

  const fetchAssets = async () => {
    if (!userId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('assets')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      const transformedAssets: Asset[] = data.map(asset => ({
        id: asset.id,
        name: asset.name,
        url: asset.url,
        metadata: asset.metadata || {}
      }));

      setAssets(transformedAssets);
    } catch (error) {
      console.error('Error fetching assets:', error);
      toast.error('Failed to load library assets');
    } finally {
      setLoading(false);
    }
  };

  const filteredAssets = assets.filter(asset => 
    asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    asset.metadata.original_prompt?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddAsset = (asset: Asset) => {
    const printCenterX = canvasState.currentProduct.printAreaBounds.x + canvasState.currentProduct.printAreaBounds.width / 2;
    const printCenterY = canvasState.currentProduct.printAreaBounds.y + canvasState.currentProduct.printAreaBounds.height / 2;
    
    const layerName = asset.metadata.original_prompt 
      ? `Asset: ${asset.metadata.original_prompt.substring(0, 20)}...`
      : asset.name;
    
    addImageLayer(asset.url, printCenterX - 40, printCenterY - 40, layerName);
    toast.success(`Added "${asset.name}" to canvas`);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Your Design Library</h2>
            <p className="text-sm text-gray-500">Click an asset to add it to your canvas</p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Search */}
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search your assets..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Assets Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filteredAssets.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <ImageIcon className="w-16 h-16 text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-600 mb-2">
                {assets.length === 0 ? 'No assets yet' : 'No matching assets'}
              </h3>
              <p className="text-gray-400 mb-4">
                {assets.length === 0 
                  ? 'Generate some designs to build your library' 
                  : 'Try adjusting your search terms'
                }
              </p>
              {assets.length === 0 && (
                <Button 
                  onClick={onClose} 
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Generate Assets
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {filteredAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="group cursor-pointer bg-gray-50 rounded-lg overflow-hidden hover:shadow-lg transition-all duration-200 hover:-translate-y-1"
                  onClick={() => handleAddAsset(asset)}
                >
                  <div className="aspect-square bg-white flex items-center justify-center p-2">
                    <img
                      src={asset.url}
                      alt={asset.name}
                      className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-200"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHZpZXdCb3g9IjAgMCA2NCA2NCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0yMCAyMEw0NCA0NE0yMCA0NEw0NCAyMCIgc3Ryb2tlPSIjOUI5QkExIiBzdHJva2Utd2lkdGg9IjIiLz4KPC9zdmc+';
                      }}
                    />
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-medium text-gray-900 truncate">
                      {asset.name}
                    </p>
                    {asset.metadata.original_prompt && (
                      <p className="text-xs text-gray-500 truncate">
                        {asset.metadata.original_prompt}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-gray-50">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>{filteredAssets.length} asset{filteredAssets.length !== 1 ? 's' : ''} shown</span>
            <span>💡 Tip: Double-click text to edit</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LibraryThumbnailOverlay;
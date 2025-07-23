// Auto-load selected assets from library into canvas layers
import { useEffect } from 'react';
import { useCanvas } from '@/contexts/CanvasContext';
import { toast } from 'sonner';

interface SelectedAsset {
  id: string;
  prompt: string;
  asset_url: string;
}

interface AutoLoadAssetsProps {
  selectedAssets: SelectedAsset[];
}

export const AutoLoadAssets: React.FC<AutoLoadAssetsProps> = ({ selectedAssets }) => {
  const { addImageLayer, canvasState } = useCanvas();

  useEffect(() => {
    // Only auto-load if we have selected assets and no existing layers
    if (selectedAssets.length > 0 && canvasState.layers.length === 0) {
      console.log('🎨 Auto-loading assets into canvas:', selectedAssets.length);
      
      selectedAssets.forEach((asset, index) => {
        // Stagger the positioning so layers don't overlap
        const offsetX = index * 20;
        const offsetY = index * 20;
        const centerX = canvasState.currentProduct.printAreaBounds.x + 50 + offsetX;
        const centerY = canvasState.currentProduct.printAreaBounds.y + 50 + offsetY;
        
        // Create image layer with descriptive name
        const layerName = asset.prompt ? `Asset: ${asset.prompt.substring(0, 20)}...` : `Gallery Asset ${index + 1}`;
        addImageLayer(asset.asset_url, centerX, centerY, layerName);
        
        console.log(`✅ Loaded asset ${index + 1}: ${asset.prompt}`);
      });
      
      toast.success(`Loaded ${selectedAssets.length} asset${selectedAssets.length > 1 ? 's' : ''} into canvas`);
    }
  }, [selectedAssets, addImageLayer, canvasState.layers.length, canvasState.currentProduct.printAreaBounds]);

  // This component doesn't render anything
  return null;
};

export default AutoLoadAssets;
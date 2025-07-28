// Dynamic Product Canvas - Integrates ProductCanvasController with KonvaCanvas
import React, { useState, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Package, 
  Image as ImageIcon,
  Type,
  Download,
  Settings,
  Eye,
  EyeOff
} from 'lucide-react';
import { toast } from 'sonner';
import { CanvasLayer } from '@/contexts/CanvasContext';
import { KonvaCanvas } from './KonvaCanvas';
import { ProductCanvasController, ProductCanvasData, PrintArea } from './ProductCanvasController';

interface DynamicProductCanvasProps {
  selectedProduct: any;
  canvasWidth?: number;
  canvasHeight?: number;
  className?: string;
  onExport?: (dataUrl: string) => void;
}

export const DynamicProductCanvas = ({ 
  selectedProduct,
  canvasWidth = 400,
  canvasHeight = 500,
  className = "",
  onExport
}: DynamicProductCanvasProps) => {
  const [canvasData, setCanvasData] = useState<ProductCanvasData | null>(null);
  const [elements, setElements] = useState<CanvasLayer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showMockup, setShowMockup] = useState(true);
  const [showPrintBounds, setShowPrintBounds] = useState(true);
  const canvasRef = useRef<any>(null);

  // Handle canvas configuration changes from ProductCanvasController
  const handleCanvasChange = useCallback((newCanvasData: ProductCanvasData) => {
    setCanvasData(newCanvasData);
    
    // Clear selection when switching surfaces
    setSelectedId(null);
    
    // Optionally clear elements when switching products (not surfaces)
    // This preserves designs when switching between front/back of same product
    const isProductChange = canvasData?.productId !== newCanvasData.productId;
    if (isProductChange) {
      setElements([]);
    }
  }, [canvasData]);

  // Get current print area based on active surface
  const getCurrentPrintArea = useCallback((): PrintArea | null => {
    if (!canvasData) return null;
    
    const activeArea = canvasData.printAreas.find(area => area.position === canvasData.activeSurface);
    if (!activeArea) return null;

    // Convert from Printify coordinates (0-1) to canvas pixels
    return {
      x: activeArea.coordinates.x * canvasWidth,
      y: activeArea.coordinates.y * canvasHeight,
      width: activeArea.coordinates.width,
      height: activeArea.coordinates.height
    };
  }, [canvasData, canvasWidth, canvasHeight]);

  // Get current mockup image
  const getCurrentMockupImage = useCallback((): string | null => {
    if (!canvasData?.mockupImages || !showMockup) return null;
    
    // Try to find mockup for active surface
    const surfaceImage = canvasData.mockupImages.find(img => 
      img.position === canvasData.activeSurface
    );
    if (surfaceImage) return surfaceImage.src;
    
    // Fallback to default image
    const defaultImage = canvasData.mockupImages.find(img => img.is_default);
    if (defaultImage) return defaultImage.src;
    
    // Final fallback to first image
    return canvasData.mockupImages[0]?.src || null;
  }, [canvasData, showMockup]);

  // Canvas element handlers
  const handleElementChange = useCallback((id: string, changes: Partial<CanvasLayer>) => {
    setElements(prev => prev.map(element => 
      element.id === id ? { ...element, ...changes } : element
    ));
  }, []);

  const handleElementDelete = useCallback((id: string) => {
    setElements(prev => prev.filter(element => element.id !== id));
    setSelectedId(null);
    toast.success('Element deleted');
  }, []);

  // Add new elements
  const addImage = useCallback(() => {
    const printArea = getCurrentPrintArea();
    if (!printArea) {
      toast.error('Please select a product first');
      return;
    }

    const newElement: CanvasLayer = {
      id: `image-${Date.now()}`,
      type: 'image',
      x: printArea.x + printArea.width / 4,
      y: printArea.y + printArea.height / 4,
      width: printArea.width / 2,
      height: printArea.height / 2,
      rotation: 0,
      visible: true,
      locked: false,
      opacity: 1,
      zIndex: elements.length,
      imageUrl: '/mockups/default-product.png' // Placeholder
    };

    setElements(prev => [...prev, newElement]);
    setSelectedId(newElement.id);
    toast.success('Image added to canvas');
  }, [elements.length, getCurrentPrintArea]);

  const addText = useCallback(() => {
    const printArea = getCurrentPrintArea();
    if (!printArea) {
      toast.error('Please select a product first');
      return;
    }

    const newElement: CanvasLayer = {
      id: `text-${Date.now()}`,
      type: 'text',
      x: printArea.x + printArea.width / 3,
      y: printArea.y + printArea.height / 3,
      width: printArea.width / 3,
      height: 40,
      rotation: 0,
      visible: true,
      locked: false,
      opacity: 1,
      zIndex: elements.length,
      text: 'Sample Text',
      fontSize: 24,
      fontFamily: 'Arial',
      fill: '#000000'
    };

    setElements(prev => [...prev, newElement]);
    setSelectedId(newElement.id);
    toast.success('Text added to canvas');
  }, [elements.length, getCurrentPrintArea]);

  // Export canvas
  const exportCanvas = useCallback(() => {
    if (!canvasRef.current) return;
    
    try {
      const dataUrl = canvasRef.current.toDataURL();
      onExport?.(dataUrl);
      
      // Create download link
      const link = document.createElement('a');
      link.download = `${canvasData?.productTitle || 'design'}-${canvasData?.activeSurface || 'front'}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('Design exported successfully');
    } catch (error) {
      toast.error('Failed to export design');
      console.error('Export error:', error);
    }
  }, [canvasData, onExport]);

  const currentPrintArea = getCurrentPrintArea();
  const currentMockupImage = getCurrentMockupImage();

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Product Canvas Controller */}
      <ProductCanvasController
        selectedProduct={selectedProduct}
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
        onCanvasChange={handleCanvasChange}
      />

      {/* Canvas Controls */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-medium text-gray-900">Canvas Tools</h3>
          
          <div className="flex items-center gap-2">
            {/* View Options */}
            <Button
              variant={showMockup ? 'default' : 'outline'}
              size="sm"
              onClick={() => setShowMockup(!showMockup)}
              className="p-2"
              title="Toggle mockup background"
            >
              {showMockup ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </Button>
            
            <Button
              variant={showPrintBounds ? 'default' : 'outline'}
              size="sm"
              onClick={() => setShowPrintBounds(!showPrintBounds)}
              className="p-2"
              title="Toggle print area bounds"
            >
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Tool Buttons */}
        <div className="flex gap-2 mb-4">
          <Button
            variant="outline"
            size="sm"
            onClick={addImage}
            disabled={!currentPrintArea}
            className="flex items-center gap-2"
          >
            <ImageIcon className="w-4 h-4" />
            Add Image
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={addText}
            disabled={!currentPrintArea}
            className="flex items-center gap-2"
          >
            <Type className="w-4 h-4" />
            Add Text
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={exportCanvas}
            disabled={!canvasData}
            className="flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export
          </Button>
        </div>

        {/* Canvas Stats */}
        <div className="flex items-center gap-4 text-sm text-gray-600">
          <span>{elements.length} element{elements.length !== 1 ? 's' : ''}</span>
          {selectedId && <Badge variant="secondary">Element selected</Badge>}
          {canvasData && (
            <Badge variant="outline">
              {canvasData.activeSurface} surface
            </Badge>
          )}
        </div>
      </Card>

      {/* Canvas */}
      <Card className="p-4">
        {currentPrintArea ? (
          <div className="bg-gray-50 rounded-lg p-4">
            <KonvaCanvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              printArea={currentPrintArea}
              elements={elements}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onElementChange={handleElementChange}
              onElementDelete={handleElementDelete}
              mockupImageUrl={currentMockupImage || undefined}
              surfaceName={canvasData?.activeSurface || 'front'}
              showPrintAreaBounds={showPrintBounds}
              productTitle={canvasData?.productTitle}
            />
          </div>
        ) : (
          <div className="flex items-center justify-center h-96 bg-gray-50 rounded-lg">
            <div className="text-center text-gray-500">
              <Package className="w-12 h-12 mx-auto mb-4" />
              <p className="text-lg font-medium">Select a Product</p>
              <p className="text-sm">Choose a product from the catalog to start designing</p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default DynamicProductCanvas;
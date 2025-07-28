// Product Canvas Controller - Dynamically switches canvas based on selected product
import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Package, 
  Layers, 
  RefreshCw,
  Eye,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { toast } from 'sonner';

interface PrintAreaCoordinates {
  x: number;        // 0-1 coordinate system (0.5 = center)
  y: number;        // 0-1 coordinate system (0.5 = center)
  width: number;    // Pixel width of print area
  height: number;   // Pixel height of print area
  scale: number;    // Default scale factor
}

interface PrintArea {
  position: string;           // 'front', 'back', 'sleeve', 'label', etc.
  variant_ids: number[];      // Which variants support this print area
  coordinates: PrintAreaCoordinates;
  type: string;              // 'image', 'text', etc.
  source: string;            // Where the data came from
}

interface ProductCanvasData {
  productId: string;
  productTitle: string;
  printAreas: PrintArea[];
  mockupImages: Array<{
    src: string;
    position: string;
    is_default: boolean;
  }>;
  activeSurface: string;
  canvasWidth: number;
  canvasHeight: number;
}

interface ProductCanvasControllerProps {
  selectedProduct: any;
  canvasWidth?: number;
  canvasHeight?: number;
  onCanvasChange: (canvasData: ProductCanvasData) => void;
  className?: string;
}

export const ProductCanvasController = ({ 
  selectedProduct, 
  canvasWidth = 400,
  canvasHeight = 500,
  onCanvasChange,
  className = ""
}: ProductCanvasControllerProps) => {
  const [canvasData, setCanvasData] = useState<ProductCanvasData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSurface, setActiveSurface] = useState<string>('front');

  // Fetch product-specific print areas from our enhanced catalog API
  const fetchProductPrintAreas = useCallback(async (product: any): Promise<PrintArea[]> => {
    if (!product?.print_areas || !Array.isArray(product.print_areas)) {
      // Fallback: create default front print area
      return [{
        position: 'front',
        variant_ids: [],
        coordinates: {
          x: 0.5,
          y: 0.5,
          width: Math.min(canvasWidth * 0.8, 300),
          height: Math.min(canvasHeight * 0.6, 350),
          scale: 1.0
        },
        type: 'image',
        source: 'default_fallback'
      }];
    }

    return product.print_areas;
  }, [canvasWidth, canvasHeight]);

  // Convert Printify coordinates (0-1) to canvas pixels
  const convertCoordinates = useCallback((coordinates: PrintAreaCoordinates) => {
    return {
      x: coordinates.x * canvasWidth,
      y: coordinates.y * canvasHeight,
      width: coordinates.width,
      height: coordinates.height,
      scale: coordinates.scale
    };
  }, [canvasWidth, canvasHeight]);

  // Update canvas data when product changes
  useEffect(() => {
    if (selectedProduct) {
      updateCanvasForProduct(selectedProduct);
    }
  }, [selectedProduct, canvasWidth, canvasHeight]);

  // Update canvas data when active surface changes
  useEffect(() => {
    if (canvasData) {
      const updatedData = {
        ...canvasData,
        activeSurface
      };
      setCanvasData(updatedData);
      onCanvasChange(updatedData);
    }
  }, [activeSurface]);

  const updateCanvasForProduct = async (product: any) => {
    setLoading(true);
    setError(null);

    try {
      // Fetch print areas for this product
      const printAreas = await fetchProductPrintAreas(product);
      
      // Get available surfaces
      const surfaces = [...new Set(printAreas.map(area => area.position))];
      const defaultSurface = surfaces.includes('front') ? 'front' : surfaces[0];
      
      // Create canvas data
      const newCanvasData: ProductCanvasData = {
        productId: product.id,
        productTitle: product.title,
        printAreas,
        mockupImages: product.images || [],
        activeSurface: defaultSurface,
        canvasWidth,
        canvasHeight
      };

      setCanvasData(newCanvasData);
      setActiveSurface(defaultSurface);
      onCanvasChange(newCanvasData);

      toast.success(`Canvas updated for ${product.title}`);
      
    } catch (err) {
      const errorMessage = `Failed to load canvas data: ${err instanceof Error ? err.message : 'Unknown error'}`;
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSurfaceChange = (surface: string) => {
    setActiveSurface(surface);
  };

  const getCurrentPrintArea = (): PrintArea | null => {
    if (!canvasData) return null;
    return canvasData.printAreas.find(area => area.position === activeSurface) || null;
  };

  const getCurrentMockupImage = (): string | null => {
    if (!canvasData?.mockupImages) return null;
    
    // Try to find mockup for active surface
    const surfaceImage = canvasData.mockupImages.find(img => img.position === activeSurface);
    if (surfaceImage) return surfaceImage.src;
    
    // Fallback to default image
    const defaultImage = canvasData.mockupImages.find(img => img.is_default);
    if (defaultImage) return defaultImage.src;
    
    // Final fallback to first image
    return canvasData.mockupImages[0]?.src || null;
  };

  const refreshCanvas = () => {
    if (selectedProduct) {
      updateCanvasForProduct(selectedProduct);
    }
  };

  if (!selectedProduct) {
    return (
      <Card className={`p-4 ${className}`}>
        <div className="text-center text-gray-500">
          <Package className="w-8 h-8 mx-auto mb-2" />
          <p className="text-sm">Select a product to configure canvas</p>
        </div>
      </Card>
    );
  }

  const currentPrintArea = getCurrentPrintArea();
  const currentCoordinates = currentPrintArea ? convertCoordinates(currentPrintArea.coordinates) : null;
  const availableSurfaces = canvasData?.printAreas.map(area => area.position) || [];

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Product Info */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Package className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="font-medium text-gray-900">{selectedProduct.title}</h3>
              <p className="text-sm text-gray-600">
                {availableSurfaces.length} print surface{availableSurfaces.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={refreshCanvas}
            disabled={loading}
            className="p-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </Card>

      {/* Surface Switcher */}
      {availableSurfaces.length > 1 && (
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Layers className="w-4 h-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-900">Print Surfaces</span>
          </div>
          
          <div className="flex flex-wrap gap-2">
            {availableSurfaces.map((surface) => (
              <Button
                key={surface}
                variant={activeSurface === surface ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleSurfaceChange(surface)}
                className="capitalize"
              >
                {surface}
              </Button>
            ))}
          </div>
        </Card>
      )}

      {/* Canvas Info */}
      {currentPrintArea && currentCoordinates && (
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Eye className="w-4 h-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-900">
              {activeSurface.charAt(0).toUpperCase() + activeSurface.slice(1)} Print Area
            </span>
          </div>
          
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Position:</span>
              <div className="font-mono text-xs mt-1">
                x: {currentCoordinates.x.toFixed(0)}px<br/>
                y: {currentCoordinates.y.toFixed(0)}px
              </div>
            </div>
            <div>
              <span className="text-gray-600">Dimensions:</span>
              <div className="font-mono text-xs mt-1">
                {currentCoordinates.width.toFixed(0)} × {currentCoordinates.height.toFixed(0)}px
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2 mt-3">
            <Badge variant="secondary" className="text-xs">
              {currentPrintArea.source.replace('_', ' ')}
            </Badge>
            <Badge variant={currentPrintArea.variant_ids.length > 0 ? 'default' : 'outline'} className="text-xs">
              {currentPrintArea.variant_ids.length} variant{currentPrintArea.variant_ids.length !== 1 ? 's' : ''}
            </Badge>
          </div>
        </Card>
      )}

      {/* Error Display */}
      {error && (
        <Card className="p-4 border-red-200 bg-red-50">
          <div className="flex items-center gap-2 text-red-800">
            <AlertCircle className="w-4 h-4" />
            <span className="text-sm font-medium">Canvas Error</span>
          </div>
          <p className="text-sm text-red-700 mt-1">{error}</p>
        </Card>
      )}

      {/* Loading State */}
      {loading && (
        <Card className="p-4 border-blue-200 bg-blue-50">
          <div className="flex items-center gap-2 text-blue-800">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span className="text-sm font-medium">Updating canvas...</span>
          </div>
        </Card>
      )}

      {/* Success State */}
      {canvasData && !loading && !error && (
        <Card className="p-4 border-green-200 bg-green-50">
          <div className="flex items-center gap-2 text-green-800">
            <CheckCircle className="w-4 h-4" />
            <span className="text-sm font-medium">Canvas ready</span>
          </div>
          <p className="text-sm text-green-700 mt-1">
            {activeSurface.charAt(0).toUpperCase() + activeSurface.slice(1)} surface active
          </p>
        </Card>
      )}
    </div>
  );
};

export default ProductCanvasController;

// Export types for use in other components
export type { ProductCanvasData, PrintArea, PrintAreaCoordinates };
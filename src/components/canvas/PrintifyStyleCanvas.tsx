import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  Download, 
  Plus, 
  Type, 
  Upload, 
  Zap,
  Move3D,
  RotateCcw,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Layers,
  Settings
} from 'lucide-react';

interface PrintifyProduct {
  id: string;
  title: string;
  brand: string;
  model: string;
  images: Array<{
    src: string;
    variant_ids: number[];
    position: string;
    is_default: boolean;
  }>;
  variants: Array<{
    id: number;
    title: string;
    options: Record<string, string>;
    price: number;
    is_enabled: boolean;
  }>;
  print_areas: Array<{
    variant_ids: number[];
    placeholders: Array<{
      position: string;
      images: Array<{
        name: string;
        type: string;
        height: number;
        width: number;
        x: number;
        y: number;
        scale: number;
        angle: number;
      }>;
    }>;
  }>;
  description: string;
  tags: string[];
  options: Array<{
    name: string;
    type: string;
    values: Array<{
      id: number;
      title: string;
      colors?: string[];
    }>;
  }>;
}

interface CanvasLayer {
  id: string;
  type: 'text' | 'image';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  visible: boolean;
  zIndex: number;
  text?: string;
  fontSize?: number;
  fontColor?: string;
  fontFamily?: string;
  imageUrl?: string;
}

interface PrintifyStyleCanvasProps {
  onExport?: (imageUrl: string) => void;
  onDesignChange?: (designData: any) => void;
  initialDesign?: any;
}

export const PrintifyStyleCanvas: React.FC<PrintifyStyleCanvasProps> = ({
  onExport,
  onDesignChange,
  initialDesign
}) => {
  // Product and canvas state
  const [products, setProducts] = useState<PrintifyProduct[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<PrintifyProduct | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<number | null>(null);
  const [selectedSide, setSelectedSide] = useState<'front' | 'back'>('front');
  const [loading, setLoading] = useState(true);
  
  // Canvas and layers
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [layers, setLayers] = useState<CanvasLayer[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [canvasSize, setCanvasSize] = useState({ width: 400, height: 400 });
  
  // UI state
  const [showLayerPanel, setShowLayerPanel] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  // Load products on mount
  useEffect(() => {
    const loadProducts = async () => {
      try {
        const response = await fetch('/api/printify/products');
        if (response.ok) {
          const data = await response.json();
          setProducts(data.data || []);
          // Auto-select first product if available
          if (data.data && data.data.length > 0) {
            const firstProduct = data.data[0];
            setSelectedProduct(firstProduct);
            if (firstProduct.variants && firstProduct.variants.length > 0) {
              setSelectedVariant(firstProduct.variants[0].id);
            }
          }
        }
        setLoading(false);
      } catch (error) {
        console.error('Failed to load products:', error);
        setLoading(false);
        toast.error('Failed to load products');
      }
    };
    
    loadProducts();
  }, []);

  // Load initial design if provided
  useEffect(() => {
    if (initialDesign && initialDesign.layers) {
      setLayers(initialDesign.layers);
      if (initialDesign.selectedProduct) {
        const product = products.find(p => p.id === initialDesign.selectedProduct);
        if (product) {
          setSelectedProduct(product);
        }
      }
    }
  }, [initialDesign, products]);

  // Canvas drawing and interaction
  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !selectedProduct) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw product mockup background
    const productImage = selectedProduct.images?.find(img => 
      img.position === selectedSide && img.is_default
    );
    
    if (productImage) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // Draw layers on top
        drawLayers(ctx);
      };
      img.src = productImage.src;
    } else {
      // Draw layers without background
      drawLayers(ctx);
    }
  }, [selectedProduct, selectedSide, layers, zoom]);

  const drawLayers = (ctx: CanvasRenderingContext2D) => {
    // Sort layers by zIndex
    const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);
    
    sortedLayers.forEach(layer => {
      if (!layer.visible) return;
      
      ctx.save();
      
      // Apply transformations
      ctx.translate(layer.x + layer.width / 2, layer.y + layer.height / 2);
      ctx.rotate((layer.rotation * Math.PI) / 180);
      ctx.scale(zoom, zoom);
      
      if (layer.type === 'text' && layer.text) {
        // Draw text layer
        ctx.font = `${layer.fontSize || 24}px ${layer.fontFamily || 'Arial'}`;
        ctx.fillStyle = layer.fontColor || '#000000';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(layer.text, 0, 0);
        
        // Draw selection outline if selected
        if (layer.id === selectedLayerId) {
          ctx.strokeStyle = '#3b82f6';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          const textMetrics = ctx.measureText(layer.text);
          ctx.strokeRect(
            -textMetrics.width / 2 - 5,
            -(layer.fontSize || 24) / 2 - 5,
            textMetrics.width + 10,
            (layer.fontSize || 24) + 10
          );
        }
      } else if (layer.type === 'image' && layer.imageUrl) {
        // Draw image layer
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          ctx.drawImage(img, -layer.width / 2, -layer.height / 2, layer.width, layer.height);
          
          // Draw selection outline if selected
          if (layer.id === selectedLayerId) {
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(-layer.width / 2 - 2, -layer.height / 2 - 2, layer.width + 4, layer.height + 4);
          }
        };
        img.src = layer.imageUrl;
      }
      
      ctx.restore();
    });
  };

  // Redraw canvas when dependencies change
  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  // Layer management functions
  const addTextLayer = (text: string = 'New Text') => {
    const newLayer: CanvasLayer = {
      id: `text_${Date.now()}`,
      type: 'text',
      x: canvasSize.width / 2 - 50,
      y: canvasSize.height / 2 - 12,
      width: 100,
      height: 24,
      rotation: 0,
      visible: true,
      zIndex: layers.length,
      text,
      fontSize: 24,
      fontColor: '#000000',
      fontFamily: 'Arial'
    };
    
    setLayers([...layers, newLayer]);
    setSelectedLayerId(newLayer.id);
  };

  const addImageLayer = (imageUrl: string) => {
    const newLayer: CanvasLayer = {
      id: `image_${Date.now()}`,
      type: 'image',
      x: canvasSize.width / 2 - 50,
      y: canvasSize.height / 2 - 50,
      width: 100,
      height: 100,
      rotation: 0,
      visible: true,
      zIndex: layers.length,
      imageUrl
    };
    
    setLayers([...layers, newLayer]);
    setSelectedLayerId(newLayer.id);
  };

  const updateLayer = (layerId: string, updates: Partial<CanvasLayer>) => {
    setLayers(layers.map(layer => 
      layer.id === layerId ? { ...layer, ...updates } : layer
    ));
  };

  const deleteLayer = (layerId: string) => {
    setLayers(layers.filter(layer => layer.id !== layerId));
    if (selectedLayerId === layerId) {
      setSelectedLayerId(null);
    }
  };

  const toggleLayerVisibility = (layerId: string) => {
    updateLayer(layerId, { 
      visible: !layers.find(layer => layer.id === layerId)?.visible 
    });
  };

  const duplicateLayer = (layerId: string) => {
    const layer = layers.find(l => l.id === layerId);
    if (layer) {
      const newLayer = {
        ...layer,
        id: `${layer.type}_${Date.now()}`,
        x: layer.x + 20,
        y: layer.y + 20,
        zIndex: layers.length
      };
      setLayers([...layers, newLayer]);
    }
  };

  // Canvas interaction handlers
  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // Find clicked layer (reverse order to check top layers first)
    const clickedLayer = [...layers]
      .reverse()
      .find(layer => {
        return layer.visible &&
               x >= layer.x && x <= layer.x + layer.width &&
               y >= layer.y && y <= layer.y + layer.height;
      });
    
    if (clickedLayer) {
      setSelectedLayerId(clickedLayer.id);
    } else {
      setSelectedLayerId(null);
    }
  };

  // Export functionality
  const handleExport = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    try {
      const dataURL = canvas.toDataURL('image/png', 1.0);
      onExport?.(dataURL);
      toast.success('Design exported successfully!');
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Failed to export design');
    }
  };

  // Notify parent of design changes
  useEffect(() => {
    if (onDesignChange) {
      onDesignChange({
        layers,
        selectedProduct: selectedProduct?.id,
        selectedVariant,
        selectedSide,
        timestamp: Date.now()
      });
    }
  }, [layers, selectedProduct?.id, selectedVariant, selectedSide, onDesignChange]);

  const selectedLayer = layers.find(layer => layer.id === selectedLayerId);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Top toolbar */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold">Printify Canvas Editor</h2>
            {selectedProduct && (
              <Badge variant="outline">
                {selectedProduct.title}
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowLayerPanel(!showLayerPanel)}
            >
              <Layers className="w-4 h-4 mr-2" />
              Layers
            </Button>
            <Button onClick={handleExport} size="sm">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main canvas area */}
        <div className="flex-1 p-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center justify-center">
              <canvas
                ref={canvasRef}
                width={canvasSize.width}
                height={canvasSize.height}
                className="border border-gray-300 rounded cursor-pointer"
                onClick={handleCanvasClick}
                style={{ maxWidth: '100%', height: 'auto' }}
              />
            </div>
            
            {/* Canvas controls */}
            <div className="mt-4 flex items-center justify-center gap-4">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setZoom(Math.max(0.25, zoom - 0.25))}
                >
                  -
                </Button>
                <span className="text-sm font-medium w-16 text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setZoom(Math.min(4, zoom + 0.25))}
                >
                  +
                </Button>
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => addTextLayer()}
              >
                <Type className="w-4 h-4 mr-2" />
                Add Text
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const input = document.createElement('input');
                  input.type = 'file';
                  input.accept = 'image/*';
                  input.onchange = (e) => {
                    const file = (e.target as HTMLInputElement).files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (e) => {
                        const result = e.target?.result as string;
                        if (result) {
                          addImageLayer(result);
                        }
                      };
                      reader.readAsDataURL(file);
                    }
                  };
                  input.click();
                }}
              >
                <Upload className="w-4 h-4 mr-2" />
                Add Image
              </Button>
            </div>
          </div>
        </div>

        {/* Layer panel */}
        {showLayerPanel && (
          <div className="w-80 bg-white border-l border-gray-200 p-4">
            <h3 className="text-lg font-semibold mb-4">Layers</h3>
            
            <div className="space-y-2 mb-4">
              {layers.map((layer) => (
                <div
                  key={layer.id}
                  className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                    layer.id === selectedLayerId
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setSelectedLayerId(layer.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {layer.type === 'text' ? (
                        <Type className="w-4 h-4" />
                      ) : (
                        <div className="w-4 h-4 bg-gray-300 rounded"></div>
                      )}
                      <span className="text-sm font-medium">
                        {layer.type === 'text' ? layer.text : 'Image'}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLayerVisibility(layer.id);
                        }}
                      >
                        {layer.visible ? (
                          <Eye className="w-3 h-3" />
                        ) : (
                          <EyeOff className="w-3 h-3" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateLayer(layer.id);
                        }}
                      >
                        <Copy className="w-3 h-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteLayer(layer.id);
                        }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Layer properties */}
            {selectedLayer && (
              <div className="space-y-4">
                <h4 className="font-medium">Layer Properties</h4>
                
                {selectedLayer.type === 'text' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">Text</label>
                      <Input
                        value={selectedLayer.text || ''}
                        onChange={(e) => updateLayer(selectedLayer.id, { text: e.target.value })}
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Font Size</label>
                      <Input
                        type="number"
                        value={selectedLayer.fontSize || 24}
                        onChange={(e) => updateLayer(selectedLayer.id, { fontSize: parseInt(e.target.value) })}
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Color</label>
                      <input
                        type="color"
                        value={selectedLayer.fontColor || '#000000'}
                        onChange={(e) => updateLayer(selectedLayer.id, { fontColor: e.target.value })}
                        className="w-full h-8 border rounded"
                      />
                    </div>
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-sm font-medium mb-1">X</label>
                    <Input
                      type="number"
                      value={selectedLayer.x}
                      onChange={(e) => updateLayer(selectedLayer.id, { x: parseInt(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Y</label>
                    <Input
                      type="number"
                      value={selectedLayer.y}
                      onChange={(e) => updateLayer(selectedLayer.id, { y: parseInt(e.target.value) })}
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Rotation</label>
                  <Input
                    type="number"
                    value={selectedLayer.rotation}
                    onChange={(e) => updateLayer(selectedLayer.id, { rotation: parseInt(e.target.value) })}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PrintifyStyleCanvas;

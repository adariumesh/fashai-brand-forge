
import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { 
  Download, 
  RotateCcw, 
  ZoomIn, 
  ZoomOut,
  Sun,
  Contrast,
  Droplets,
  Eye,
  EyeOff,
  Layers,
  Type,
  Square,
  Circle,
  Undo,
  Redo,
  Save
} from 'lucide-react';
import { toast } from 'sonner';
import { logger } from '@/utils/logger';

interface ImageAdjustments {
  brightness: number;
  contrast: number;
  saturation: number;
}

interface Layer {
  id: string;
  type: 'image' | 'text' | 'shape';
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  zIndex: number;
}

interface Phase1CanvasEditorProps {
  imageUrl: string;
  prompt: string;
  onSave?: (canvasData: string) => void;
  onDownload?: () => void;
}

export const Phase1CanvasEditor = ({ 
  imageUrl, 
  prompt, 
  onSave, 
  onDownload 
}: Phase1CanvasEditorProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [imageAdjustments, setImageAdjustments] = useState<ImageAdjustments>({
    brightness: 1,
    contrast: 1,
    saturation: 1
  });
  const [layers, setLayers] = useState<Layer[]>([]);
  const [selectedLayer, setSelectedLayer] = useState<string | null>(null);
  const [canvasSize] = useState({ width: 800, height: 600 });
  const [isLoading, setIsLoading] = useState(true);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = canvasSize.width;
    canvas.height = canvasSize.height;

    // Load and draw the image
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Apply image adjustments
      ctx.filter = `brightness(${imageAdjustments.brightness}) contrast(${imageAdjustments.contrast}) saturate(${imageAdjustments.saturation})`;
      
      // Calculate scaling to fit image in canvas
      const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
      const scaledWidth = img.width * scale;
      const scaledHeight = img.height * scale;
      const x = (canvas.width - scaledWidth) / 2;
      const y = (canvas.height - scaledHeight) / 2;
      
      // Draw image
      ctx.drawImage(img, x, y, scaledWidth, scaledHeight);
      
      // Reset filter
      ctx.filter = 'none';
      
      // Draw layers
      drawLayers(ctx);
      
      setIsLoading(false);
      saveToHistory();
    };
    
    img.onerror = () => {
      setIsLoading(false);
      toast.error('Failed to load image');
    };
    
    img.src = imageUrl;
  }, [imageUrl, canvasSize, imageAdjustments, layers]);

  const drawLayers = (ctx: CanvasRenderingContext2D) => {
    // Sort layers by zIndex
    const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);
    
    sortedLayers.forEach(layer => {
      if (!layer.visible) return;
      
      ctx.save();
      ctx.globalAlpha = layer.opacity;
      ctx.translate(layer.x + layer.width / 2, layer.y + layer.height / 2);
      ctx.rotate((layer.rotation * Math.PI) / 180);
      ctx.translate(-layer.width / 2, -layer.height / 2);
      
      switch (layer.type) {
        case 'text':
          ctx.fillStyle = '#000';
          ctx.font = '24px Arial';
          ctx.fillText(layer.content, 0, 24);
          break;
        case 'shape':
          ctx.fillStyle = '#ff0000';
          if (layer.content === 'rectangle') {
            ctx.fillRect(0, 0, layer.width, layer.height);
          } else if (layer.content === 'circle') {
            ctx.beginPath();
            ctx.arc(layer.width / 2, layer.height / 2, Math.min(layer.width, layer.height) / 2, 0, 2 * Math.PI);
            ctx.fill();
          }
          break;
      }
      
      ctx.restore();
    });
  };

  const saveToHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const dataURL = canvas.toDataURL();
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(dataURL);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      const dataURL = history[historyIndex - 1];
      if (dataURL) {
        restoreFromHistory(dataURL);
      }
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      const dataURL = history[historyIndex + 1];
      if (dataURL) {
        restoreFromHistory(dataURL);
      }
    }
  };

  const restoreFromHistory = (dataURL: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = dataURL;
  };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 0.1, 3));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 0.1, 0.1));
  };

  const handleReset = () => {
    setZoom(1);
    setImageAdjustments({
      brightness: 1,
      contrast: 1,
      saturation: 1
    });
    setLayers([]);
    setSelectedLayer(null);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    try {
      const link = document.createElement('a');
      link.download = `promptheos-design-${Date.now()}.png`;
      link.href = canvas.toDataURL();
      link.click();
      
      toast.success('Image downloaded successfully!');
      onDownload?.();
    } catch (error) {
      toast.error('Failed to download image');
      logger.error('Download failed:', error as Record<string, unknown>);
    }
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    try {
      const dataURL = canvas.toDataURL();
      onSave?.(dataURL);
      toast.success('Design saved successfully!');
    } catch (error) {
      toast.error('Failed to save design');
      logger.error('Save failed:', error as Record<string, unknown>);
    }
  };

  const addTextLayer = () => {
    const newLayer: Layer = {
      id: `text-${Date.now()}`,
      type: 'text',
      content: 'New Text',
      x: 100,
      y: 100,
      width: 200,
      height: 50,
      rotation: 0,
      opacity: 1,
      visible: true,
      zIndex: layers.length
    };
    
    setLayers(prev => [...prev, newLayer]);
    setSelectedLayer(newLayer.id);
    saveToHistory();
  };

  const addShapeLayer = (shape: 'rectangle' | 'circle') => {
    const newLayer: Layer = {
      id: `${shape}-${Date.now()}`,
      type: 'shape',
      content: shape,
      x: 150,
      y: 150,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      zIndex: layers.length
    };
    
    setLayers(prev => [...prev, newLayer]);
    setSelectedLayer(newLayer.id);
    saveToHistory();
  };

  const toggleLayerVisibility = (layerId: string) => {
    setLayers(prev => prev.map(layer => 
      layer.id === layerId 
        ? { ...layer, visible: !layer.visible }
        : layer
    ));
    saveToHistory();
  };

  const deleteLayer = (layerId: string) => {
    setLayers(prev => prev.filter(layer => layer.id !== layerId));
    if (selectedLayer === layerId) {
      setSelectedLayer(null);
    }
    saveToHistory();
  };

  const handleBrightnessChange = (values: number[]) => {
    const value = values[0];
    if (typeof value === 'number') {
      setImageAdjustments(prev => ({ ...prev, brightness: value }));
    }
  };

  const handleContrastChange = (values: number[]) => {
    const value = values[0];
    if (typeof value === 'number') {
      setImageAdjustments(prev => ({ ...prev, contrast: value }));
    }
  };

  const handleSaturationChange = (values: number[]) => {
    const value = values[0];
    if (typeof value === 'number') {
      setImageAdjustments(prev => ({ ...prev, saturation: value }));
    }
  };

  return (
    <div className="flex h-full bg-gray-50">
      {/* Left Sidebar - Tools */}
      <div className="w-80 bg-white border-r border-gray-200 p-4 overflow-y-auto">
        <div className="space-y-6">
          {/* Canvas Controls */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Canvas Controls</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={handleZoomOut}>
                  <ZoomOut className="w-4 h-4" />
                </Button>
                <Badge variant="outline" className="px-3">
                  {Math.round(zoom * 100)}%
                </Badge>
                <Button size="sm" variant="outline" onClick={handleZoomIn}>
                  <ZoomIn className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="flex gap-2">
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={handleUndo}
                  disabled={historyIndex <= 0}
                >
                  <Undo className="w-4 h-4" />
                </Button>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={handleRedo}
                  disabled={historyIndex >= history.length - 1}
                >
                  <Redo className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="outline" onClick={handleReset}>
                  <RotateCcw className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Image Adjustments */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                Image Adjustments
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Sun className="w-4 h-4" />
                  <span className="text-sm">Brightness</span>
                </div>
                <Slider
                  value={[imageAdjustments.brightness]}
                  onValueChange={handleBrightnessChange}
                  min={0.1}
                  max={2}
                  step={0.1}
                  className="w-full"
                />
                <span className="text-xs text-gray-500">
                  {imageAdjustments.brightness.toFixed(1)}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Contrast className="w-4 h-4" />
                  <span className="text-sm">Contrast</span>
                </div>
                <Slider
                  value={[imageAdjustments.contrast]}
                  onValueChange={handleContrastChange}
                  min={0.1}
                  max={2}
                  step={0.1}
                  className="w-full"
                />
                <span className="text-xs text-gray-500">
                  {imageAdjustments.contrast.toFixed(1)}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Droplets className="w-4 h-4" />
                  <span className="text-sm">Saturation</span>
                </div>
                <Slider
                  value={[imageAdjustments.saturation]}
                  onValueChange={handleSaturationChange}
                  min={0}
                  max={2}
                  step={0.1}
                  className="w-full"
                />
                <span className="text-xs text-gray-500">
                  {imageAdjustments.saturation.toFixed(1)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Add Elements */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Add Elements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button size="sm" variant="outline" onClick={addTextLayer} className="w-full justify-start">
                <Type className="w-4 h-4 mr-2" />
                Add Text
              </Button>
              <Button size="sm" variant="outline" onClick={() => addShapeLayer('rectangle')} className="w-full justify-start">
                <Square className="w-4 h-4 mr-2" />
                Add Rectangle
              </Button>
              <Button size="sm" variant="outline" onClick={() => addShapeLayer('circle')} className="w-full justify-start">
                <Circle className="w-4 h-4 mr-2" />
                Add Circle
              </Button>
            </CardContent>
          </Card>

          {/* Layers */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Layers className="w-4 h-4" />
                Layers
              </CardTitle>
            </CardHeader>
            <CardContent>
              {layers.length === 0 ? (
                <p className="text-sm text-gray-500">No layers added</p>
              ) : (
                <div className="space-y-2">
                  {layers.map(layer => (
                    <div 
                      key={layer.id}
                      className={`flex items-center gap-2 p-2 rounded cursor-pointer ${
                        selectedLayer === layer.id ? 'bg-blue-50 border border-blue-200' : 'hover:bg-gray-50'
                      }`}
                      onClick={() => setSelectedLayer(layer.id)}
                    >
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLayerVisibility(layer.id);
                        }}
                        className="p-1 h-6 w-6"
                      >
                        {layer.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </Button>
                      <span className="text-sm flex-1 truncate">
                        {layer.type} - {layer.content}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteLayer(layer.id);
                        }}
                        className="p-1 h-6 w-6 text-red-500"
                      >
                        ×
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Toolbar */}
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h2 className="font-semibold">Canvas Editor</h2>
              <Badge variant="outline">{prompt}</Badge>
            </div>
            
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={handleSave}>
                <Save className="w-4 h-4 mr-2" />
                Save
              </Button>
              <Button size="sm" onClick={handleDownload}>
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            </div>
          </div>
        </div>

        {/* Canvas Container */}
        <div 
          ref={containerRef}
          className="flex-1 bg-gray-100 overflow-auto flex items-center justify-center p-8"
        >
          <div 
            style={{ transform: `scale(${zoom})` }}
            className="bg-white shadow-lg rounded-lg overflow-hidden"
          >
            {isLoading ? (
              <div className="flex items-center justify-center w-[800px] h-[600px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <canvas
                ref={canvasRef}
                className="block"
                style={{ maxWidth: '100%', height: 'auto' }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

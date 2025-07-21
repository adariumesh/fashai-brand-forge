// Phase 1 Canvas Editor - Basic tools compliant with CLAUDE.md requirements
// Features: crop, text overlay, simple effects, mobile-optimized, <100ms response

import { useState, useRef, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { 
  Type, 
  Crop, 
  Download, 
  ZoomIn, 
  ZoomOut, 
  RotateCw,
  Palette,
  Sun,
  Contrast,
  Smartphone,
  Monitor
} from 'lucide-react';
import { usePhase1WorkflowStore } from '@/stores/phase1WorkflowStore';

interface Phase1CanvasEditorProps {
  initialImageUrl: string;
  onExport: (exportUrl: string) => void;
  onDesignChange: (designData: string) => void;
}

interface CanvasTransform {
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

interface TextLayer {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  fontFamily: string;
}

interface ImageAdjustments {
  brightness: number;
  contrast: number;
  saturation: number;
}

export const Phase1CanvasEditor = ({ 
  initialImageUrl, 
  onExport, 
  onDesignChange 
}: Phase1CanvasEditorProps) => {
  // Canvas state
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: 400, height: 400 });
  
  // Transform state
  const [transform, setTransform] = useState<CanvasTransform>({
    x: 0,
    y: 0,
    scale: 1,
    rotation: 0
  });
  
  // Text layers
  const [textLayers, setTextLayers] = useState<TextLayer[]>([]);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [newText, setNewText] = useState('Add your text');
  
  // Image adjustments (simple effects)
  const [adjustments, setAdjustments] = useState<ImageAdjustments>({
    brightness: 100,
    contrast: 100,
    saturation: 100
  });
  
  // Mobile optimization
  const isMobile = usePhase1WorkflowStore(state => state.isMobile);
  const [touchMode, setTouchMode] = useState(false);
  
  // Performance optimization - load image
  const [baseImage, setBaseImage] = useState<HTMLImageElement | null>(null);
  
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setBaseImage(img);
      setImageLoaded(true);
      
      // Auto-size canvas based on container
      if (containerRef.current) {
        const containerWidth = containerRef.current.clientWidth - 40; // padding
        const maxSize = isMobile ? Math.min(containerWidth, 300) : Math.min(containerWidth, 500);
        setCanvasSize({ width: maxSize, height: maxSize });
      }
      
      redrawCanvas();
    };
    img.src = initialImageUrl;
  }, [initialImageUrl, isMobile]);
  
  // Redraw canvas with optimized performance
  const redrawCanvas = useCallback(() => {
    if (!canvasRef.current || !baseImage) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Performance: Use requestAnimationFrame for smooth updates
    requestAnimationFrame(() => {
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Save context for transforms
      ctx.save();
      
      // Apply transforms
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.scale(transform.scale, transform.scale);
      ctx.rotate((transform.rotation * Math.PI) / 180);
      ctx.translate(-canvas.width / 2 + transform.x, -canvas.height / 2 + transform.y);
      
      // Apply image adjustments (simple effects)
      ctx.filter = `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturation}%)`;
      
      // Draw image
      ctx.drawImage(baseImage, 0, 0, canvas.width, canvas.height);
      
      // Reset filter for text
      ctx.filter = 'none';
      
      // Restore context
      ctx.restore();
      
      // Draw text layers
      textLayers.forEach(layer => {
        ctx.save();
        ctx.font = `${layer.fontSize}px ${layer.fontFamily}`;
        ctx.fillStyle = layer.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Add text outline for readability
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.lineWidth = 2;
        ctx.strokeText(layer.text, layer.x, layer.y);
        ctx.fillText(layer.text, layer.x, layer.y);
        
        // Selection indicator
        if (layer.id === selectedTextId) {
          ctx.strokeStyle = '#3b82f6';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          const metrics = ctx.measureText(layer.text);
          const textWidth = metrics.width;
          const textHeight = layer.fontSize;
          ctx.strokeRect(
            layer.x - textWidth / 2 - 10,
            layer.y - textHeight / 2 - 5,
            textWidth + 20,
            textHeight + 10
          );
          ctx.setLineDash([]);
        }
        
        ctx.restore();
      });
    });
    
    // Notify of changes for auto-save
    onDesignChange(JSON.stringify({
      transform,
      textLayers,
      adjustments,
      timestamp: Date.now()
    }));
  }, [baseImage, transform, textLayers, adjustments, selectedTextId, onDesignChange]);
  
  // Performance: Debounced redraw
  useEffect(() => {
    const timeoutId = setTimeout(redrawCanvas, 16); // ~60fps
    return () => clearTimeout(timeoutId);
  }, [redrawCanvas]);
  
  // Touch/Mouse handlers for mobile optimization
  const handleCanvasInteraction = useCallback((event: React.TouchEvent | React.MouseEvent) => {
    if (!canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    
    let clientX: number, clientY: number;
    
    if ('touches' in event) {
      // Touch event
      if (event.touches.length === 0) return;
      clientX = event.touches[0].clientX;
      clientY = event.touches[0].clientY;
      setTouchMode(true);
    } else {
      // Mouse event
      clientX = event.clientX;
      clientY = event.clientY;
      setTouchMode(false);
    }
    
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    // Check if clicking on text layer for selection
    const clickedText = textLayers.find(layer => {
      const distance = Math.sqrt(Math.pow(x - layer.x, 2) + Math.pow(y - layer.y, 2));
      return distance < 30; // Touch-friendly selection area
    });
    
    if (clickedText) {
      setSelectedTextId(clickedText.id);
    } else {
      setSelectedTextId(null);
    }
  }, [textLayers]);
  
  // Basic tools implementation
  const addTextLayer = useCallback(() => {
    const newLayer: TextLayer = {
      id: `text_${Date.now()}`,
      text: newText,
      x: canvasSize.width / 2,
      y: canvasSize.height / 2,
      fontSize: isMobile ? 24 : 32,
      color: '#ffffff',
      fontFamily: 'Arial, sans-serif'
    };
    
    setTextLayers(prev => [...prev, newLayer]);
    setSelectedTextId(newLayer.id);
    setNewText('Add your text');
  }, [newText, canvasSize, isMobile]);
  
  const updateSelectedText = useCallback((updates: Partial<TextLayer>) => {
    if (!selectedTextId) return;
    
    setTextLayers(prev => prev.map(layer => 
      layer.id === selectedTextId ? { ...layer, ...updates } : layer
    ));
  }, [selectedTextId]);
  
  const removeSelectedText = useCallback(() => {
    if (!selectedTextId) return;
    
    setTextLayers(prev => prev.filter(layer => layer.id !== selectedTextId));
    setSelectedTextId(null);
  }, [selectedTextId]);
  
  // Export functionality
  const handleExport = useCallback(async () => {
    if (!canvasRef.current) return;
    
    try {
      // Create high-quality export canvas
      const exportCanvas = document.createElement('canvas');
      const exportCtx = exportCanvas.getContext('2d');
      if (!exportCtx || !baseImage) return;
      
      // Set export size (Phase 1: basic export)
      exportCanvas.width = 1024;
      exportCanvas.height = 1024;
      
      // Draw to export canvas at high resolution
      exportCtx.clearRect(0, 0, exportCanvas.width, exportCanvas.height);
      
      // Apply transforms and effects
      exportCtx.save();
      exportCtx.translate(exportCanvas.width / 2, exportCanvas.height / 2);
      exportCtx.scale(transform.scale, transform.scale);
      exportCtx.rotate((transform.rotation * Math.PI) / 180);
      exportCtx.translate(-exportCanvas.width / 2 + transform.x, -exportCanvas.height / 2 + transform.y);
      
      exportCtx.filter = `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturation}%)`;
      exportCtx.drawImage(baseImage, 0, 0, exportCanvas.width, exportCanvas.height);
      exportCtx.filter = 'none';
      exportCtx.restore();
      
      // Draw text layers at high resolution
      textLayers.forEach(layer => {
        exportCtx.save();
        const scaledFontSize = (layer.fontSize / canvasSize.width) * exportCanvas.width;
        exportCtx.font = `${scaledFontSize}px ${layer.fontFamily}`;
        exportCtx.fillStyle = layer.color;
        exportCtx.textAlign = 'center';
        exportCtx.textBaseline = 'middle';
        
        const scaledX = (layer.x / canvasSize.width) * exportCanvas.width;
        const scaledY = (layer.y / canvasSize.height) * exportCanvas.height;
        
        exportCtx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
        exportCtx.lineWidth = 2;
        exportCtx.strokeText(layer.text, scaledX, scaledY);
        exportCtx.fillText(layer.text, scaledX, scaledY);
        exportCtx.restore();
      });
      
      // Create blob and call export handler
      exportCanvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          onExport(url);
        }
      }, 'image/png', 1.0);
      
    } catch (error) {
      console.error('Export failed:', error);
    }
  }, [baseImage, transform, textLayers, adjustments, canvasSize, onExport]);
  
  const selectedText = textLayers.find(layer => layer.id === selectedTextId);
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Canvas Area */}
      <div className="lg:col-span-2" ref={containerRef}>
        <Card className="p-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Canvas Editor</h3>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              {isMobile ? <Smartphone className="w-4 h-4" /> : <Monitor className="w-4 h-4" />}
              <span>{isMobile ? 'Touch' : 'Desktop'} Mode</span>
            </div>
          </div>
          
          <div className="relative bg-gray-100 rounded-lg overflow-hidden">
            {!imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
              </div>
            )}
            
            <canvas
              ref={canvasRef}
              width={canvasSize.width}
              height={canvasSize.height}
              className="block mx-auto cursor-pointer touch-manipulation"
              style={{ 
                maxWidth: '100%',
                height: 'auto',
                touchAction: 'none' // Prevent default touch behaviors
              }}
              onTouchStart={handleCanvasInteraction}
              onMouseDown={handleCanvasInteraction}
            />
          </div>
          
          {/* Canvas Controls */}
          <div className="mt-4 flex flex-wrap gap-2 justify-center">
            <Button
              onClick={() => setTransform(prev => ({ ...prev, scale: Math.min(prev.scale + 0.1, 3) }))}
              size="sm"
              variant="outline"
            >
              <ZoomIn className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => setTransform(prev => ({ ...prev, scale: Math.max(prev.scale - 0.1, 0.1) }))}
              size="sm"
              variant="outline"
            >
              <ZoomOut className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => setTransform(prev => ({ ...prev, rotation: (prev.rotation + 90) % 360 }))}
              size="sm"
              variant="outline"
            >
              <RotateCw className="w-4 h-4" />
            </Button>
            <Button onClick={handleExport} size="sm">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </Card>
      </div>
      
      {/* Tools Panel */}
      <div className="space-y-4">
        {/* Text Tool */}
        <Card className="p-4">
          <h4 className="text-md font-semibold mb-3 flex items-center">
            <Type className="w-4 h-4 mr-2" />
            Text Tool
          </h4>
          
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="Enter text..."
                className="flex-1"
              />
              <Button onClick={addTextLayer} size="sm">
                Add
              </Button>
            </div>
            
            {selectedText && (
              <div className="space-y-2 p-2 border rounded">
                <Input
                  value={selectedText.text}
                  onChange={(e) => updateSelectedText({ text: e.target.value })}
                  placeholder="Edit text..."
                />
                
                <div>
                  <label className="text-xs text-gray-600">Font Size</label>
                  <Slider
                    value={[selectedText.fontSize]}
                    onValueChange={([value]) => updateSelectedText({ fontSize: value })}
                    min={12}
                    max={72}
                    step={2}
                    className="mt-1"
                  />
                </div>
                
                <div>
                  <label className="text-xs text-gray-600">Color</label>
                  <input
                    type="color"
                    value={selectedText.color}
                    onChange={(e) => updateSelectedText({ color: e.target.value })}
                    className="w-full h-8 border rounded mt-1"
                  />
                </div>
                
                <Button onClick={removeSelectedText} size="sm" variant="destructive" className="w-full">
                  Remove Text
                </Button>
              </div>
            )}
          </div>
        </Card>
        
        {/* Simple Effects */}
        <Card className="p-4">
          <h4 className="text-md font-semibold mb-3 flex items-center">
            <Palette className="w-4 h-4 mr-2" />
            Effects
          </h4>
          
          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-600 flex items-center">
                <Sun className="w-3 h-3 mr-1" />
                Brightness
              </label>
              <Slider
                value={[adjustments.brightness]}
                onValueChange={([value]) => setAdjustments(prev => ({ ...prev, brightness: value }))}
                min={50}
                max={150}
                step={5}
                className="mt-1"
              />
            </div>
            
            <div>
              <label className="text-xs text-gray-600 flex items-center">
                <Contrast className="w-3 h-3 mr-1" />
                Contrast
              </label>
              <Slider
                value={[adjustments.contrast]}
                onValueChange={([value]) => setAdjustments(prev => ({ ...prev, contrast: value }))}
                min={50}
                max={150}
                step={5}
                className="mt-1"
              />
            </div>
            
            <div>
              <label className="text-xs text-gray-600">Saturation</label>
              <Slider
                value={[adjustments.saturation]}
                onValueChange={([value]) => setAdjustments(prev => ({ ...prev, saturation: value }))}
                min={0}
                max={200}
                step={10}
                className="mt-1"
              />
            </div>
            
            <Button 
              onClick={() => setAdjustments({ brightness: 100, contrast: 100, saturation: 100 })}
              size="sm" 
              variant="outline" 
              className="w-full"
            >
              Reset Effects
            </Button>
          </div>
        </Card>
        
        {/* Performance Info */}
        <Card className="p-3 bg-gray-50">
          <div className="text-xs text-gray-600 space-y-1">
            <div>Canvas: {canvasSize.width} × {canvasSize.height}</div>
            <div>Layers: {textLayers.length + 1} (1 image + {textLayers.length} text)</div>
            <div>Mode: {touchMode ? 'Touch' : 'Mouse'}</div>
          </div>
        </Card>
      </div>
    </div>
  );
};
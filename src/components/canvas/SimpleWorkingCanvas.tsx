import React, { useRef, useEffect, useState } from 'react';
import * as fabric from 'fabric';
import { Canvas, FabricText, FabricImage, Rect, Circle, Triangle, Object as FabricObject } from 'fabric';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { 
  Type, 
  Square, 
  Circle, 
  Triangle, 
  Download, 
  Trash2, 
  RotateCcw, 
  RotateCw,
  Plus,
  Minus,
  Move,
  Palette
} from 'lucide-react';

interface SimpleWorkingCanvasProps {
  initialDesignUrl?: string;
  onDesignChange?: (designData: string) => void;
  onExport?: (exportUrl: string) => void;
}

export const SimpleWorkingCanvas: React.FC<SimpleWorkingCanvasProps> = ({
  initialDesignUrl,
  onDesignChange,
  onExport
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [selectedObject, setSelectedObject] = useState<FabricObject | null>(null);
  const [textInput, setTextInput] = useState('Your Text Here');
  const [fillColor, setFillColor] = useState('#000000');
  const [fontSize, setFontSize] = useState(24);
  const [zoomLevel, setZoomLevel] = useState(1);
  
  const { toast } = useToast();

  // Initialize canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const fabricCanvas = new Canvas(canvasRef.current, {
      width: 400,
      height: 500,
      backgroundColor: '#ffffff',
      selection: true,
      preserveObjectStacking: true,
    });

    // Add t-shirt template outline
    const tshirtOutline = new Rect({
      left: 50,
      top: 50,
      width: 300,
      height: 400,
      fill: 'transparent',
      stroke: '#e0e0e0',
      strokeWidth: 2,
      strokeDashArray: [5, 5],
      selectable: false,
      evented: false,
      name: 'tshirt-outline'
    });

    // Add print area guide
    const printArea = new Rect({
      left: 100,
      top: 150,
      width: 200,
      height: 200,
      fill: 'transparent',
      stroke: '#ffeb3b',
      strokeWidth: 1,
      strokeDashArray: [3, 3],
      selectable: false,
      evented: false,
      name: 'print-area'
    });

    fabricCanvas.add(tshirtOutline);
    fabricCanvas.add(printArea);

    // Set up event listeners
    fabricCanvas.on('selection:created', (e) => {
      setSelectedObject(e.selected?.[0] || null);
    });

    fabricCanvas.on('selection:updated', (e) => {
      setSelectedObject(e.selected?.[0] || null);
    });

    fabricCanvas.on('selection:cleared', () => {
      setSelectedObject(null);
    });

    fabricCanvas.on('object:modified', () => {
      saveCanvasState();
    });

    fabricCanvas.on('object:added', () => {
      saveCanvasState();
    });

    fabricCanvas.on('object:removed', () => {
      saveCanvasState();
    });

    setCanvas(fabricCanvas);

    // Load initial design if provided
    if (initialDesignUrl) {
      loadInitialDesign(fabricCanvas);
    }

    return () => {
      fabricCanvas.dispose();
    };
  }, []);

  const saveCanvasState = () => {
    if (!canvas) return;
    
    const canvasData = JSON.stringify(canvas.toJSON());
    onDesignChange?.(canvasData);
  };

  const loadInitialDesign = async (fabricCanvas: Canvas) => {
    if (!initialDesignUrl) return;

    try {
      const img = await FabricImage.fromURL(initialDesignUrl);
      img.set({
        left: 150,
        top: 200,
        scaleX: 0.5,
        scaleY: 0.5,
        selectable: true,
        name: 'initial-design'
      });
      fabricCanvas.add(img);
      fabricCanvas.renderAll();
      
      toast({
        title: "Design Loaded",
        description: "Your initial design has been loaded successfully!"
      });
    } catch (error) {
      console.error('Error loading initial design:', error);
      toast({
        title: "Load Error",
        description: "Could not load initial design. You can still create a new one!",
        variant: "destructive"
      });
    }
  };

  const addText = () => {
    if (!canvas) return;

    const text = new FabricText(textInput, {
      left: 200,
      top: 250,
      fontSize: fontSize,
      fill: fillColor,
      fontFamily: 'Arial',
      selectable: true,
      name: 'text-element'
    });

    canvas.add(text);
    canvas.setActiveObject(text);
    canvas.renderAll();

    toast({
      title: "Text Added",
      description: "Click and drag to move, or resize with the corners!"
    });
  };

  const addShape = (shapeType: 'rectangle' | 'circle' | 'triangle') => {
    if (!canvas) return;

    let shape: FabricObject;

    switch (shapeType) {
      case 'rectangle':
        shape = new Rect({
          left: 200,
          top: 250,
          width: 100,
          height: 80,
          fill: fillColor,
          selectable: true,
          name: 'rectangle'
        });
        break;
      case 'circle':
        shape = new Circle({
          left: 200,
          top: 250,
          radius: 50,
          fill: fillColor,
          selectable: true,
          name: 'circle'
        });
        break;
      case 'triangle':
        shape = new Triangle({
          left: 200,
          top: 250,
          width: 100,
          height: 100,
          fill: fillColor,
          selectable: true,
          name: 'triangle'
        });
        break;
      default:
        return;
    }

    canvas.add(shape);
    canvas.setActiveObject(shape);
    canvas.renderAll();

    toast({
      title: "Shape Added",
      description: `${shapeType.charAt(0).toUpperCase() + shapeType.slice(1)} added to canvas!`
    });
  };

  const deleteSelected = () => {
    if (!canvas || !selectedObject) return;

    canvas.remove(selectedObject);
    canvas.renderAll();
    setSelectedObject(null);

    toast({
      title: "Object Deleted",
      description: "Selected object has been removed from the canvas."
    });
  };

  const clearCanvas = () => {
    if (!canvas) return;

    // Remove all objects except the template guides
    const objects = canvas.getObjects().filter(obj => 
      obj.name !== 'tshirt-outline' && obj.name !== 'print-area'
    );
    
    objects.forEach(obj => canvas.remove(obj));
    canvas.renderAll();

    toast({
      title: "Canvas Cleared",
      description: "All design elements have been removed."
    });
  };

  const zoomIn = () => {
    if (!canvas) return;
    const newZoom = Math.min(zoomLevel * 1.1, 3);
    setZoomLevel(newZoom);
    canvas.setZoom(newZoom);
    canvas.renderAll();
  };

  const zoomOut = () => {
    if (!canvas) return;
    const newZoom = Math.max(zoomLevel / 1.1, 0.5);
    setZoomLevel(newZoom);
    canvas.setZoom(newZoom);
    canvas.renderAll();
  };

  const exportDesign = () => {
    if (!canvas) return;

    try {
      // Create export without template guides
      const originalObjects = canvas.getObjects();
      const templateObjects = originalObjects.filter(obj => 
        obj.name === 'tshirt-outline' || obj.name === 'print-area'
      );
      
      // Temporarily hide template objects
      templateObjects.forEach(obj => obj.set('visible', false));
      canvas.renderAll();

      // Export the design
      const dataURL = canvas.toDataURL({
        format: 'png',
        quality: 1.0,
        multiplier: 2,
        left: 100,
        top: 150,
        width: 200,
        height: 200
      });

      // Restore template objects
      templateObjects.forEach(obj => obj.set('visible', true));
      canvas.renderAll();

      onExport?.(dataURL);

      toast({
        title: "Design Exported! 🎉",
        description: "Your design is ready for product placement!"
      });
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: "Export Error",
        description: "Could not export design. Please try again.",
        variant: "destructive"
      });
    }
  };

  const updateSelectedObject = () => {
    if (!canvas || !selectedObject) return;

    if (selectedObject.type === 'text') {
      (selectedObject as FabricText).set({
        text: textInput,
        fontSize: fontSize,
        fill: fillColor
      });
    } else {
      selectedObject.set({
        fill: fillColor
      });
    }

    canvas.renderAll();
  };

  return (
    <div className="max-w-7xl mx-auto p-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tools Panel */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Design Tools
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Text Tools */}
              <div className="space-y-2">
                <Label htmlFor="text-input">Add Text</Label>
                <Input
                  id="text-input"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Enter your text"
                />
                <div className="flex gap-2">
                  <Input
                    type="number"
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    min="8"
                    max="72"
                    className="w-20"
                  />
                  <Button onClick={addText} size="sm" className="flex-1">
                    <Type className="h-4 w-4 mr-1" />
                    Add Text
                  </Button>
                </div>
              </div>

              {/* Color Picker */}
              <div className="space-y-2">
                <Label htmlFor="color-picker">Fill Color</Label>
                <div className="flex gap-2">
                  <Input
                    id="color-picker"
                    type="color"
                    value={fillColor}
                    onChange={(e) => setFillColor(e.target.value)}
                    className="w-16 h-10"
                  />
                  <Button onClick={updateSelectedObject} size="sm" className="flex-1">
                    Apply Color
                  </Button>
                </div>
              </div>

              {/* Shapes */}
              <div className="space-y-2">
                <Label>Add Shapes</Label>
                <div className="grid grid-cols-3 gap-2">
                  <Button 
                    onClick={() => addShape('rectangle')} 
                    size="sm" 
                    variant="outline"
                    className="aspect-square"
                  >
                    <Square className="h-4 w-4" />
                  </Button>
                  <Button 
                    onClick={() => addShape('circle')} 
                    size="sm" 
                    variant="outline"
                    className="aspect-square"
                  >
                    <Circle className="h-4 w-4" />
                  </Button>
                  <Button 
                    onClick={() => addShape('triangle')} 
                    size="sm" 
                    variant="outline"
                    className="aspect-square"
                  >
                    <Triangle className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Canvas Controls */}
              <div className="space-y-2">
                <Label>Canvas Controls</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button onClick={zoomIn} size="sm" variant="outline">
                    <Plus className="h-4 w-4 mr-1" />
                    Zoom In
                  </Button>
                  <Button onClick={zoomOut} size="sm" variant="outline">
                    <Minus className="h-4 w-4 mr-1" />
                    Zoom Out
                  </Button>
                  <Button onClick={deleteSelected} size="sm" variant="outline" disabled={!selectedObject}>
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete
                  </Button>
                  <Button onClick={clearCanvas} size="sm" variant="outline">
                    <RotateCcw className="h-4 w-4 mr-1" />
                    Clear
                  </Button>
                </div>
              </div>

              {/* Export */}
              <div className="pt-4 border-t">
                <Button onClick={exportDesign} className="w-full" size="lg">
                  <Download className="h-4 w-4 mr-2" />
                  Export Design
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Canvas Area */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Design Canvas</CardTitle>
              <p className="text-sm text-gray-600">
                The dashed yellow area shows the print zone. Design within this area for best results.
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex justify-center">
                <div className="border-2 border-gray-200 rounded-lg p-4 bg-gray-50">
                  <canvas
                    ref={canvasRef}
                    className="border border-gray-300 rounded shadow-md bg-white"
                  />
                </div>
              </div>
              <div className="mt-4 text-center text-sm text-gray-500">
                Zoom: {Math.round(zoomLevel * 100)}% | 
                {selectedObject ? ` Selected: ${selectedObject.type}` : ' Click objects to select'}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
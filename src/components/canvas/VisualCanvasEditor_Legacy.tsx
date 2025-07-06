
import React, { useRef, useEffect, useState } from 'react';
import * as fabric from 'fabric';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { RotateCcw, RotateCw, Move, Type, Upload, Download, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { PrintifyExportValidator, PRINTIFY_SPECS } from '@/utils/printifyExport';

interface CanvasEditorProps {
  initialDesignUrl?: string;
  onDesignChange?: (designData: string) => void;
  onExport?: (exportUrl: string) => void;
}

type ViewMode = 'front' | 'back' | 'sleeve-left' | 'sleeve-right';

const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 500;
const PRINT_AREA = {
  front: { x: 100, y: 120, width: 200, height: 240 },
  back: { x: 100, y: 120, width: 200, height: 240 },
  'sleeve-left': { x: 150, y: 200, width: 100, height: 120 },
  'sleeve-right': { x: 150, y: 200, width: 100, height: 120 }
};

export const VisualCanvasEditor: React.FC<CanvasEditorProps> = ({
  initialDesignUrl,
  onDesignChange,
  onExport
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<fabric.Canvas | null>(null);
  const [currentView, setCurrentView] = useState<ViewMode>('front');
  const [selectedObject, setSelectedObject] = useState<fabric.Object | null>(null);
  const [textValue, setTextValue] = useState('');
  const [fontSize, setFontSize] = useState([24]);
  const [fontFamily, setFontFamily] = useState('Arial');
  const [textColor, setTextColor] = useState('#000000');
  const { toast } = useToast();

  // T-shirt template URLs for different views
  const templateUrls = {
    front: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=500&fit=crop&q=80',
    back: 'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=400&h=500&fit=crop&q=80',
    'sleeve-left': 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=400&h=500&fit=crop&q=80',
    'sleeve-right': 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=400&h=500&fit=crop&q=80'
  };

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      backgroundColor: '#f5f5f5'
    });

    // Load t-shirt template
    loadTemplate(canvas, currentView);

    // Add print area guide
    addPrintAreaGuide(canvas, currentView);

    // Load initial design if provided
    if (initialDesignUrl) {
      fabric.Image.fromURL(initialDesignUrl, (img) => {
        const printArea = PRINT_AREA[currentView];
        img.scaleToWidth(printArea.width * 0.8);
        img.set({
          left: printArea.x + printArea.width / 2,
          top: printArea.y + printArea.height / 2,
          originX: 'center',
          originY: 'center'
        });
        canvas.add(img);
        canvas.renderAll();
      });
    }

    // Handle object selection
    canvas.on('selection:created', (e) => {
      setSelectedObject(e.selected?.[0] || null);
    });

    canvas.on('selection:updated', (e) => {
      setSelectedObject(e.selected?.[0] || null);
    });

    canvas.on('selection:cleared', () => {
      setSelectedObject(null);
    });

    // Handle canvas changes
    canvas.on('object:modified', () => {
      if (onDesignChange) {
        onDesignChange(JSON.stringify(canvas.toJSON()));
      }
    });

    setFabricCanvas(canvas);

    return () => {
      canvas.dispose();
    };
  }, [currentView]);

  const loadTemplate = (canvas: fabric.Canvas, view: ViewMode) => {
    fabric.Image.fromURL(templateUrls[view], (img) => {
      img.set({
        left: 0,
        top: 0,
        selectable: false,
        evented: false,
        opacity: 0.3
      });
      img.scaleToWidth(CANVAS_WIDTH);
      canvas.add(img);
      canvas.sendToBack(img);
      canvas.renderAll();
    });
  };

  const addPrintAreaGuide = (canvas: fabric.Canvas, view: ViewMode) => {
    const printArea = PRINT_AREA[view];
    const guide = new fabric.Rect({
      left: printArea.x,
      top: printArea.y,
      width: printArea.width,
      height: printArea.height,
      fill: 'transparent',
      stroke: '#3b82f6',
      strokeWidth: 2,
      strokeDashArray: [5, 5],
      selectable: false,
      evented: false,
      opacity: 0.7
    });
    canvas.add(guide);
  };

  const addText = () => {
    if (!fabricCanvas || !textValue.trim()) return;

    const text = new fabric.Text(textValue, {
      left: CANVAS_WIDTH / 2,
      top: CANVAS_HEIGHT / 2,
      originX: 'center',
      originY: 'center',
      fontFamily: fontFamily,
      fontSize: fontSize[0],
      fill: textColor
    });

    fabricCanvas.add(text);
    fabricCanvas.setActiveObject(text);
    fabricCanvas.renderAll();
    setTextValue('');

    toast({
      title: "Text Added",
      description: "Your text has been added to the canvas",
    });
  };

  const uploadImage = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file || !fabricCanvas) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const imageUrl = event.target?.result as string;
        fabric.Image.fromURL(imageUrl, (img) => {
          const printArea = PRINT_AREA[currentView];
          img.scaleToWidth(Math.min(printArea.width * 0.6, img.width || 100));
          img.set({
            left: printArea.x + printArea.width / 2,
            top: printArea.y + printArea.height / 2,
            originX: 'center',
            originY: 'center'
          });
          fabricCanvas.add(img);
          fabricCanvas.setActiveObject(img);
          fabricCanvas.renderAll();
        });
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  const deleteSelected = () => {
    if (!fabricCanvas || !selectedObject) return;
    fabricCanvas.remove(selectedObject);
    fabricCanvas.renderAll();
    setSelectedObject(null);
  };

  const rotateSelected = (direction: 'left' | 'right') => {
    if (!selectedObject) return;
    const currentAngle = selectedObject.angle || 0;
    const newAngle = direction === 'left' ? currentAngle - 15 : currentAngle + 15;
    selectedObject.rotate(newAngle);
    fabricCanvas?.renderAll();
  };

  const exportDesign = () => {
    if (!fabricCanvas) return;

    try {
      // Determine placement type based on current view
      const placementType = currentView === 'front' ? 'tshirt-front' : 
                           currentView === 'back' ? 'tshirt-back' : 'sleeve';
      
      // Export at Printify-compliant resolution
      const { dataURL, validation } = PrintifyExportValidator.exportAtPrintifyResolution(
        fabricCanvas, 
        placementType as keyof typeof PRINTIFY_SPECS
      );
      
      // Show validation results to user
      if (!validation.isValid) {
        toast({
          title: "Export Quality Warning",
          description: `Issues found: ${validation.errors.join(', ')}`,
          variant: "destructive",
        });
      } else if (validation.warnings.length > 0) {
        toast({
          title: "Export Notice",
          description: `Warnings: ${validation.warnings.join(', ')}`,
        });
      }
      
      // Call parent export handler with high-res data
      if (onExport) {
        onExport(dataURL);
      }

      // Download option with quality info in filename
      const link = document.createElement('a');
      const spec = PRINTIFY_SPECS[placementType as keyof typeof PRINTIFY_SPECS];
      link.download = `design-${currentView}-${spec.width}x${spec.height}-${Date.now()}.png`;
      link.href = dataURL;
      link.click();

      toast({
        title: "Design Exported (Printify Ready)",
        description: `High-resolution ${validation.dimensions.width}x${validation.dimensions.height}px export created`,
      });
      
    } catch (error) {
      console.error('Export failed:', error);
      toast({
        title: "Export Failed",
        description: "Could not export design. Please try again.",
        variant: "destructive",
      });
    }
  };

  const updateSelectedProperties = () => {
    if (!selectedObject || !(selectedObject instanceof fabric.Text)) return;
    
    selectedObject.set({
      fontSize: fontSize[0],
      fontFamily: fontFamily,
      fill: textColor
    });
    fabricCanvas?.renderAll();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Canvas Area */}
      <div className="lg:col-span-2">
        <Card className="marble-texture border-promptheos-gold/20">
          <CardHeader>
            <CardTitle className="text-promptheos-charcoal flex items-center gap-2">
              <Move className="h-5 w-5" />
              Visual Design Canvas
            </CardTitle>
            
            {/* View Selector */}
            <Tabs value={currentView} onValueChange={(value) => setCurrentView(value as ViewMode)}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="front">Front</TabsTrigger>
                <TabsTrigger value="back">Back</TabsTrigger>
                <TabsTrigger value="sleeve-left">L.Sleeve</TabsTrigger>
                <TabsTrigger value="sleeve-right">R.Sleeve</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>

          <CardContent className="flex justify-center">
            <div className="relative">
              <canvas 
                ref={canvasRef}
                className="border border-promptheos-gold/20 rounded-lg shadow-lg"
              />
              <div className="absolute bottom-2 right-2 text-xs text-promptheos-muted-blue bg-white/80 px-2 py-1 rounded">
                Print Area Guide (Blue Dashed)
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Controls Panel */}
      <div className="space-y-4">
        {/* Quick Actions */}
        <Card className="marble-texture border-promptheos-gold/20">
          <CardHeader>
            <CardTitle className="text-promptheos-charcoal text-lg">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              onClick={uploadImage}
              className="w-full gold-gradient hover:gold-glow text-promptheos-charcoal"
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload Image
            </Button>
            
            <Button 
              onClick={exportDesign}
              variant="outline"
              className="w-full border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Design
            </Button>
          </CardContent>
        </Card>

        {/* Text Tools */}
        <Card className="marble-texture border-promptheos-gold/20">
          <CardHeader>
            <CardTitle className="text-promptheos-charcoal text-lg flex items-center gap-2">
              <Type className="h-4 w-4" />
              Add Text
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Text Content</Label>
              <Input
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="Enter your text..."
                className="mt-1"
              />
            </div>

            <div>
              <Label>Font Family</Label>
              <Select value={fontFamily} onValueChange={setFontFamily}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Arial">Arial</SelectItem>
                  <SelectItem value="Helvetica">Helvetica</SelectItem>
                  <SelectItem value="Times New Roman">Times New Roman</SelectItem>
                  <SelectItem value="Georgia">Georgia</SelectItem>
                  <SelectItem value="Impact">Impact</SelectItem>
                  <SelectItem value="Comic Sans MS">Comic Sans MS</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Font Size: {fontSize[0]}px</Label>
              <Slider
                value={fontSize}
                onValueChange={(value) => {
                  setFontSize(value);
                  updateSelectedProperties();
                }}
                max={72}
                min={12}
                step={2}
                className="mt-2"
              />
            </div>

            <div>
              <Label>Color</Label>
              <Input
                type="color"
                value={textColor}
                onChange={(e) => {
                  setTextColor(e.target.value);
                  updateSelectedProperties();
                }}
                className="mt-1 h-10"
              />
            </div>

            <Button 
              onClick={addText}
              disabled={!textValue.trim()}
              className="w-full gold-gradient hover:gold-glow text-promptheos-charcoal"
            >
              Add Text
            </Button>
          </CardContent>
        </Card>

        {/* Object Controls */}
        {selectedObject && (
          <Card className="marble-texture border-promptheos-gold/20">
            <CardHeader>
              <CardTitle className="text-promptheos-charcoal text-lg">Object Controls</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Button
                  onClick={() => rotateSelected('left')}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
                <Button
                  onClick={() => rotateSelected('right')}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                >
                  <RotateCw className="h-4 w-4" />
                </Button>
              </div>

              <Separator />

              <Button
                onClick={deleteSelected}
                variant="destructive"
                size="sm"
                className="w-full"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Selected
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

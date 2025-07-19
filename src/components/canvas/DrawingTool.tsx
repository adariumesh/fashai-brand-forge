
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Canvas, Path, Line, Rect, Circle, Triangle, PencilBrush, FabricObject } from 'fabric';
import { useToast } from '@/hooks/use-toast';
import { 
  PenTool,
  Brush,
  Palette,
  Undo,
  Redo,
  Trash2,
  Download,
  Hand,
  CircleDot,
  Square,
  Triangle as TriangleIcon,
  Minus,
  MousePointer
} from 'lucide-react';

interface DrawingToolProps {
  canvas: Canvas | null;
  onPathCreate?: (path: Path) => void;
}

type DrawingMode = 'free' | 'line' | 'rectangle' | 'circle' | 'triangle';

export const DrawingTool: React.FC<DrawingToolProps> = ({
  canvas,
  onPathCreate
}) => {
  const { toast } = useToast();

  // Drawing settings
  const [drawingMode, setDrawingMode] = useState<DrawingMode>('free');
  const [brushSize, setBrushSize] = useState(5);
  const [brushColor, setBrushColor] = useState('#000000');
  const [brushOpacity, setBrushOpacity] = useState(1);
  
  // Drawing state
  const [isDrawingActive, setIsDrawingActive] = useState(false);
  const [pathCount, setPathCount] = useState(0);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  
  // Drawing state for shapes
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null);

  // Setup brush when canvas or settings change
  useEffect(() => {
    if (!canvas) return;

    canvas.isDrawingMode = drawingMode === 'free' && isDrawingActive;
    
    if (canvas.freeDrawingBrush) {
      canvas.freeDrawingBrush.width = brushSize;
      canvas.freeDrawingBrush.color = brushColor;
      // Note: opacity property may not exist on all brush types in v6
      if ('opacity' in canvas.freeDrawingBrush) {
        (canvas.freeDrawingBrush as any).opacity = brushOpacity;
      }
    }
  }, [canvas, drawingMode, brushSize, brushColor, brushOpacity, isDrawingActive]);

  // Handle path creation
  useEffect(() => {
    if (!canvas) return;

    const handlePathCreated = (e: any) => {
      if (drawingMode === 'free' && e.path) {
        setPathCount(prev => prev + 1);
        
        // Add to undo stack
        setUndoStack(prev => [...prev, JSON.stringify(canvas.toJSON())]);
        setRedoStack([]);
        
        if (onPathCreate) {
          onPathCreate(e.path);
        }
      }
    };

    canvas.on('path:created', handlePathCreated);

    return () => {
      canvas.off('path:created', handlePathCreated);
    };
  }, [canvas, drawingMode, onPathCreate]);

  // Handle mouse events for shape drawing
  useEffect(() => {
    if (!canvas || drawingMode === 'free') return;

    const handleMouseDown = (e: any) => {
      if (!isDrawingActive) return;
      
      const pointer = canvas.getPointer(e.e);
      setIsDrawing(true);
      setStartPoint({ x: pointer.x, y: pointer.y });
    };

    const handleMouseUp = (e: any) => {
      if (!isDrawingActive || !isDrawing || !startPoint) return;
      
      const pointer = canvas.getPointer(e.e);
      createShape(startPoint, pointer);
      setIsDrawing(false);
      setStartPoint(null);
    };

    canvas.on('mouse:down', handleMouseDown);
    canvas.on('mouse:up', handleMouseUp);

    return () => {
      canvas.off('mouse:down', handleMouseDown);
      canvas.off('mouse:up', handleMouseUp);
    };
  }, [canvas, drawingMode, isDrawingActive, isDrawing, startPoint, brushColor, brushSize, brushOpacity]);

  const createShape = (start: { x: number; y: number }, end: { x: number; y: number }) => {
    if (!canvas) return;

    const width = Math.abs(end.x - start.x);
    const height = Math.abs(end.y - start.y);
    const left = Math.min(start.x, end.x);
    const top = Math.min(start.y, end.y);

    let shape: FabricObject;

    switch (drawingMode) {
      case 'line':
        shape = new Line([start.x, start.y, end.x, end.y], {
          stroke: brushColor,
          strokeWidth: brushSize,
          opacity: brushOpacity,
          strokeLineCap: 'round'
        });
        break;
      case 'rectangle':
        shape = new Rect({
          left, top, width, height,
          stroke: brushColor,
          strokeWidth: brushSize,
          fill: 'transparent',
          opacity: brushOpacity
        });
        break;
      case 'circle':
        const radius = Math.min(width, height) / 2;
        shape = new Circle({
          left: left + radius,
          top: top + radius,
          radius,
          stroke: brushColor,
          strokeWidth: brushSize,
          fill: 'transparent',
          opacity: brushOpacity,
          originX: 'center',
          originY: 'center'
        });
        break;
      case 'triangle':
        shape = new Triangle({
          left, top, width, height,
          stroke: brushColor,
          strokeWidth: brushSize,
          fill: 'transparent',
          opacity: brushOpacity
        });
        break;
      default:
        return;
    }

    canvas.add(shape);
    canvas.setActiveObject(shape);
    canvas.renderAll();

    // Add to undo stack
    setUndoStack(prev => [...prev, JSON.stringify(canvas.toJSON())]);
    setRedoStack([]);
    setPathCount(prev => prev + 1);

    toast({
      title: "Shape Created",
      description: `${drawingMode} has been added to canvas`,
      duration: 2000
    });
  };

  const toggleDrawingMode = () => {
    setIsDrawingActive(!isDrawingActive);
    if (canvas) {
      canvas.isDrawingMode = !isDrawingActive && drawingMode === 'free';
      canvas.selection = isDrawingActive; // Enable/disable selection
    }
  };

  const clearCanvas = () => {
    if (!canvas) return;
    
    // Add current state to undo stack before clearing
    setUndoStack(prev => [...prev, JSON.stringify(canvas.toJSON())]);
    setRedoStack([]);
    
    canvas.clear();
    setPathCount(0);
    
    toast({
      title: "Canvas Cleared",
      description: "All drawings have been removed",
      duration: 2000
    });
  };

  const undo = () => {
    if (!canvas || undoStack.length === 0) return;
    
    const currentState = JSON.stringify(canvas.toJSON());
    setRedoStack(prev => [currentState, ...prev]);
    
    const previousState = undoStack[undoStack.length - 1];
    setUndoStack(prev => prev.slice(0, -1));
    
    canvas.loadFromJSON(previousState, () => {
      canvas.renderAll();
      setPathCount(canvas.getObjects().length);
    });
  };

  const redo = () => {
    if (!canvas || redoStack.length === 0) return;
    
    const currentState = JSON.stringify(canvas.toJSON());
    setUndoStack(prev => [...prev, currentState]);
    
    const nextState = redoStack[0];
    setRedoStack(prev => prev.slice(1));
    
    canvas.loadFromJSON(nextState, () => {
      canvas.renderAll();
      setPathCount(canvas.getObjects().length);
    });
  };

  const exportDrawing = () => {
    if (!canvas) return;
    
    const dataURL = canvas.toDataURL({
      format: 'png',
      quality: 1,
      multiplier: 2
    });
    
    const link = document.createElement('a');
    link.download = 'drawing.png';
    link.href = dataURL;
    link.click();
    
    toast({
      title: "Drawing Exported",
      description: "Drawing has been exported as PNG",
      duration: 3000
    });
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <PenTool className="w-5 h-5" />
          Drawing Tool
          {isDrawingActive && <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Active</span>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Drawing Mode Toggle */}
        <div className="flex gap-2">
          <Button
            variant={isDrawingActive ? 'default' : 'outline'}
            onClick={toggleDrawingMode}
            className="flex-1"
          >
            {isDrawingActive ? (
              <>
                <Hand className="w-4 h-4 mr-2" />
                Stop Drawing
              </>
            ) : (
              <>
                <PenTool className="w-4 h-4 mr-2" />
                Start Drawing
              </>
            )}
          </Button>
        </div>

        {/* Drawing Modes */}
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">Drawing Mode</label>
          <div className="grid grid-cols-3 gap-1">
            <Button
              variant={drawingMode === 'free' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDrawingMode('free')}
              className="flex flex-col items-center gap-1 h-12"
            >
              <Brush className="w-4 h-4" />
              <span className="text-xs">Free</span>
            </Button>
            <Button
              variant={drawingMode === 'line' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDrawingMode('line')}
              className="flex flex-col items-center gap-1 h-12"
            >
              <Minus className="w-4 h-4" />
              <span className="text-xs">Line</span>
            </Button>
            <Button
              variant={drawingMode === 'rectangle' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDrawingMode('rectangle')}
              className="flex flex-col items-center gap-1 h-12"
            >
              <Square className="w-4 h-4" />
              <span className="text-xs">Rect</span>
            </Button>
            <Button
              variant={drawingMode === 'circle' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDrawingMode('circle')}
              className="flex flex-col items-center gap-1 h-12"
            >
              <CircleDot className="w-4 h-4" />
              <span className="text-xs">Circle</span>
            </Button>
            <Button
              variant={drawingMode === 'triangle' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDrawingMode('triangle')}
              className="flex flex-col items-center gap-1 h-12"
            >
              <TriangleIcon className="w-4 h-4" />
              <span className="text-xs">Triangle</span>
            </Button>
          </div>
        </div>

        {/* Brush Size */}
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">
            Brush Size: {brushSize}px
          </label>
          <Slider
            value={[brushSize]}
            onValueChange={(value) => setBrushSize(value[0])}
            max={50}
            min={1}
            step={1}
            className="w-full"
          />
        </div>

        {/* Brush Color */}
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">Brush Color</label>
          <div className="flex gap-2">
            <input
              type="color"
              value={brushColor}
              onChange={(e) => setBrushColor(e.target.value)}
              className="w-12 h-8 rounded border"
            />
            <input
              type="text"
              value={brushColor}
              onChange={(e) => setBrushColor(e.target.value)}
              className="flex-1 px-2 py-1 border rounded text-sm"
            />
          </div>
        </div>

        {/* Opacity */}
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">
            Opacity: {Math.round(brushOpacity * 100)}%
          </label>
          <Slider
            value={[brushOpacity]}
            onValueChange={(value) => setBrushOpacity(value[0])}
            max={1}
            min={0.1}
            step={0.05}
            className="w-full"
          />
        </div>

        {/* Drawing Info */}
        <div className="bg-gray-50 p-3 rounded-lg">
          <div className="text-sm text-gray-600">
            <div>Objects: {pathCount}</div>
            <div>Mode: {drawingMode}</div>
          </div>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={undo}
            disabled={undoStack.length === 0}
          >
            <Undo className="w-4 h-4 mr-1" />
            Undo
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={redo}
            disabled={redoStack.length === 0}
          >
            <Redo className="w-4 h-4 mr-1" />
            Redo
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={clearCanvas}
            disabled={pathCount === 0}
          >
            <Trash2 className="w-4 h-4 mr-1" />
            Clear
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={exportDrawing}
            disabled={pathCount === 0}
          >
            <Download className="w-4 h-4 mr-1" />
            Export
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Canvas, Path, Object as FabricObject } from 'fabric';
import { fabric } from 'fabric';
import { useToast } from '@/hooks/use-toast';
import { 
  PenTool,
  Brush,
  Eraser,
  Palette,
  Undo,
  Redo,
  Trash2,
  Download,
  Settings,
  Eye,
  EyeOff,
  Move,
  Hand,
  CircleDot,
  Square,
  Triangle,
  Minus,
  Plus,
  Layers,
  MousePointer
} from 'lucide-react';

interface DrawingToolProps {
  canvas: Canvas | null;
  onPathCreate?: (path: Path) => void;
}

type DrawingMode = 'free' | 'line' | 'arrow' | 'rectangle' | 'circle' | 'triangle';
type BrushType = 'pencil' | 'circle' | 'spray' | 'pattern' | 'texture';

interface DrawingState {
  isDrawing: boolean;
  startPoint: { x: number; y: number } | null;
  currentPath: fabric.Path | null;
  pathData: string;
  strokeHistory: string[];
}

export const DrawingTool: React.FC<DrawingToolProps> = ({
  canvas,
  onPathCreate
}) => {
  const { toast } = useToast();
  const drawingStateRef = useRef<DrawingState>({
    isDrawing: false,
    startPoint: null,
    currentPath: null,
    pathData: '',
    strokeHistory: []
  });

  // Drawing settings
  const [drawingMode, setDrawingMode] = useState<DrawingMode>('free');
  const [brushType, setBrushType] = useState<BrushType>('pencil');
  const [brushSize, setBrushSize] = useState(5);
  const [brushColor, setBrushColor] = useState('#000000');
  const [brushOpacity, setBrushOpacity] = useState(1);
  const [smoothing, setSmoothing] = useState(0.7);
  const [pressureSensitive, setPressureSensitive] = useState(false);
  
  // Eraser settings
  const [eraserSize, setEraserSize] = useState(10);
  const [eraserMode, setEraserMode] = useState<'path' | 'object'>('path');
  
  // Drawing state
  const [isDrawingActive, setIsDrawingActive] = useState(false);
  const [showBrushPreview, setShowBrushPreview] = useState(true);
  const [pathCount, setPathCount] = useState(0);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  useEffect(() => {
    if (!canvas) return;

    // Set up drawing mode
    canvas.isDrawingMode = drawingMode === 'free';
    
    if (canvas.freeDrawingBrush) {
      canvas.freeDrawingBrush.width = brushSize;
      canvas.freeDrawingBrush.color = brushColor;
      canvas.freeDrawingBrush.opacity = brushOpacity;
    }

    // Set up brush based on type
    setupBrushType();

    const handleMouseDown = (e: fabric.IEvent) => {
      if (!isDrawingActive || drawingMode === 'free') return;
      
      const pointer = canvas.getPointer(e.e);
      drawingStateRef.current.isDrawing = true;
      drawingStateRef.current.startPoint = { x: pointer.x, y: pointer.y };
      
      if (drawingMode === 'line' || drawingMode === 'arrow') {
        startLineDrawing(pointer);
      } else {
        startShapeDrawing(pointer);
      }
    };

    const handleMouseMove = (e: fabric.IEvent) => {
      if (!isDrawingActive || !drawingStateRef.current.isDrawing || drawingMode === 'free') return;
      
      const pointer = canvas.getPointer(e.e);
      
      if (drawingMode === 'line' || drawingMode === 'arrow') {
        updateLineDrawing(pointer);
      } else {
        updateShapeDrawing(pointer);
      }
    };

    const handleMouseUp = (e: fabric.IEvent) => {
      if (!isDrawingActive || !drawingStateRef.current.isDrawing || drawingMode === 'free') return;
      
      const pointer = canvas.getPointer(e.e);
      finishDrawing(pointer);
      drawingStateRef.current.isDrawing = false;
      drawingStateRef.current.startPoint = null;
    };

    const handlePathCreated = (e: fabric.IEvent) => {
      if (drawingMode === 'free') {
        const path = e.path;
        setPathCount(prev => prev + 1);
        
        // Add to undo stack
        setUndoStack(prev => [...prev, JSON.stringify(canvas.toJSON())]);
        setRedoStack([]);
        
        if (onPathCreate) {
          onPathCreate(path);
        }
      }
    };

    canvas.on('mouse:down', handleMouseDown);
    canvas.on('mouse:move', handleMouseMove);
    canvas.on('mouse:up', handleMouseUp);
    canvas.on('path:created', handlePathCreated);

    return () => {
      canvas.off('mouse:down', handleMouseDown);
      canvas.off('mouse:move', handleMouseMove);
      canvas.off('mouse:up', handleMouseUp);
      canvas.off('path:created', handlePathCreated);
    };
  }, [canvas, drawingMode, brushSize, brushColor, brushOpacity, isDrawingActive, onPathCreate, setupBrushType, startLineDrawing, updateLineDrawing, updateShapeDrawing, finishDrawing]);

  const setupBrushType = () => {
    if (!canvas) return;

    switch (brushType) {
      case 'pencil':
        canvas.freeDrawingBrush = new fabric.PencilBrush(canvas);
        break;
      case 'circle':
        canvas.freeDrawingBrush = new fabric.CircleBrush(canvas);
        break;
      case 'spray':
        canvas.freeDrawingBrush = new fabric.SprayBrush(canvas);
        if (canvas.freeDrawingBrush) {
          (canvas.freeDrawingBrush as fabric.SprayBrush).width = brushSize * 2;
          (canvas.freeDrawingBrush as fabric.SprayBrush).density = 20;
        }
        break;
      case 'pattern': {
        // Custom pattern brush
        const patternBrush = new fabric.PatternBrush(canvas);
        const patternCanvas = document.createElement('canvas');
        patternCanvas.width = patternCanvas.height = 10;
        const patternCtx = patternCanvas.getContext('2d')!;
        patternCtx.fillStyle = brushColor;
        patternCtx.fillRect(0, 0, 5, 5);
        patternCtx.fillRect(5, 5, 5, 5);
        patternBrush.source = patternCanvas;
        canvas.freeDrawingBrush = patternBrush;
        break;
      }
      default:
        canvas.freeDrawingBrush = new fabric.PencilBrush(canvas);
    }

    if (canvas.freeDrawingBrush) {
      canvas.freeDrawingBrush.width = brushSize;
      canvas.freeDrawingBrush.color = brushColor;
      canvas.freeDrawingBrush.opacity = brushOpacity;
    }
  };

  const startLineDrawing = (pointer: { x: number; y: number }) => {
    if (!canvas || !drawingStateRef.current.startPoint) return;

    const line = new fabric.Line([
      drawingStateRef.current.startPoint.x,
      drawingStateRef.current.startPoint.y,
      pointer.x,
      pointer.y
    ], {
      stroke: brushColor,
      strokeWidth: brushSize,
      opacity: brushOpacity,
      selectable: false,
      strokeLineCap: 'round'
    });

    (line as fabric.Object).set('isDrawingPreview', true);
    drawingStateRef.current.currentPath = line;
    canvas.add(line);
    canvas.renderAll();
  };

  const updateLineDrawing = (pointer: { x: number; y: number }) => {
    if (!canvas || !drawingStateRef.current.currentPath || !drawingStateRef.current.startPoint) return;

    canvas.remove(drawingStateRef.current.currentPath);
    
    let line;
    if (drawingMode === 'arrow') {
      // Create arrow by combining line with arrowhead
      const angle = Math.atan2(
        pointer.y - drawingStateRef.current.startPoint.y,
        pointer.x - drawingStateRef.current.startPoint.x
      );
      
      const arrowLength = 15;
      const arrowAngle = Math.PI / 6;
      
      const x1 = pointer.x - arrowLength * Math.cos(angle - arrowAngle);
      const y1 = pointer.y - arrowLength * Math.sin(angle - arrowAngle);
      const x2 = pointer.x - arrowLength * Math.cos(angle + arrowAngle);
      const y2 = pointer.y - arrowLength * Math.sin(angle + arrowAngle);
      
      const pathData = `M ${drawingStateRef.current.startPoint.x} ${drawingStateRef.current.startPoint.y} L ${pointer.x} ${pointer.y} M ${x1} ${y1} L ${pointer.x} ${pointer.y} L ${x2} ${y2}`;
      
      line = new fabric.Path(pathData, {
        stroke: brushColor,
        strokeWidth: brushSize,
        opacity: brushOpacity,
        selectable: false,
        fill: '',
        strokeLineCap: 'round',
        strokeLineJoin: 'round'
      });
    } else {
      line = new fabric.Line([
        drawingStateRef.current.startPoint.x,
        drawingStateRef.current.startPoint.y,
        pointer.x,
        pointer.y
      ], {
        stroke: brushColor,
        strokeWidth: brushSize,
        opacity: brushOpacity,
        selectable: false,
        strokeLineCap: 'round'
      });
    }

    (line as fabric.Object).set('isDrawingPreview', true);
    drawingStateRef.current.currentPath = line;
    canvas.add(line);
    canvas.renderAll();
  };

  const startShapeDrawing = (pointer: { x: number; y: number }) => {
    // Implementation for shape drawing start
  };

  const updateShapeDrawing = (pointer: { x: number; y: number }) => {
    if (!canvas || !drawingStateRef.current.currentPath || !drawingStateRef.current.startPoint) return;

    canvas.remove(drawingStateRef.current.currentPath);
    
    const width = Math.abs(pointer.x - drawingStateRef.current.startPoint.x);
    const height = Math.abs(pointer.y - drawingStateRef.current.startPoint.y);
    const left = Math.min(drawingStateRef.current.startPoint.x, pointer.x);
    const top = Math.min(drawingStateRef.current.startPoint.y, pointer.y);

    let shape: FabricObject;

    switch (drawingMode) {
      case 'rectangle':
        shape = new fabric.Rect({
          left, top, width, height,
          stroke: brushColor,
          strokeWidth: brushSize,
          fill: 'transparent',
          opacity: brushOpacity,
          selectable: false
        });
        break;
      case 'circle':
        const radius = Math.min(width, height) / 2;
        shape = new fabric.Circle({
          left: left + radius,
          top: top + radius,
          radius,
          stroke: brushColor,
          strokeWidth: brushSize,
          fill: 'transparent',
          opacity: brushOpacity,
          selectable: false,
          originX: 'center',
          originY: 'center'
        });
        break;
      case 'triangle':
        shape = new fabric.Triangle({
          left, top, width, height,
          stroke: brushColor,
          strokeWidth: brushSize,
          fill: 'transparent',
          opacity: brushOpacity,
          selectable: false
        });
        break;
      default:
        return;
    }

    (shape as any).isDrawingPreview = true;
    drawingStateRef.current.currentPath = shape;
    canvas.add(shape);
    canvas.renderAll();
  };

  const finishDrawing = (pointer: { x: number; y: number }) => {
    if (!canvas || !drawingStateRef.current.currentPath) return;

    // Remove preview
    canvas.remove(drawingStateRef.current.currentPath);
    
    // Create final object
    (drawingStateRef.current.currentPath as any).selectable = true;
    delete (drawingStateRef.current.currentPath as any).isDrawingPreview;
    
    canvas.add(drawingStateRef.current.currentPath);
    canvas.setActiveObject(drawingStateRef.current.currentPath);
    canvas.renderAll();

    // Add to undo stack
    setUndoStack(prev => [...prev, JSON.stringify(canvas.toJSON())]);
    setRedoStack([]);
    setPathCount(prev => prev + 1);

    if (onPathCreate && drawingStateRef.current.currentPath instanceof fabric.Path) {
      onPathCreate(drawingStateRef.current.currentPath);
    }

    drawingStateRef.current.currentPath = null;

    toast({
      title: "Drawing Complete",
      description: `${drawingMode} has been created`,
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
              variant={drawingMode === 'arrow' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDrawingMode('arrow')}
              className="flex flex-col items-center gap-1 h-12"
            >
              <Move className="w-4 h-4" />
              <span className="text-xs">Arrow</span>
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
              <Triangle className="w-4 h-4" />
              <span className="text-xs">Triangle</span>
            </Button>
          </div>
        </div>

        {/* Brush Settings */}
        {drawingMode === 'free' && (
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Brush Type</label>
            <Select value={brushType} onValueChange={(value: BrushType) => setBrushType(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pencil">Pencil</SelectItem>
                <SelectItem value="circle">Circle</SelectItem>
                <SelectItem value="spray">Spray</SelectItem>
                <SelectItem value="pattern">Pattern</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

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

        {/* Smoothing (for free drawing) */}
        {drawingMode === 'free' && (
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">
              Smoothing: {Math.round(smoothing * 100)}%
            </label>
            <Slider
              value={[smoothing]}
              onValueChange={(value) => setSmoothing(value[0])}
              max={1}
              min={0}
              step={0.05}
              className="w-full"
            />
          </div>
        )}

        {/* Drawing Info */}
        <div className="bg-gray-50 p-3 rounded-lg">
          <div className="text-sm text-gray-600">
            <div>Paths: {pathCount}</div>
            <div>Mode: {drawingMode}</div>
            {drawingMode === 'free' && <div>Brush: {brushType}</div>}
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

        {/* Settings */}
        <div className="border-t pt-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700">Show Preview</label>
            <Button
              variant={showBrushPreview ? 'default' : 'outline'}
              size="sm"
              onClick={() => setShowBrushPreview(!showBrushPreview)}
            >
              {showBrushPreview ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
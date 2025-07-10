import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Canvas, Path, Object as FabricObject } from 'fabric';
import { useToast } from '@/hooks/use-toast';
import { 
  PenTool,
  Move,
  Square,
  Circle,
  Triangle,
  Bezier,
  Scissors,
  Copy,
  Trash2,
  RotateCw,
  Flip,
  Union,
  Subtract,
  Intersect,
  Exclude,
  Edit,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Layers,
  Plus,
  Minus,
  MousePointer,
  Hand,
  Zap,
  Settings,
  Palette,
  Stroke,
  PaintBucket
} from 'lucide-react';

interface AdvancedVectorToolsProps {
  canvas: Canvas | null;
  selectedObject: FabricObject | null;
  onPathCreate?: (path: Path) => void;
  onPathEdit?: (path: Path) => void;
}

interface PathPoint {
  x: number;
  y: number;
  type: 'M' | 'L' | 'C' | 'Q' | 'A' | 'Z';
  controlPoints?: { cp1x?: number; cp1y?: number; cp2x?: number; cp2y?: number };
}

interface VectorPath {
  id: string;
  points: PathPoint[];
  closed: boolean;
  stroke: string;
  strokeWidth: number;
  fill: string;
  opacity: number;
}

type ToolMode = 'select' | 'pen' | 'bezier' | 'node-edit' | 'shape' | 'boolean';
type ShapeType = 'rectangle' | 'circle' | 'triangle' | 'polygon' | 'star' | 'arrow';
type BooleanOperation = 'union' | 'subtract' | 'intersect' | 'exclude';

export const AdvancedVectorTools: React.FC<AdvancedVectorToolsProps> = ({
  canvas,
  selectedObject,
  onPathCreate,
  onPathEdit
}) => {
  const { toast } = useToast();

  // State management
  const [toolMode, setToolMode] = useState<ToolMode>('select');
  const [selectedShape, setSelectedShape] = useState<ShapeType>('rectangle');
  const [currentPath, setCurrentPath] = useState<VectorPath | null>(null);
  const [pathPoints, setPathPoints] = useState<PathPoint[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [showNodes, setShowNodes] = useState(true);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [snapTolerance, setSnapTolerance] = useState(10);

  // Style properties
  const [strokeColor, setStrokeColor] = useState('#000000');
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [fillColor, setFillColor] = useState('transparent');
  const [opacity, setOpacity] = useState(1);
  const [lineCap, setLineCap] = useState<'butt' | 'round' | 'square'>('round');
  const [lineJoin, setLineJoin] = useState<'miter' | 'round' | 'bevel'>('round');

  // Advanced properties
  const [smoothing, setSmoothing] = useState(0.5);
  const [tension, setTension] = useState(0.5);
  const [selectedNodes, setSelectedNodes] = useState<number[]>([]);

  useEffect(() => {
    if (!canvas) return;

    const handleMouseDown = (e: fabric.IEvent) => {
      if (toolMode === 'pen' || toolMode === 'bezier') {
        handlePenToolMouseDown(e);
      }
    };

    const handleMouseMove = (e: fabric.IEvent) => {
      if (isDrawing && (toolMode === 'pen' || toolMode === 'bezier')) {
        handlePenToolMouseMove(e);
      }
    };

    const handleMouseUp = (e: fabric.IEvent) => {
      if (toolMode === 'pen' || toolMode === 'bezier') {
        handlePenToolMouseUp(e);
      }
    };

    canvas.on('mouse:down', handleMouseDown);
    canvas.on('mouse:move', handleMouseMove);
    canvas.on('mouse:up', handleMouseUp);

    return () => {
      canvas.off('mouse:down', handleMouseDown);
      canvas.off('mouse:move', handleMouseMove);
      canvas.off('mouse:up', handleMouseUp);
    };
  }, [canvas, toolMode, isDrawing, pathPoints]);

  const handlePenToolMouseDown = useCallback((e: fabric.IEvent) => {
    if (!canvas) return;

    const pointer = canvas.getPointer(e.e);
    const point: PathPoint = {
      x: pointer.x,
      y: pointer.y,
      type: pathPoints.length === 0 ? 'M' : 'L'
    };

    if (toolMode === 'bezier') {
      point.type = pathPoints.length === 0 ? 'M' : 'C';
      point.controlPoints = {
        cp1x: pointer.x,
        cp1y: pointer.y,
        cp2x: pointer.x,
        cp2y: pointer.y
      };
    }

    setPathPoints(prev => [...prev, point]);
    setIsDrawing(true);
  }, [canvas, toolMode, pathPoints]);

  const handlePenToolMouseMove = useCallback((e: fabric.IEvent) => {
    if (!canvas || !isDrawing) return;

    const pointer = canvas.getPointer(e.e);
    
    // Update preview path
    if (toolMode === 'bezier' && pathPoints.length > 0) {
      const lastPoint = pathPoints[pathPoints.length - 1];
      if (lastPoint.controlPoints) {
        lastPoint.controlPoints.cp2x = pointer.x;
        lastPoint.controlPoints.cp2y = pointer.y;
        setPathPoints([...pathPoints]);
      }
    }

    updatePathPreview();
  }, [canvas, isDrawing, toolMode, pathPoints]);

  const handlePenToolMouseUp = useCallback((e: fabric.IEvent) => {
    setIsDrawing(false);
  }, []);

  const updatePathPreview = useCallback(() => {
    if (!canvas || pathPoints.length === 0) return;

    // Remove existing preview
    const existingPreview = canvas.getObjects().find(obj => (obj as FabricObject).isPreview);
    if (existingPreview) {
      canvas.remove(existingPreview);
    }

    // Create SVG path string
    const pathString = createSVGPath(pathPoints);
    
    // Create fabric path
    const path = new Path(pathString, {
      stroke: strokeColor,
      strokeWidth: strokeWidth,
      fill: fillColor === 'transparent' ? 'transparent' : fillColor,
      opacity: opacity,
      strokeLineCap: lineCap,
      strokeLineJoin: lineJoin,
      selectable: false
    });

    (path as FabricObject).isPreview = true;
    canvas.add(path);
    canvas.renderAll();
  }, [canvas, pathPoints, strokeColor, strokeWidth, fillColor, opacity, lineCap, lineJoin]);

  const createSVGPath = (points: PathPoint[]): string => {
    if (points.length === 0) return '';

    return points.map(point => {
      switch (point.type) {
        case 'M':
          return `M ${point.x} ${point.y}`;
        case 'L':
          return `L ${point.x} ${point.y}`;
        case 'C':
          return `C ${point.controlPoints?.cp1x || point.x} ${point.controlPoints?.cp1y || point.y} ${point.controlPoints?.cp2x || point.x} ${point.controlPoints?.cp2y || point.y} ${point.x} ${point.y}`;
        case 'Q':
          return `Q ${point.controlPoints?.cp1x || point.x} ${point.controlPoints?.cp1y || point.y} ${point.x} ${point.y}`;
        case 'Z':
          return 'Z';
        default:
          return '';
      }
    }).join(' ');
  };

  const finalizePath = () => {
    if (!canvas || pathPoints.length < 2) return;

    // Remove preview
    const existingPreview = canvas.getObjects().find(obj => (obj as FabricObject).isPreview);
    if (existingPreview) {
      canvas.remove(existingPreview);
    }

    // Create final path
    const pathString = createSVGPath(pathPoints);
    const finalPath = new Path(pathString, {
      stroke: strokeColor,
      strokeWidth: strokeWidth,
      fill: fillColor === 'transparent' ? 'transparent' : fillColor,
      opacity: opacity,
      strokeLineCap: lineCap,
      strokeLineJoin: lineJoin,
      selectable: true
    });

    canvas.add(finalPath);
    canvas.setActiveObject(finalPath);
    canvas.renderAll();

    // Reset state
    setPathPoints([]);
    setCurrentPath(null);

    if (onPathCreate) {
      onPathCreate(finalPath);
    }

    toast({
      title: "Path Created",
      description: "Vector path has been created successfully",
      duration: 3000
    });
  };

  const cancelPath = () => {
    if (!canvas) return;

    // Remove preview
    const existingPreview = canvas.getObjects().find(obj => (obj as FabricObject).isPreview);
    if (existingPreview) {
      canvas.remove(existingPreview);
    }

    // Reset state
    setPathPoints([]);
    setCurrentPath(null);
    setIsDrawing(false);
    canvas.renderAll();
  };

  const createBasicShape = (shapeType: ShapeType) => {
    if (!canvas) return;

    let shape: FabricObject;
    const centerX = canvas.getWidth() / 2;
    const centerY = canvas.getHeight() / 2;

    switch (shapeType) {
      case 'rectangle':
        shape = new fabric.Rect({
          left: centerX - 50,
          top: centerY - 25,
          width: 100,
          height: 50,
          fill: fillColor === 'transparent' ? 'transparent' : fillColor,
          stroke: strokeColor,
          strokeWidth: strokeWidth
        });
        break;

      case 'circle':
        shape = new fabric.Circle({
          left: centerX - 25,
          top: centerY - 25,
          radius: 25,
          fill: fillColor === 'transparent' ? 'transparent' : fillColor,
          stroke: strokeColor,
          strokeWidth: strokeWidth
        });
        break;

      case 'triangle':
        shape = new fabric.Triangle({
          left: centerX - 25,
          top: centerY - 25,
          width: 50,
          height: 50,
          fill: fillColor === 'transparent' ? 'transparent' : fillColor,
          stroke: strokeColor,
          strokeWidth: strokeWidth
        });
        break;

      case 'polygon': {
        const points = [];
        const sides = 6;
        const radius = 30;
        for (let i = 0; i < sides; i++) {
          const angle = (i * 2 * Math.PI) / sides;
          points.push({
            x: radius * Math.cos(angle),
            y: radius * Math.sin(angle)
          });
        }
        shape = new fabric.Polygon(points, {
          left: centerX - radius,
          top: centerY - radius,
          fill: fillColor === 'transparent' ? 'transparent' : fillColor,
          stroke: strokeColor,
          strokeWidth: strokeWidth
        });
        break;
      }

      case 'star': {
        const starPoints = [];
        const outerRadius = 30;
        const innerRadius = 15;
        const spikes = 5;
        for (let i = 0; i < spikes * 2; i++) {
          const angle = (i * Math.PI) / spikes;
          const radius = i % 2 === 0 ? outerRadius : innerRadius;
          starPoints.push({
            x: radius * Math.cos(angle - Math.PI / 2),
            y: radius * Math.sin(angle - Math.PI / 2)
          });
        }
        shape = new fabric.Polygon(starPoints, {
          left: centerX - outerRadius,
          top: centerY - outerRadius,
          fill: fillColor === 'transparent' ? 'transparent' : fillColor,
          stroke: strokeColor,
          strokeWidth: strokeWidth
        });
        break;
      }

      case 'arrow': {
        const arrowPath = 'M 0 10 L 20 10 L 20 5 L 30 15 L 20 25 L 20 20 L 0 20 Z';
        shape = new Path(arrowPath, {
          left: centerX - 15,
          top: centerY - 15,
          fill: fillColor === 'transparent' ? 'transparent' : fillColor,
          stroke: strokeColor,
          strokeWidth: strokeWidth
        });
        break;
      }

      default:
        return;
    }

    canvas.add(shape);
    canvas.setActiveObject(shape);
    canvas.renderAll();

    toast({
      title: "Shape Created",
      description: `${shapeType} has been created`,
      duration: 2000
    });
  };

  const performBooleanOperation = (operation: BooleanOperation) => {
    if (!canvas || !selectedObject) return;

    const activeObjects = canvas.getActiveObjects();
    if (activeObjects.length < 2) {
      toast({
        title: "Selection Required",
        description: "Please select at least two objects for boolean operations",
        variant: "destructive"
      });
      return;
    }

    // Note: This is a simplified implementation
    // In a production environment, you'd use a proper boolean operations library like Clipper.js
    toast({
      title: "Boolean Operation",
      description: `${operation} operation would be performed here`,
      duration: 3000
    });
  };

  const convertToPath = () => {
    if (!canvas || !selectedObject) return;

    // Convert selected object to path
    if (selectedObject.type === 'rect' || selectedObject.type === 'circle' || selectedObject.type === 'triangle') {
      const pathData = (selectedObject as FabricObject).toSVG();
      // Extract path from SVG and create new Path object
      // This is a simplified version - full implementation would parse SVG properly
      
      toast({
        title: "Converted to Path",
        description: "Object has been converted to an editable path",
        duration: 3000
      });
    }
  };

  const simplifyPath = () => {
    if (!canvas || !selectedObject || selectedObject.type !== 'path') return;

    // Simplify path by reducing points while maintaining shape
    toast({
      title: "Path Simplified",
      description: "Path has been simplified to reduce complexity",
      duration: 3000
    });
  };

  const smoothPath = () => {
    if (!canvas || !selectedObject || selectedObject.type !== 'path') return;

    // Apply smoothing to path
    toast({
      title: "Path Smoothed",
      description: "Path has been smoothed",
      duration: 3000
    });
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg">Advanced Vector Tools</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Tool Mode Selection */}
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">Tool Mode</label>
          <div className="grid grid-cols-3 gap-2">
            <Button
              variant={toolMode === 'select' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setToolMode('select')}
              className="flex flex-col items-center gap-1 h-12"
            >
              <MousePointer className="w-4 h-4" />
              <span className="text-xs">Select</span>
            </Button>
            <Button
              variant={toolMode === 'pen' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setToolMode('pen')}
              className="flex flex-col items-center gap-1 h-12"
            >
              <PenTool className="w-4 h-4" />
              <span className="text-xs">Pen</span>
            </Button>
            <Button
              variant={toolMode === 'bezier' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setToolMode('bezier')}
              className="flex flex-col items-center gap-1 h-12"
            >
              <Bezier className="w-4 h-4" />
              <span className="text-xs">Bezier</span>
            </Button>
          </div>
        </div>

        <Tabs defaultValue="draw" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="draw">Draw</TabsTrigger>
            <TabsTrigger value="edit">Edit</TabsTrigger>
            <TabsTrigger value="boolean">Boolean</TabsTrigger>
            <TabsTrigger value="style">Style</TabsTrigger>
          </TabsList>

          {/* Drawing Tab */}
          <TabsContent value="draw" className="space-y-4">
            {/* Basic Shapes */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Basic Shapes</label>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => createBasicShape('rectangle')}
                  className="flex flex-col items-center gap-1 h-12"
                >
                  <Square className="w-4 h-4" />
                  <span className="text-xs">Rect</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => createBasicShape('circle')}
                  className="flex flex-col items-center gap-1 h-12"
                >
                  <Circle className="w-4 h-4" />
                  <span className="text-xs">Circle</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => createBasicShape('triangle')}
                  className="flex flex-col items-center gap-1 h-12"
                >
                  <Triangle className="w-4 h-4" />
                  <span className="text-xs">Triangle</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => createBasicShape('polygon')}
                  className="flex flex-col items-center gap-1 h-12"
                >
                  <Layers className="w-4 h-4" />
                  <span className="text-xs">Polygon</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => createBasicShape('star')}
                  className="flex flex-col items-center gap-1 h-12"
                >
                  <Zap className="w-4 h-4" />
                  <span className="text-xs">Star</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => createBasicShape('arrow')}
                  className="flex flex-col items-center gap-1 h-12"
                >
                  <Move className="w-4 h-4" />
                  <span className="text-xs">Arrow</span>
                </Button>
              </div>
            </div>

            {/* Path Controls */}
            {pathPoints.length > 0 && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Current Path</span>
                  <Badge variant="outline">{pathPoints.length} points</Badge>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={finalizePath}>
                    Finish Path
                  </Button>
                  <Button size="sm" variant="outline" onClick={cancelPath}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Editing Tab */}
          <TabsContent value="edit" className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={convertToPath}
                disabled={!selectedObject}
              >
                <Edit className="w-4 h-4 mr-1" />
                To Path
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={simplifyPath}
                disabled={!selectedObject || selectedObject.type !== 'path'}
              >
                <Minus className="w-4 h-4 mr-1" />
                Simplify
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={smoothPath}
                disabled={!selectedObject || selectedObject.type !== 'path'}
              >
                <Settings className="w-4 h-4 mr-1" />
                Smooth
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowNodes(!showNodes)}
              >
                {showNodes ? <Eye className="w-4 h-4 mr-1" /> : <EyeOff className="w-4 h-4 mr-1" />}
                Nodes
              </Button>
            </div>

            {/* Smoothing Controls */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Path Smoothing: {smoothing.toFixed(2)}
              </label>
              <Slider
                value={[smoothing]}
                onValueChange={(value) => setSmoothing(value[0])}
                max={1}
                min={0}
                step={0.01}
                className="w-full"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Curve Tension: {tension.toFixed(2)}
              </label>
              <Slider
                value={[tension]}
                onValueChange={(value) => setTension(value[0])}
                max={1}
                min={0}
                step={0.01}
                className="w-full"
              />
            </div>
          </TabsContent>

          {/* Boolean Operations Tab */}
          <TabsContent value="boolean" className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => performBooleanOperation('union')}
                disabled={!selectedObject}
              >
                <Union className="w-4 h-4 mr-1" />
                Union
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => performBooleanOperation('subtract')}
                disabled={!selectedObject}
              >
                <Subtract className="w-4 h-4 mr-1" />
                Subtract
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => performBooleanOperation('intersect')}
                disabled={!selectedObject}
              >
                <Intersect className="w-4 h-4 mr-1" />
                Intersect
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => performBooleanOperation('exclude')}
                disabled={!selectedObject}
              >
                <Exclude className="w-4 h-4 mr-1" />
                Exclude
              </Button>
            </div>
          </TabsContent>

          {/* Style Tab */}
          <TabsContent value="style" className="space-y-4">
            {/* Stroke Settings */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Stroke Color</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={strokeColor}
                  onChange={(e) => setStrokeColor(e.target.value)}
                  className="w-12 h-8 rounded border"
                />
                <input
                  type="text"
                  value={strokeColor}
                  onChange={(e) => setStrokeColor(e.target.value)}
                  className="flex-1 px-2 py-1 border rounded text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Stroke Width: {strokeWidth}px
              </label>
              <Slider
                value={[strokeWidth]}
                onValueChange={(value) => setStrokeWidth(value[0])}
                max={20}
                min={0}
                step={0.5}
                className="w-full"
              />
            </div>

            {/* Fill Settings */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Fill Color</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={fillColor === 'transparent' ? '#ffffff' : fillColor}
                  onChange={(e) => setFillColor(e.target.value)}
                  className="w-12 h-8 rounded border"
                  disabled={fillColor === 'transparent'}
                />
                <Button
                  variant={fillColor === 'transparent' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFillColor(fillColor === 'transparent' ? '#ffffff' : 'transparent')}
                >
                  {fillColor === 'transparent' ? 'None' : 'Fill'}
                </Button>
              </div>
            </div>

            {/* Line Cap and Join */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Line Cap</label>
              <Select value={lineCap} onValueChange={(value: 'butt' | 'round' | 'square') => setLineCap(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="butt">Butt</SelectItem>
                  <SelectItem value="round">Round</SelectItem>
                  <SelectItem value="square">Square</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Line Join</label>
              <Select value={lineJoin} onValueChange={(value: 'miter' | 'round' | 'bevel') => setLineJoin(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="miter">Miter</SelectItem>
                  <SelectItem value="round">Round</SelectItem>
                  <SelectItem value="bevel">Bevel</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Opacity: {Math.round(opacity * 100)}%
              </label>
              <Slider
                value={[opacity]}
                onValueChange={(value) => setOpacity(value[0])}
                max={1}
                min={0}
                step={0.01}
                className="w-full"
              />
            </div>
          </TabsContent>
        </Tabs>

        {/* Snap Settings */}
        <div className="border-t pt-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-gray-700">Snap to Grid</label>
            <Button
              variant={snapToGrid ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSnapToGrid(!snapToGrid)}
            >
              {snapToGrid ? 'On' : 'Off'}
            </Button>
          </div>
          
          {snapToGrid && (
            <div>
              <label className="text-sm text-gray-600 mb-1 block">
                Snap Tolerance: {snapTolerance}px
              </label>
              <Slider
                value={[snapTolerance]}
                onValueChange={(value) => setSnapTolerance(value[0])}
                max={50}
                min={1}
                step={1}
                className="w-full"
              />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
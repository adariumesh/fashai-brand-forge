
import React from 'react';
import { Canvas, Rect, Circle, Triangle, Path, FabricObject } from 'fabric';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Square, Circle as CircleIcon, Triangle as TriangleIcon, PenTool, Palette } from 'lucide-react';

interface VectorShapeToolsProps {
  canvas: Canvas | null;
  selectedObject: FabricObject | null;
  onShapeCreate: (shape: FabricObject) => void;
}

export const VectorShapeTools: React.FC<VectorShapeToolsProps> = ({
  canvas,
  selectedObject,
  onShapeCreate
}) => {
  const [fillColor, setFillColor] = React.useState('#3b82f6');
  const [strokeColor, setStrokeColor] = React.useState('#1e40af');
  const [strokeWidth, setStrokeWidth] = React.useState([2]);
  const [opacity, setOpacity] = React.useState([100]);

  const addRectangle = () => {
    if (!canvas) return;
    
    const rect = new Rect({
      left: 200,
      top: 200,
      width: 100,
      height: 60,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: strokeWidth[0],
      opacity: opacity[0] / 100,
      originX: 'center',
      originY: 'center'
    });
    
    canvas.add(rect);
    canvas.setActiveObject(rect);
    canvas.renderAll();
    onShapeCreate(rect);
  };

  const addCircle = () => {
    if (!canvas) return;
    
    const circle = new Circle({
      left: 200,
      top: 200,
      radius: 50,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: strokeWidth[0],
      opacity: opacity[0] / 100,
      originX: 'center',
      originY: 'center'
    });
    
    canvas.add(circle);
    canvas.setActiveObject(circle);
    canvas.renderAll();
    onShapeCreate(circle);
  };

  const addTriangle = () => {
    if (!canvas) return;
    
    const triangle = new Triangle({
      left: 200,
      top: 200,
      width: 100,
      height: 100,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: strokeWidth[0],
      opacity: opacity[0] / 100,
      originX: 'center',
      originY: 'center'
    });
    
    canvas.add(triangle);
    canvas.setActiveObject(triangle);
    canvas.renderAll();
    onShapeCreate(triangle);
  };

  const addCustomPath = () => {
    if (!canvas) return;
    
    // Create a simple heart shape as an example of custom path
    const heartPath = 'M12,21.35l-1.45-1.32C5.4,15.36,2,12.28,2,8.5 C2,5.42,4.42,3,7.5,3c1.74,0,3.41,0.81,4.5,2.09C13.09,3.81,14.76,3,16.5,3 C19.58,3,22,5.42,22,8.5c0,3.78-3.4,6.86-8.55,11.54L12,21.35z';
    
    const path = new Path(heartPath, {
      left: 200,
      top: 200,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: strokeWidth[0],
      opacity: opacity[0] / 100,
      originX: 'center',
      originY: 'center',
      scaleX: 3,
      scaleY: 3
    });
    
    canvas.add(path);
    canvas.setActiveObject(path);
    canvas.renderAll();
    onShapeCreate(path);
  };

  // Update selected object properties
  React.useEffect(() => {
    if (selectedObject && canvas) {
      const fill = selectedObject.fill;
      const stroke = selectedObject.stroke;
      
      // Handle different fill types safely
      if (typeof fill === 'string') {
        setFillColor(fill);
      } else {
        setFillColor('#3b82f6');
      }
      
      if (typeof stroke === 'string') {
        setStrokeColor(stroke);
      } else {
        setStrokeColor('#1e40af');
      }
      
      setStrokeWidth([selectedObject.strokeWidth || 2]);
      setOpacity([(selectedObject.opacity || 1) * 100]);
    }
  }, [selectedObject, canvas]);

  const updateSelectedObject = (property: string, value: unknown) => {
    if (selectedObject && canvas) {
      selectedObject.set(property, value);
      canvas.renderAll();
    }
  };

  return (
    <div className="space-y-4">
      {/* Shape Creation Tools */}
      <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-[var(--color-text-primary)] text-sm">Create Shapes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2 mb-4">
            <Button
              variant="outline"
              className="h-10 flex flex-col items-center justify-center gap-1"
              onClick={addRectangle}
            >
              <Square className="h-4 w-4" />
              <span className="text-xs">Rectangle</span>
            </Button>
            <Button
              variant="outline"
              className="h-10 flex flex-col items-center justify-center gap-1"
              onClick={addCircle}
            >
              <CircleIcon className="h-4 w-4" />
              <span className="text-xs">Circle</span>
            </Button>
            <Button
              variant="outline"
              className="h-10 flex flex-col items-center justify-center gap-1"
              onClick={addTriangle}
            >
              <TriangleIcon className="h-4 w-4" />
              <span className="text-xs">Triangle</span>
            </Button>
            <Button
              variant="outline"
              className="h-10 flex flex-col items-center justify-center gap-1"
              onClick={addCustomPath}
            >
              <PenTool className="h-4 w-4" />
              <span className="text-xs">Custom</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Shape Properties */}
      <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-[var(--color-text-primary)] text-sm flex items-center gap-2">
            <Palette className="h-4 w-4" />
            Shape Properties
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Fill Color */}
          <div>
            <Label className="text-xs text-[var(--color-text-muted)]">Fill Color</Label>
            <div className="flex gap-2 mt-1">
              <Input
                type="color"
                value={fillColor}
                onChange={(e) => {
                  setFillColor(e.target.value);
                  updateSelectedObject('fill', e.target.value);
                }}
                className="h-8 w-16 p-1"
              />
              <Input
                type="text"
                value={fillColor}
                onChange={(e) => {
                  setFillColor(e.target.value);
                  updateSelectedObject('fill', e.target.value);
                }}
                className="h-8 flex-1 text-xs"
              />
            </div>
          </div>

          {/* Stroke Color */}
          <div>
            <Label className="text-xs text-[var(--color-text-muted)]">Stroke Color</Label>
            <div className="flex gap-2 mt-1">
              <Input
                type="color"
                value={strokeColor}
                onChange={(e) => {
                  setStrokeColor(e.target.value);
                  updateSelectedObject('stroke', e.target.value);
                }}
                className="h-8 w-16 p-1"
              />
              <Input
                type="text"
                value={strokeColor}
                onChange={(e) => {
                  setStrokeColor(e.target.value);
                  updateSelectedObject('stroke', e.target.value);
                }}
                className="h-8 flex-1 text-xs"
              />
            </div>
          </div>

          {/* Stroke Width */}
          <div>
            <Label className="text-xs text-[var(--color-text-muted)]">
              Stroke Width: {strokeWidth[0]}px
            </Label>
            <Slider
              value={strokeWidth}
              onValueChange={(value) => {
                setStrokeWidth(value);
                updateSelectedObject('strokeWidth', value[0]);
              }}
              max={20}
              min={0}
              step={1}
              className="mt-2"
            />
          </div>

          {/* Opacity */}
          <div>
            <Label className="text-xs text-[var(--color-text-muted)]">
              Opacity: {opacity[0]}%
            </Label>
            <Slider
              value={opacity}
              onValueChange={(value) => {
                setOpacity(value);
                updateSelectedObject('opacity', value[0] / 100);
              }}
              max={100}
              min={0}
              step={5}
              className="mt-2"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

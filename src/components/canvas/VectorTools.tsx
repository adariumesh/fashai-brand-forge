
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
// import { Separator } from '@/components/ui/separator';
import { 
  PenTool, 
  Square, 
  Circle, 
  Triangle, 
  Star, 
  Minus,
  Shapes,
  Palette,
  Move3D
} from 'lucide-react';
import { Canvas, Object as FabricObject } from 'fabric';
import { createVector, createVectorPath } from '@/utils/vectorGraphics';
import { logger } from '@/utils/logger';

interface VectorToolsProps {
  canvas: Canvas | null;
  onShapeCreate: (shape: FabricObject) => void;
}

type VectorTool = 'rectangle' | 'circle' | 'ellipse' | 'triangle' | 'line' | 'polygon' | 'path';

interface ShapeOptions {
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
}

export const VectorTools: React.FC<VectorToolsProps> = ({ canvas, onShapeCreate }) => {
  const [activeTool, setActiveTool] = useState<VectorTool | null>(null);
  const [shapeOptions, setShapeOptions] = useState<ShapeOptions>({
    fill: '#3b82f6',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1
  });
  
  const vectorShapes = [
    { type: 'rectangle' as VectorTool, icon: Square, label: 'Rectangle', shortcut: 'R' },
    { type: 'circle' as VectorTool, icon: Circle, label: 'Circle', shortcut: 'C' },
    { type: 'triangle' as VectorTool, icon: Triangle, label: 'Triangle', shortcut: 'T' },
    { type: 'line' as VectorTool, icon: Minus, label: 'Line', shortcut: 'L' },
    { type: 'polygon' as VectorTool, icon: Star, label: 'Star', shortcut: 'S' }
  ];

  const createShape = (type: VectorTool, x: number = 100, y: number = 100) => {
    if (!canvas) return;

    try {
      const shape = createVector(type, {
        x,
        y,
        width: 100,
        height: 100,
        fill: shapeOptions.fill,
        stroke: shapeOptions.stroke,
        strokeWidth: shapeOptions.strokeWidth,
        opacity: shapeOptions.opacity
      });

      if (shape) {
        canvas.add(shape);
        canvas.setActiveObject(shape);
        canvas.renderAll();
        onShapeCreate(shape);
        
        logger.info('Vector shape created', { type, options: shapeOptions });
      }
    } catch (error) {
      logger.error('Failed to create vector shape', { type, error });
    }
  };

  const handleToolSelect = (tool: VectorTool) => {
    setActiveTool(tool);
    
    if (canvas) {
      // Add click handler for shape placement
      const handleCanvasClick = (e: fabric.TEvent) => {
        if (e.e && e.pointer) {
          createShape(tool, e.pointer.x, e.pointer.y);
          canvas.off('mouse:down', handleCanvasClick);
          setActiveTool(null);
        }
      };
      
      canvas.on('mouse:down', handleCanvasClick);
      canvas.defaultCursor = 'crosshair';
    }
  };

  const createCustomPath = () => {
    if (!canvas) return;
    
    // Example heart shape path
    const heartPath = 'M12,21.35l-1.45-1.32C5.4,15.36,2,12.28,2,8.5 C2,5.42,4.42,3,7.5,3c1.74,0,3.41,0.81,4.5,2.09C13.09,3.81,14.76,3,16.5,3 C19.58,3,22,5.42,22,8.5c0,3.78-3.4,6.86-8.55,11.54L12,21.35z';
    
    const shape = createVectorPath(heartPath, {
      x: 150,
      y: 150,
      fill: shapeOptions.fill,
      stroke: shapeOptions.stroke,
      strokeWidth: shapeOptions.strokeWidth
    });
    
    if (shape) {
      canvas.add(shape);
      canvas.setActiveObject(shape);
      canvas.renderAll();
      onShapeCreate(shape);
    }
  };

  return (
    <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
      <CardHeader>
        <CardTitle className="text-[var(--color-text-primary)] text-title flex items-center gap-[var(--space-2)]">
          <Shapes className="h-5 w-5 text-[var(--color-accent-600)]" />
          Vector Tools
          {activeTool && (
            <Badge variant="secondary" className="ml-auto">
              {activeTool}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Basic Shapes */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-[var(--color-text-primary)] flex items-center gap-2">
            <Square className="h-4 w-4" />
            Basic Shapes
          </h4>
          
          <div className="grid grid-cols-2 gap-2">
            {vectorShapes.map(({ type, icon: Icon, label, shortcut }) => (
              <Button
                key={type}
                variant={activeTool === type ? "default" : "outline"}
                size="sm"
                onClick={() => handleToolSelect(type)}
                className="flex items-center gap-2 text-xs"
              >
                <Icon className="h-4 w-4" />
                {label}
                <kbd className="ml-auto text-xs opacity-60">{shortcut}</kbd>
              </Button>
            ))}
          </div>
        </div>

        {/* <Separator /> */}

        {/* Custom Paths */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-[var(--color-text-primary)] flex items-center gap-2">
            <PenTool className="h-4 w-4" />
            Custom Shapes
          </h4>
          
          <Button
            variant="outline"
            size="sm"
            onClick={createCustomPath}
            className="w-full flex items-center gap-2 text-xs"
          >
            <Move3D className="h-4 w-4" />
            Heart Shape (Demo)
          </Button>
        </div>

        {/* <Separator /> */}

        {/* Shape Properties */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-[var(--color-text-primary)] flex items-center gap-2">
            <Palette className="h-4 w-4" />
            Properties
          </h4>
          
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <label className="text-xs text-[var(--color-text-muted)] w-12">Fill:</label>
              <input
                type="color"
                value={shapeOptions.fill}
                onChange={(e) => setShapeOptions(prev => ({ ...prev, fill: e.target.value }))}
                className="w-8 h-6 rounded border"
              />
              <span className="text-xs text-[var(--color-text-muted)] font-mono">
                {shapeOptions.fill}
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <label className="text-xs text-[var(--color-text-muted)] w-12">Stroke:</label>
              <input
                type="color"
                value={shapeOptions.stroke === 'transparent' ? '#000000' : shapeOptions.stroke}
                onChange={(e) => setShapeOptions(prev => ({ ...prev, stroke: e.target.value }))}
                className="w-8 h-6 rounded border"
              />
              <input
                type="range"
                min="0"
                max="10"
                value={shapeOptions.strokeWidth}
                onChange={(e) => setShapeOptions(prev => ({ ...prev, strokeWidth: Number(e.target.value) }))}
                className="flex-1"
              />
              <span className="text-xs text-[var(--color-text-muted)] w-8">
                {shapeOptions.strokeWidth}px
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <label className="text-xs text-[var(--color-text-muted)] w-12">Opacity:</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={shapeOptions.opacity}
                onChange={(e) => setShapeOptions(prev => ({ ...prev, opacity: Number(e.target.value) }))}
                className="flex-1"
              />
              <span className="text-xs text-[var(--color-text-muted)] w-8">
                {Math.round(shapeOptions.opacity * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Instructions */}
        {activeTool && (
          <div className="p-2 bg-blue-50 rounded-lg">
            <p className="text-xs text-blue-700">
              💡 Click on the canvas to place your {activeTool} shape
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

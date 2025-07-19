
import React, { useState } from 'react';
import { Canvas, Line, Group, Object as FabricObject } from 'fabric';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { 
  Grid, 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  AlignHorizontalJustifyCenter,
  AlignVerticalJustifyCenter,
  AlignHorizontalJustifyStart,
  AlignHorizontalJustifyEnd,
  Move,
  Ruler
} from 'lucide-react';

interface AlignmentToolsProps {
  canvas: Canvas | null;
  selectedObject: FabricObject | null;
  selectedObjects: FabricObject[];
}

interface GridGroup extends Group {
  isGrid?: boolean;
}

interface GridObject extends FabricObject {
  isGrid?: boolean;
}

export const AlignmentTools: React.FC<AlignmentToolsProps> = ({
  canvas,
  selectedObject,
  selectedObjects
}) => {
  const [showGrid, setShowGrid] = useState(false);
  const [showRulers, setShowRulers] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [gridSize, setGridSize] = useState([20]);
  const [snapTolerance, setSnapTolerance] = useState([10]);

  // Alignment functions
  const alignLeft = () => {
    if (!canvas || selectedObjects.length < 2) return;
    
    const leftmost = Math.min(...selectedObjects.map(obj => obj.left || 0));
    selectedObjects.forEach(obj => {
      obj.set('left', leftmost);
    });
    canvas.renderAll();
  };

  const alignCenter = () => {
    if (!canvas || selectedObjects.length < 2) return;
    
    const bounds = getBounds(selectedObjects);
    const centerX = bounds.left + bounds.width / 2;
    selectedObjects.forEach(obj => {
      obj.set('left', centerX - (obj.width || 0) / 2);
    });
    canvas.renderAll();
  };

  const alignRight = () => {
    if (!canvas || selectedObjects.length < 2) return;
    
    const rightmost = Math.max(...selectedObjects.map(obj => (obj.left || 0) + (obj.width || 0)));
    selectedObjects.forEach(obj => {
      obj.set('left', rightmost - (obj.width || 0));
    });
    canvas.renderAll();
  };

  const alignTop = () => {
    if (!canvas || selectedObjects.length < 2) return;
    
    const topmost = Math.min(...selectedObjects.map(obj => obj.top || 0));
    selectedObjects.forEach(obj => {
      obj.set('top', topmost);
    });
    canvas.renderAll();
  };

  const alignMiddle = () => {
    if (!canvas || selectedObjects.length < 2) return;
    
    const bounds = getBounds(selectedObjects);
    const centerY = bounds.top + bounds.height / 2;
    selectedObjects.forEach(obj => {
      obj.set('top', centerY - (obj.height || 0) / 2);
    });
    canvas.renderAll();
  };

  const alignBottom = () => {
    if (!canvas || selectedObjects.length < 2) return;
    
    const bottommost = Math.max(...selectedObjects.map(obj => (obj.top || 0) + (obj.height || 0)));
    selectedObjects.forEach(obj => {
      obj.set('top', bottommost - (obj.height || 0));
    });
    canvas.renderAll();
  };

  const distributeHorizontally = () => {
    if (!canvas || selectedObjects.length < 3) return;
    
    const sortedObjects = [...selectedObjects].sort((a, b) => (a.left || 0) - (b.left || 0));
    const totalWidth = (sortedObjects[sortedObjects.length - 1].left || 0) - (sortedObjects[0].left || 0);
    const spacing = totalWidth / (sortedObjects.length - 1);
    
    sortedObjects.forEach((obj, index) => {
      if (index > 0 && index < sortedObjects.length - 1) {
        obj.set('left', (sortedObjects[0].left || 0) + spacing * index);
      }
    });
    canvas.renderAll();
  };

  const distributeVertically = () => {
    if (!canvas || selectedObjects.length < 3) return;
    
    const sortedObjects = [...selectedObjects].sort((a, b) => (a.top || 0) - (b.top || 0));
    const totalHeight = (sortedObjects[sortedObjects.length - 1].top || 0) - (sortedObjects[0].top || 0);
    const spacing = totalHeight / (sortedObjects.length - 1);
    
    sortedObjects.forEach((obj, index) => {
      if (index > 0 && index < sortedObjects.length - 1) {
        obj.set('top', (sortedObjects[0].top || 0) + spacing * index);
      }
    });
    canvas.renderAll();
  };

  const centerToCanvas = () => {
    if (!canvas || !selectedObject) return;
    
    const canvasCenter = {
      x: canvas.width! / 2,
      y: canvas.height! / 2
    };
    
    selectedObject.set({
      left: canvasCenter.x,
      top: canvasCenter.y,
      originX: 'center',
      originY: 'center'
    });
    canvas.renderAll();
  };

  const getBounds = (objects: FabricObject[]) => {
    const positions = objects.map(obj => ({
      left: obj.left || 0,
      top: obj.top || 0,
      right: (obj.left || 0) + (obj.width || 0),
      bottom: (obj.top || 0) + (obj.height || 0)
    }));
    
    return {
      left: Math.min(...positions.map(p => p.left)),
      top: Math.min(...positions.map(p => p.top)),
      right: Math.max(...positions.map(p => p.right)),
      bottom: Math.max(...positions.map(p => p.bottom)),
      width: Math.max(...positions.map(p => p.right)) - Math.min(...positions.map(p => p.left)),
      height: Math.max(...positions.map(p => p.bottom)) - Math.min(...positions.map(p => p.top))
    };
  };

  const toggleGrid = () => {
    if (!canvas) return;
    
    setShowGrid(!showGrid);
    
    if (!showGrid) {
      // Add grid to canvas
      const grid = createGrid(canvas.width!, canvas.height!, gridSize[0]);
      canvas.add(grid);
      // Use sendObjectToBack instead of sendToBack
      canvas.sendObjectToBack(grid);
    } else {
      // Remove grid from canvas
      const objects = canvas.getObjects();
      const gridObj = objects.find(obj => (obj as GridObject).isGrid);
      if (gridObj) {
        canvas.remove(gridObj);
      }
    }
    canvas.renderAll();
  };

  const createGrid = (width: number, height: number, size: number) => {
    const grid = new Group([], {
      selectable: false,
      evented: false,
      excludeFromExport: true
    });
    
    (grid as GridGroup).isGrid = true;
    
    // Create vertical lines
    for (let i = 0; i <= width; i += size) {
      const line = new Line([i, 0, i, height], {
        stroke: '#e0e0e0',
        strokeWidth: 1,
        selectable: false,
        evented: false
      });
      grid.add(line);
    }
    
    // Create horizontal lines
    for (let i = 0; i <= height; i += size) {
      const line = new Line([0, i, width, i], {
        stroke: '#e0e0e0',
        strokeWidth: 1,
        selectable: false,
        evented: false
      });
      grid.add(line);
    }
    
    return grid;
  };

  const hasMultipleSelected = selectedObjects.length > 1;
  const canDistribute = selectedObjects.length > 2;

  return (
    <div className="space-y-4">
      {/* Grid and Rulers */}
      <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-[var(--color-text-primary)] text-sm flex items-center gap-2">
            <Grid className="h-4 w-4" />
            Grid & Guides
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Show Grid</Label>
            <Switch
              checked={showGrid}
              onCheckedChange={toggleGrid}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <Label className="text-xs">Show Rulers</Label>
            <Switch
              checked={showRulers}
              onCheckedChange={setShowRulers}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <Label className="text-xs">Snap to Grid</Label>
            <Switch
              checked={snapToGrid}
              onCheckedChange={setSnapToGrid}
            />
          </div>
          
          <div>
            <Label className="text-xs">Grid Size: {gridSize[0]}px</Label>
            <Slider
              value={gridSize}
              onValueChange={setGridSize}
              max={50}
              min={5}
              step={5}
              className="mt-2"
            />
          </div>
          
          <div>
            <Label className="text-xs">Snap Tolerance: {snapTolerance[0]}px</Label>
            <Slider
              value={snapTolerance}
              onValueChange={setSnapTolerance}
              max={20}
              min={1}
              step={1}
              className="mt-2"
            />
          </div>
        </CardContent>
      </Card>

      {/* Alignment Tools */}
      <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-[var(--color-text-primary)] text-sm flex items-center gap-2">
            <Move className="h-4 w-4" />
            Alignment
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!hasMultipleSelected ? (
            <div className="text-xs text-[var(--color-text-muted)] text-center py-4">
              Select multiple objects to align them
            </div>
          ) : (
            <div className="space-y-3">
              {/* Horizontal Alignment */}
              <div>
                <Label className="text-xs text-[var(--color-text-muted)] mb-2 block">
                  Horizontal Alignment
                </Label>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8"
                    onClick={alignLeft}
                  >
                    <AlignHorizontalJustifyStart className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8"
                    onClick={alignCenter}
                  >
                    <AlignHorizontalJustifyCenter className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8"
                    onClick={alignRight}
                  >
                    <AlignHorizontalJustifyEnd className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {/* Vertical Alignment */}
              <div>
                <Label className="text-xs text-[var(--color-text-muted)] mb-2 block">
                  Vertical Alignment
                </Label>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8"
                    onClick={alignTop}
                  >
                    <AlignLeft className="h-3 w-3 rotate-90" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8"
                    onClick={alignMiddle}
                  >
                    <AlignVerticalJustifyCenter className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8"
                    onClick={alignBottom}
                  >
                    <AlignRight className="h-3 w-3 rotate-90" />
                  </Button>
                </div>
              </div>

              {/* Distribution */}
              {canDistribute && (
                <div>
                  <Label className="text-xs text-[var(--color-text-muted)] mb-2 block">
                    Distribution
                  </Label>
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 h-8"
                      onClick={distributeHorizontally}
                    >
                      <span className="text-xs">H</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 h-8"
                      onClick={distributeVertically}
                    >
                      <span className="text-xs">V</span>
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
          
          {/* Center to Canvas */}
          {selectedObject && (
            <div className="mt-3 pt-3 border-t border-[var(--color-accent-200)]">
              <Button
                variant="outline"
                size="sm"
                className="w-full h-8"
                onClick={centerToCanvas}
              >
                Center to Canvas
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

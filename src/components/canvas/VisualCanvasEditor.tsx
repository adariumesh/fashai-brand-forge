
import React, { useRef, useEffect, useState } from 'react';
import { Canvas, FabricText, FabricImage, Rect } from 'fabric';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Move, Smartphone, Save, RotateCcw, RotateCw, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

// Import hooks
import { useCanvasStateManager } from '@/hooks/useCanvasStateManager';
import { useResponsiveCanvas } from '@/hooks/useResponsiveCanvas';

// Import modular components
import { CanvasToolbar } from './CanvasToolbar';
import { CanvasTextControls } from './CanvasTextControls';
import { CanvasObjectControls } from './CanvasObjectControls';
import { CanvasSaveControls } from './CanvasSaveControls';

interface CanvasEditorProps {
  initialDesignUrl?: string;
  onDesignChange?: (designData: string) => void;
  onExport?: (exportUrl: string) => void;
}

type ViewMode = 'front' | 'back' | 'sleeve-left' | 'sleeve-right';

export const VisualCanvasEditor: React.FC<CanvasEditorProps> = ({
  initialDesignUrl,
  onDesignChange,
  onExport
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<Canvas | null>(null);
  const [currentView, setCurrentView] = useState<ViewMode>('front');
  const [selectedObject, setSelectedObject] = useState<any>(null);
  const [textValue, setTextValue] = useState('Your Text Here');
  const [fontSize, setFontSize] = useState([24]);
  const [fontFamily, setFontFamily] = useState('Arial');
  const [textColor, setTextColor] = useState('#000000');

  const { toast } = useToast();

  // Use our new hooks
  const stateManager = useCanvasStateManager(fabricCanvas);
  const responsiveConfig = useResponsiveCanvas(fabricCanvas);

  const CANVAS_WIDTH = 400;
  const CANVAS_HEIGHT = 500;

  // Initialize canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new Canvas(canvasRef.current, {
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      backgroundColor: '#f5f5f5'
    });

    // Load t-shirt template
    loadTemplate(canvas, currentView);
    addPrintAreaGuide(canvas, currentView);

    // Load initial design if provided
    if (initialDesignUrl) {
      FabricImage.fromURL(initialDesignUrl).then((img) => {
        const printArea = { x: 100, y: 120, width: 200, height: 240 };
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
      stateManager.saveToHistory();
      if (onDesignChange) {
        onDesignChange(JSON.stringify(canvas.toJSON()));
      }
    });

    canvas.on('object:added', () => {
      stateManager.saveToHistory();
    });

    canvas.on('object:removed', () => {
      stateManager.saveToHistory();
    });

    setFabricCanvas(canvas);

    return () => {
      canvas.dispose();
    };
  }, [currentView, initialDesignUrl, onDesignChange]);

  // Check for auto-save on mount
  useEffect(() => {
    if (fabricCanvas && stateManager.hasAutoSave) {
      toast({
        title: "Auto-save Found",
        description: "Would you like to restore your previous work?",
        action: (
          <Button
            onClick={() => {
              stateManager.loadSaved('auto');
              toast({ title: "Work Restored", description: "Your auto-saved design has been restored." });
            }}
            size="sm"
          >
            <RotateCcw className="h-4 w-4 mr-1" />
            Restore
          </Button>
        ),
      });
    }
  }, [fabricCanvas, stateManager.hasAutoSave]);

  const loadTemplate = (canvas: Canvas, view: ViewMode) => {
    const existingTemplate = canvas.getObjects().find(obj => (obj as any).id === 'template');
    if (existingTemplate) {
      canvas.remove(existingTemplate);
    }

    const template = new Rect({
      left: 20,
      top: 60,
      width: 360,
      height: 420,
      fill: '#ffffff',
      stroke: '#e9ecef',
      strokeWidth: 2,
      selectable: false,
      evented: false
    });

    (template as any).id = 'template';
    canvas.add(template);
    canvas.sendObjectToBack(template);
  };

  const addPrintAreaGuide = (canvas: Canvas, view: ViewMode) => {
    const existingPrintArea = canvas.getObjects().find(obj => (obj as any).id === 'printArea');
    if (existingPrintArea) {
      canvas.remove(existingPrintArea);
    }

    const printArea = new Rect({
      left: 100,
      top: 120,
      width: 200,
      height: 240,
      fill: 'transparent',
      stroke: '#3b82f6',
      strokeWidth: 2,
      strokeDashArray: [5, 5],
      selectable: false,
      evented: false
    });

    (printArea as any).id = 'printArea';
    canvas.add(printArea);
    canvas.renderAll();
  };

  const handleViewChange = (view: ViewMode) => {
    setCurrentView(view);
  };

  const uploadImage = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file && fabricCanvas) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const imgUrl = event.target?.result as string;
          FabricImage.fromURL(imgUrl).then((img) => {
            img.scaleToWidth(150);
            img.set({
              left: 200,
              top: 240,
              originX: 'center',
              originY: 'center'
            });
            fabricCanvas.add(img);
            fabricCanvas.renderAll();
          });
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const addText = () => {
    if (!fabricCanvas || !textValue.trim()) return;

    const text = new FabricText(textValue, {
      left: 200,
      top: 240,
      fontSize: fontSize[0],
      fontFamily: fontFamily,
      fill: textColor,
      originX: 'center',
      originY: 'center'
    });

    fabricCanvas.add(text);
    fabricCanvas.setActiveObject(text);
    fabricCanvas.renderAll();
  };

  const deleteSelected = () => {
    if (!fabricCanvas || !selectedObject) return;
    fabricCanvas.remove(selectedObject);
    fabricCanvas.renderAll();
    setSelectedObject(null);
  };

  const rotateSelected = (direction: 'left' | 'right') => {
    if (!fabricCanvas || !selectedObject) return;
    const angle = direction === 'left' ? -15 : 15;
    selectedObject.rotate((selectedObject.angle || 0) + angle);
    fabricCanvas.renderAll();
  };

  const exportDesign = () => {
    if (!fabricCanvas || !onExport) return;
    
    const printArea = fabricCanvas.getObjects().find(obj => (obj as any).id === 'printArea');
    if (printArea) {
      printArea.visible = false;
    }

    const dataURL = fabricCanvas.toDataURL({
      format: 'png',
      quality: 1,
      multiplier: 4
    });

    if (printArea) {
      printArea.visible = true;
      fabricCanvas.renderAll();
    }

    onExport(dataURL);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Canvas Area */}
      <div className="lg:col-span-2">
        <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
          <CardHeader>
            <CardTitle className="text-[var(--color-text-primary)] flex items-center gap-2">
              <Move className="h-5 w-5 text-[var(--color-accent-600)]" />
              Visual Design Canvas
              {responsiveConfig.isMobile && (
                <Smartphone className="h-4 w-4 text-[var(--color-accent-500)]" />
              )}
            </CardTitle>
            
            {/* Status indicators */}
            <div className="flex items-center gap-4 text-sm">
              {stateManager.hasUnsavedChanges && (
                <div className="flex items-center gap-1 text-amber-600">
                  <AlertCircle className="h-3 w-3" />
                  Unsaved changes
                </div>
              )}
              
              {stateManager.autoSaveInfo && (
                <div className="text-green-600 text-xs">
                  Auto-saved {stateManager.autoSaveInfo.timeAgo}
                </div>
              )}

              {responsiveConfig.isMobile && (
                <div className="text-blue-600 text-xs">
                  Mobile mode (scaled {Math.round(responsiveConfig.canvasScale * 100)}%)
                </div>
              )}
            </div>
          </CardHeader>

          <CardContent className="flex justify-center">
            <div className="relative">
              <canvas 
                ref={canvasRef}
                className="border-2 border-[var(--color-accent-200)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] transition-smooth touch-none"
                style={{
                  maxWidth: '100%',
                  height: 'auto'
                }}
              />
              <div className="absolute bottom-2 right-2 text-xs text-[var(--color-text-muted)] bg-[var(--color-background)]/90 px-2 py-1 rounded-[var(--radius-md)] backdrop-blur-sm">
                Print Area Guide (Blue Dashed)
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Controls Panel */}
      <div className="space-y-4">
        {/* Quick save and undo/redo */}
        <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
          <CardContent className="pt-4">
            <div className="flex gap-2 mb-3">
              <Button
                onClick={stateManager.undo}
                disabled={!stateManager.canUndo}
                variant="outline"
                size="sm"
                className="flex-1"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button
                onClick={stateManager.redo}
                disabled={!stateManager.canRedo}
                variant="outline"
                size="sm" 
                className="flex-1"
              >
                <RotateCw className="h-4 w-4" />
              </Button>
              <Button
                onClick={stateManager.manualSave}
                variant="outline"
                size="sm"
                className="flex-1"
              >
                <Save className="h-4 w-4" />
              </Button>
            </div>
            {responsiveConfig.isMobile && (
              <Button
                onClick={responsiveConfig.fitToViewport}
                variant="outline"
                size="sm"
                className="w-full"
              >
                <Smartphone className="h-4 w-4 mr-2" />
                Fit to Screen
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <CanvasToolbar
          currentView={currentView}
          onViewChange={handleViewChange}
          onUploadImage={uploadImage}
          onExportDesign={exportDesign}
        />

        {/* Text Tools */}
        <CanvasTextControls
          textValue={textValue}
          fontSize={fontSize}
          fontFamily={fontFamily}
          textColor={textColor}
          onTextChange={setTextValue}
          onFontSizeChange={setFontSize}
          onFontFamilyChange={setFontFamily}
          onColorChange={setTextColor}
          onAddText={addText}
        />

        {/* Object Controls */}
        <CanvasObjectControls
          selectedObject={selectedObject}
          onRotateLeft={() => rotateSelected('left')}
          onRotateRight={() => rotateSelected('right')}
          onDelete={deleteSelected}
        />

        {/* Save & Restore Controls */}
        <CanvasSaveControls
          onSave={stateManager.manualSave}
          onLoad={() => stateManager.loadSaved('manual')}
          onClearHistory={() => localStorage.clear()}
          hasSavedStates={stateManager.hasAutoSave}
          savedStatesSummary={[]}
          autoSaveEnabled={true}
        />
      </div>
    </div>
  );
};

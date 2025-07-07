
import React, { useRef, useEffect, useState } from 'react';
import { Canvas, FabricText, FabricImage, Rect } from 'fabric';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Move } from 'lucide-react';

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

    // Add print area guide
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
      if (onDesignChange) {
        onDesignChange(JSON.stringify(canvas.toJSON()));
      }
    });

    setFabricCanvas(canvas);

    return () => {
      canvas.dispose();
    };
  }, [currentView, initialDesignUrl, onDesignChange]);

  const loadTemplate = (canvas: Canvas, view: ViewMode) => {
    // Clear existing template
    const existingTemplate = canvas.getObjects().find(obj => obj.name === 'template');
    if (existingTemplate) {
      canvas.remove(existingTemplate);
    }

    // Create simple t-shirt template rectangle
    const template = new Rect({
      left: 20,
      top: 60,
      width: 360,
      height: 420,
      fill: '#ffffff',
      stroke: '#e9ecef',
      strokeWidth: 2,
      selectable: false,
      evented: false,
      name: 'template'
    });

    canvas.add(template);
    canvas.sendToBack(template);
  };

  const addPrintAreaGuide = (canvas: Canvas, view: ViewMode) => {
    // Remove existing print area
    const existingPrintArea = canvas.getObjects().find(obj => obj.name === 'printArea');
    if (existingPrintArea) {
      canvas.remove(existingPrintArea);
    }

    // Add print area guide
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
      evented: false,
      name: 'printArea'
    });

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
            img.scaleToFit(150, 150);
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
    
    // Hide guides temporarily
    const printArea = fabricCanvas.getObjects().find(obj => obj.name === 'printArea');
    if (printArea) {
      printArea.visible = false;
    }

    const dataURL = fabricCanvas.toDataURL({
      format: 'png',
      quality: 1,
      multiplier: 4 // High resolution for printing
    });

    // Show guides again
    if (printArea) {
      printArea.visible = true;
      fabricCanvas.renderAll();
    }

    onExport(dataURL);
  };

  const saveCanvasState = () => {
    if (!fabricCanvas) return;
    const canvasData = JSON.stringify(fabricCanvas.toJSON());
    localStorage.setItem('canvas_state', canvasData);
  };

  const loadCanvasState = () => {
    if (!fabricCanvas) return;
    const savedState = localStorage.getItem('canvas_state');
    if (savedState) {
      fabricCanvas.loadFromJSON(savedState).then(() => {
        fabricCanvas.renderAll();
      });
    }
  };

  const clearSavedStates = () => {
    localStorage.removeItem('canvas_state');
  };

  const hasSavedStates = () => {
    return localStorage.getItem('canvas_state') !== null;
  };

  const getSavedStatesSummary = () => {
    const savedState = localStorage.getItem('canvas_state');
    if (!savedState) return [];
    
    return [{
      index: 0,
      timestamp: Date.now(),
      timeAgo: 'Recently saved',
      isCurrent: true
    }];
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
            </CardTitle>
          </CardHeader>

          <CardContent className="flex justify-center">
            <div className="relative">
              <canvas 
                ref={canvasRef}
                className="border-2 border-[var(--color-accent-200)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] transition-smooth"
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
          onSave={saveCanvasState}
          onLoad={loadCanvasState}
          onClearHistory={clearSavedStates}
          hasSavedStates={hasSavedStates()}
          savedStatesSummary={getSavedStatesSummary()}
          autoSaveEnabled={false}
        />
      </div>
    </div>
  );
};

import React, { useRef, useEffect, useState } from 'react';
import * as fabric from 'fabric';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Move, Smartphone } from 'lucide-react';

// Import modular components
import { CanvasToolbar } from './CanvasToolbar';
import { CanvasTextControls } from './CanvasTextControls';
import { CanvasObjectControls } from './CanvasObjectControls';
import { CanvasSaveControls } from './CanvasSaveControls';
import { useCanvasOperations } from '@/hooks/useCanvasOperations';
import { useCanvasPersistence } from '@/hooks/useCanvasPersistence';
import { useMobileCanvas } from '@/hooks/useMobileCanvas';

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
  const [fabricCanvas, setFabricCanvas] = useState<fabric.Canvas | null>(null);
  const [currentView, setCurrentView] = useState<ViewMode>('front');

  // Use custom hooks for canvas operations, persistence, and mobile support
  const {
    selectedObject,
    setSelectedObject,
    textValue,
    setTextValue,
    fontSize,
    setFontSize,
    fontFamily,
    setFontFamily,
    textColor,
    setTextColor,
    loadTemplate,
    addPrintAreaGuide,
    addText,
    uploadImage,
    deleteSelected,
    rotateSelected,
    exportDesign,
    updateSelectedProperties,
    CANVAS_WIDTH,
    CANVAS_HEIGHT
  } = useCanvasOperations(fabricCanvas, currentView, onDesignChange, onExport);

  // Canvas persistence (auto-save, restore)
  const {
    saveCanvasState,
    loadCanvasState,
    clearSavedStates,
    hasSavedStates,
    getSavedStatesSummary,
    autoSaveEnabled
  } = useCanvasPersistence(fabricCanvas);

  // Mobile optimization
  const {
    isMobile,
    canvasScale,
    resetViewport,
    fitToViewport,
    optimizedForMobile
  } = useMobileCanvas(fabricCanvas);

  // Initialize canvas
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
        const printArea = { x: 100, y: 120, width: 200, height: 240 }; // front default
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
  }, [currentView, initialDesignUrl, onDesignChange, loadTemplate, addPrintAreaGuide, setSelectedObject]);

  // Auto-update text properties when changed
  useEffect(() => {
    updateSelectedProperties();
  }, [fontSize, fontFamily, textColor, updateSelectedProperties]);

  const handleViewChange = (view: ViewMode) => {
    setCurrentView(view);
  };

  const handleRotateLeft = () => rotateSelected('left');
  const handleRotateRight = () => rotateSelected('right');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Canvas Area */}
      <div className="lg:col-span-2">
        <Card className="marble-texture border-promptheos-gold/20">
          <CardHeader>
            <CardTitle className="text-promptheos-charcoal flex items-center gap-2">
              <Move className="h-5 w-5" />
              Visual Design Canvas
              {isMobile && (
                <div className="flex items-center gap-1 ml-auto">
                  <Smartphone className="h-4 w-4 text-promptheos-gold" />
                  <span className="text-xs text-promptheos-muted-blue">Mobile Optimized</span>
                </div>
              )}
            </CardTitle>
          </CardHeader>

          <CardContent className="flex justify-center">
            <div className="relative">
              <canvas 
                ref={canvasRef}
                className={`border border-promptheos-gold/20 rounded-lg shadow-lg transition-transform ${
                  isMobile ? 'touch-manipulation' : ''
                }`}
                style={{
                  maxWidth: isMobile ? '100%' : 'none',
                  height: 'auto'
                }}
              />
              <div className="absolute bottom-2 right-2 text-xs text-promptheos-muted-blue bg-white/80 px-2 py-1 rounded">
                Print Area Guide (Blue Dashed)
                {isMobile && canvasScale !== 1 && (
                  <div className="text-promptheos-gold">
                    Zoom: {Math.round(canvasScale * 100)}%
                  </div>
                )}
              </div>
              {isMobile && (
                <div className="absolute top-2 left-2 text-xs text-promptheos-muted-blue bg-white/80 px-2 py-1 rounded">
                  💡 Pinch to zoom, drag to pan
                </div>
              )}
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
          onRotateLeft={handleRotateLeft}
          onRotateRight={handleRotateRight}
          onDelete={deleteSelected}
        />

        {/* Save & Restore Controls */}
        <CanvasSaveControls
          onSave={saveCanvasState}
          onLoad={loadCanvasState}
          onClearHistory={clearSavedStates}
          hasSavedStates={hasSavedStates()}
          savedStatesSummary={getSavedStatesSummary()}
          autoSaveEnabled={autoSaveEnabled}
        />

        {/* Mobile-specific controls */}
        {isMobile && (
          <Card className="marble-texture border-promptheos-gold/20">
            <CardHeader>
              <CardTitle className="text-promptheos-charcoal text-lg flex items-center gap-2">
                <Smartphone className="h-4 w-4" />
                Mobile Controls
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <button 
                onClick={resetViewport}
                className="w-full px-3 py-2 text-sm bg-promptheos-gold/10 text-promptheos-charcoal rounded hover:bg-promptheos-gold/20 transition-colors"
              >
                Reset Zoom & Position
              </button>
              <button 
                onClick={fitToViewport}
                className="w-full px-3 py-2 text-sm bg-promptheos-gold/10 text-promptheos-charcoal rounded hover:bg-promptheos-gold/20 transition-colors"
              >
                Fit to Screen
              </button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};
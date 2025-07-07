import React, { useRef, useEffect, useState } from 'react';
import * as fabric from 'fabric';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Move, Smartphone } from 'lucide-react';

// Import modular components
import { CanvasToolbar } from './CanvasToolbar';
import { CanvasTextControls } from './CanvasTextControls';
import { CanvasObjectControls } from './CanvasObjectControls';
import { CanvasSaveControls } from './CanvasSaveControls';
import { AISmartAlignment } from './AISmartAlignment';
import { AIDesignCritic } from './AIDesignCritic';
import { VectorTools } from './VectorTools';
import { TypographyPanel } from './TypographyPanel';
import { AssetLibrary } from './AssetLibrary';
import { ImageKitUploader } from './ImageKitUploader';
import { VoiceCommands } from './VoiceCommands';
import { StockPhotos } from './StockPhotos';
import { MultiModelAI } from './MultiModelAI';
import { useCanvasOperations } from '@/hooks/useCanvasOperations';
import { useCanvasPersistence } from '@/hooks/useCanvasPersistence';
import { useMobileCanvas } from '@/hooks/useMobileCanvas';
import { useAdvancedMobileCanvas } from '@/hooks/useAdvancedMobileCanvas';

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

  // Advanced mobile gestures and Apple Pencil support
  const {
    isTouch,
    isPanning,
    isZooming,
    isRotating,
    zoomLevel,
    applePencil,
    resetZoom,
    zoomToFit
  } = useAdvancedMobileCanvas(fabricCanvas);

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
        <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
          <CardHeader>
            <CardTitle className="text-[var(--color-text-primary)] flex items-center gap-2">
              <Move className="h-5 w-5 text-[var(--color-accent-600)]" />
              Visual Design Canvas
              {isMobile && (
                <div className="flex items-center gap-1 ml-auto">
                  <Smartphone className="h-4 w-4 text-[var(--color-accent-600)]" />
                  <span className="text-xs text-[var(--color-text-muted)]">Mobile Optimized</span>
                </div>
              )}
            </CardTitle>
          </CardHeader>

          <CardContent className="flex justify-center">
            <div className="relative">
              <canvas 
                ref={canvasRef}
                className={`border-2 border-[var(--color-accent-200)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] transition-smooth ${
                  isMobile ? 'touch-manipulation' : ''
                }`}
                style={{
                  maxWidth: isMobile ? '100%' : 'none',
                  height: 'auto'
                }}
              />
              <div className="absolute bottom-2 right-2 text-xs text-[var(--color-text-muted)] bg-[var(--color-background)]/90 px-2 py-1 rounded-[var(--radius-md)] backdrop-blur-sm">
                Print Area Guide (Blue Dashed)
                {isMobile && canvasScale !== 1 && (
                  <div className="text-[var(--color-accent-600)] font-medium">
                    Zoom: {Math.round(canvasScale * 100)}%
                  </div>
                )}
              </div>
              {isMobile && (
                <div className="absolute top-2 left-2 text-xs text-[var(--color-text-muted)] bg-[var(--color-background)]/90 px-2 py-1 rounded-[var(--radius-md)] backdrop-blur-sm">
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

        {/* AI Smart Alignment */}
        <AISmartAlignment canvas={fabricCanvas} />

        {/* AI Design Critic */}
        <AIDesignCritic canvas={fabricCanvas} />

        {/* Vector Graphics Tools */}
        <VectorTools canvas={fabricCanvas} />

        {/* Typography Panel */}
        <TypographyPanel 
          canvas={fabricCanvas} 
          selectedObject={selectedObject instanceof fabric.Text ? selectedObject : null}
        />

        {/* Asset Library */}
        <AssetLibrary canvas={fabricCanvas} />

        {/* Professional Image Processing */}
        <ImageKitUploader canvas={fabricCanvas} />

        {/* Voice Commands */}
        <VoiceCommands canvas={fabricCanvas} selectedObject={selectedObject} />

        {/* Professional Stock Photos */}
        <StockPhotos canvas={fabricCanvas} />

        {/* Multi-Model AI Studio */}
        <MultiModelAI canvas={fabricCanvas} />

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
          <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
            <CardHeader>
              <CardTitle className="text-[var(--color-text-primary)] text-lg flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-[var(--color-accent-600)]" />
                Mobile Controls
                {applePencil.supported && (
                  <Badge className="bg-[var(--color-success-100)] text-[var(--color-success-700)] text-xs">
                    Apple Pencil
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Gesture Status */}
              {(isTouch || isPanning || isZooming || isRotating) && (
                <div className="p-2 bg-[var(--color-accent-50)] rounded-[var(--radius-md)] text-xs">
                  <div className="flex items-center gap-2 text-[var(--color-accent-700)]">
                    <div className="w-2 h-2 bg-[var(--color-accent-600)] rounded-full animate-pulse"></div>
                    {isPanning && "Panning"}
                    {isZooming && "Zooming"}
                    {isRotating && "Rotating"}
                    {isTouch && !isPanning && !isZooming && !isRotating && "Touch Active"}
                  </div>
                </div>
              )}

              {/* Apple Pencil Status */}
              {applePencil.supported && applePencil.active && (
                <div className="p-2 bg-[var(--color-success-50)] rounded-[var(--radius-md)] text-xs">
                  <div className="text-[var(--color-success-700)] font-medium mb-1">Apple Pencil Active</div>
                  <div className="grid grid-cols-2 gap-2 text-[var(--color-success-600)]">
                    <div>Pressure: {Math.round(applePencil.pressure * 100)}%</div>
                    <div>Zoom: {Math.round(zoomLevel * 100)}%</div>
                  </div>
                </div>
              )}

              {/* Control Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={resetZoom}
                  className="px-3 py-2 text-sm bg-[var(--color-accent-50)] text-[var(--color-text-primary)] rounded-[var(--radius-md)] hover:bg-[var(--color-accent-100)] transition-confident"
                >
                  Reset Zoom
                </button>
                <button 
                  onClick={zoomToFit}
                  className="px-3 py-2 text-sm bg-[var(--color-accent-50)] text-[var(--color-text-primary)] rounded-[var(--radius-md)] hover:bg-[var(--color-accent-100)] transition-confident"
                >
                  Fit to View
                </button>
              </div>
              
              <button 
                onClick={resetViewport}
                className="w-full px-3 py-2 text-sm bg-[var(--color-accent-50)] text-[var(--color-text-primary)] rounded-[var(--radius-md)] hover:bg-[var(--color-accent-100)] transition-confident"
              >
                Reset Position
              </button>

              {/* Touch Gesture Tips */}
              <div className="p-2 bg-[var(--color-surface-hover)] rounded-[var(--radius-md)] text-xs">
                <div className="text-[var(--color-text-secondary)] font-medium mb-1">💡 Touch Gestures</div>
                <div className="space-y-1 text-[var(--color-text-muted)]">
                  <div>• Single finger: Pan & select</div>
                  <div>• Double tap: Zoom to fit</div>
                  <div>• Two fingers: Pinch to zoom</div>
                  <div>• Long press: Context menu</div>
                  {applePencil.supported && <div>• Apple Pencil: Pressure-sensitive drawing</div>}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};
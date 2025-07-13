import React, { useRef, useEffect, useState } from 'react';
import * as fabric from 'fabric';
import { Canvas, FabricText, FabricImage, Rect, Circle, Triangle, Object as FabricObject } from 'fabric';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

// Import hooks
import { useCanvasStateManager } from '@/hooks/useCanvasStateManager';
import { useResponsiveCanvas } from '@/hooks/useResponsiveCanvas';
import { useMobileGestures } from '@/hooks/useMobileGestures';

// Import professional components
import { CompactToolbar } from './CompactToolbar';
import { PrintifyProductHeader } from './PrintifyProductHeader';
import { PropertiesPanel } from './PropertiesPanel';
import { PrecisionCanvas } from './PrecisionCanvas';
import { ProfessionalMobileView } from './ProfessionalMobileView';

interface ProfessionalCanvasEditorProps {
  initialDesignUrl?: string;
  onDesignChange?: (designData: string) => void;
  onExport?: (exportUrl: string) => void;
  designId?: string;
  productId?: string;
}

type ViewMode = 'front' | 'back' | 'sleeve-left' | 'sleeve-right';
type ActiveTool = 'select' | 'text' | 'shapes' | 'upload' | 'layers' | 'align' | 'photos' | 'graphics';

interface FabricObjectWithId extends FabricObject {
  id?: string;
}

interface PrintArea {
  x: number;
  y: number;
  width: number;
  height: number;
  dpi: number;
}

export const ProfessionalCanvasEditor: React.FC<ProfessionalCanvasEditorProps> = ({
  initialDesignUrl,
  onDesignChange,
  onExport,
  designId,
  productId = '1' // Default t-shirt product
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<Canvas | null>(null);
  const [currentView, setCurrentView] = useState<ViewMode>('front');
  const [selectedObject, setSelectedObject] = useState<FabricObject | null>(null);
  const [selectedObjects, setSelectedObjects] = useState<FabricObject[]>([]);
  const [activeTool, setActiveTool] = useState<ActiveTool>('select');
  const [toolbarCollapsed, setToolbarCollapsed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [printArea, setPrintArea] = useState<PrintArea>({
    x: 100,
    y: 120,
    width: 200,
    height: 240,
    dpi: 300
  });

  const { toast } = useToast();
  const { user } = useAuth();

  // Use professional hooks
  const stateManager = useCanvasStateManager(fabricCanvas);
  const responsiveConfig = useResponsiveCanvas(fabricCanvas);
  const mobileGestures = useMobileGestures(fabricCanvas, {
    enablePinchZoom: true,
    enableRotation: false,
    enablePanning: true,
    enableDoubleTap: true,
    enableLongPress: true,
    sensitivity: 1,
    minZoom: 0.25,
    maxZoom: 4
  });

  const CANVAS_WIDTH = 500;
  const CANVAS_HEIGHT = 600;

  // Initialize canvas with professional settings
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new Canvas(canvasRef.current, {
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      backgroundColor: '#f8fafc',
      selection: true,
      preserveObjectStacking: true
    });

    // Load product template and print area
    loadProductTemplate(canvas, currentView);
    addPrecisionPrintArea(canvas, printArea);

    // Load initial design if provided
    if (initialDesignUrl) {
      loadInitialDesign(canvas, initialDesignUrl);
    }

    // Canvas event handlers
    setupCanvasEvents(canvas);

    setFabricCanvas(canvas);

    return () => {
      canvas.dispose();
    };
  }, [currentView, initialDesignUrl, productId]);

  const setupCanvasEvents = (canvas: Canvas) => {
    // Selection events
    canvas.on('selection:created', (e) => {
      const selected = e.selected || [];
      setSelectedObject(selected[0] || null);
      setSelectedObjects(selected);
    });

    canvas.on('selection:updated', (e) => {
      const selected = e.selected || [];
      setSelectedObject(selected[0] || null);
      setSelectedObjects(selected);
    });

    canvas.on('selection:cleared', () => {
      setSelectedObject(null);
      setSelectedObjects([]);
    });

    // Change tracking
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
  };

  const loadProductTemplate = (canvas: Canvas, view: ViewMode) => {
    // Remove existing template
    const existingTemplate = canvas.getObjects().find(obj => (obj as FabricObjectWithId).id === 'template');
    if (existingTemplate) {
      canvas.remove(existingTemplate);
    }

    // Create product template (t-shirt outline)
    const template = new Rect({
      left: 50,
      top: 50,
      width: 400,
      height: 500,
      fill: '#ffffff',
      stroke: '#e2e8f0',
      strokeWidth: 2,
      selectable: false,
      evented: false,
      rx: 10,
      ry: 10
    });

    (template as FabricObjectWithId).id = 'template';
    canvas.add(template);
    canvas.sendObjectToBack(template);
  };

  const addPrecisionPrintArea = (canvas: Canvas, area: PrintArea) => {
    // Remove existing print area
    const existingPrintArea = canvas.getObjects().find(obj => (obj as FabricObjectWithId).id === 'printArea');
    if (existingPrintArea) {
      canvas.remove(existingPrintArea);
    }

    // Create precision print area guide
    const printAreaGuide = new Rect({
      left: area.x,
      top: area.y,
      width: area.width,
      height: area.height,
      fill: 'transparent',
      stroke: '#3b82f6',
      strokeWidth: 2,
      strokeDashArray: [8, 4],
      selectable: false,
      evented: false
    });

    (printAreaGuide as FabricObjectWithId).id = 'printArea';
    canvas.add(printAreaGuide);
    canvas.renderAll();
  };

  const loadInitialDesign = async (canvas: Canvas, imageUrl: string) => {
    try {
      const img = await FabricImage.fromURL(imageUrl);
      
      // Scale to fit print area
      const scale = Math.min(
        (printArea.width * 0.8) / img.width!,
        (printArea.height * 0.8) / img.height!
      );
      
      img.scale(scale);
      img.set({
        left: printArea.x + printArea.width / 2,
        top: printArea.y + printArea.height / 2,
        originX: 'center',
        originY: 'center'
      });
      
      canvas.add(img);
      canvas.renderAll();
    } catch (error) {
      console.error('Failed to load initial design:', error);
    }
  };

  const handleToolSelect = (tool: ActiveTool) => {
    setActiveTool(tool);
  };

  const handleObjectAdd = (object: FabricObject) => {
    if (!fabricCanvas) return;
    
    fabricCanvas.add(object);
    fabricCanvas.setActiveObject(object);
    fabricCanvas.renderAll();
  };

  const handleExport = () => {
    if (!fabricCanvas || !onExport) return;
    
    // Hide guides for export
    const printAreaGuide = fabricCanvas.getObjects().find(obj => (obj as FabricObjectWithId).id === 'printArea');
    const template = fabricCanvas.getObjects().find(obj => (obj as FabricObjectWithId).id === 'template');
    
    if (printAreaGuide) printAreaGuide.visible = false;
    if (template) template.visible = false;

    const dataURL = fabricCanvas.toDataURL({
      format: 'png',
      quality: 1,
      multiplier: printArea.dpi / 96, // Convert to 300 DPI
      left: printArea.x,
      top: printArea.y,
      width: printArea.width,
      height: printArea.height
    });

    // Restore guides
    if (printAreaGuide) printAreaGuide.visible = true;
    if (template) template.visible = true;
    fabricCanvas.renderAll();

    onExport(dataURL);
  };

  // Mobile check
  if (responsiveConfig.isMobile) {
    return (
      <ProfessionalMobileView
        canvas={fabricCanvas}
        selectedObject={selectedObject}
        activeTool={activeTool}
        onToolSelect={handleToolSelect}
        onObjectAdd={handleObjectAdd}
        onExport={handleExport}
        printArea={printArea}
        productId={productId}
      />
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Professional Header */}
      <PrintifyProductHeader
        productId={productId}
        currentView={currentView}
        onViewChange={setCurrentView}
        onExport={handleExport}
        isLoading={isLoading}
        canUndo={stateManager.canUndo}
        canRedo={stateManager.canRedo}
        onUndo={stateManager.undo}
        onRedo={stateManager.redo}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Compact Left Toolbar */}
        <CompactToolbar
          activeTool={activeTool}
          onToolSelect={handleToolSelect}
          collapsed={toolbarCollapsed}
          onToggleCollapse={() => setToolbarCollapsed(!toolbarCollapsed)}
          selectedObject={selectedObject}
          canvas={fabricCanvas}
          onObjectAdd={handleObjectAdd}
        />

        {/* Main Canvas Area */}
        <div className="flex-1 flex items-center justify-center p-6">
          <Card className="bg-white shadow-lg border-0">
            <CardContent className="p-0">
              <PrecisionCanvas
                canvasRef={canvasRef}
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
                printArea={printArea}
                currentView={currentView}
              />
            </CardContent>
          </Card>
        </div>

        {/* Right Properties Panel */}
        <PropertiesPanel
          selectedObject={selectedObject}
          selectedObjects={selectedObjects}
          canvas={fabricCanvas}
          productId={productId}
          printArea={printArea}
          onPrintAreaChange={setPrintArea}
        />
      </div>
    </div>
  );
};
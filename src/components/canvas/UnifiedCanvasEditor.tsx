import React, { useEffect, useState } from 'react';
import * as fabric from 'fabric';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { logger } from '@/utils/logger';
import { optimizeVectorForPrint, convertToSVG, PRINT_SPECS as VECTOR_PRINT_SPECS } from '@/utils/vectorGraphics';

// Import unified canvas system
import { CanvasProvider, useCanvas, useCanvasState, useCanvasActions, useCanvasHistory, useCanvasResponsive } from '@/contexts/CanvasContext';

// Import canvas components
import { CompactToolbar } from './CompactToolbar';
import { PrintifyProductHeader } from './professional/PrintifyProductHeader';
import { PropertiesPanel } from './PropertiesPanel';
import { PrecisionCanvas } from './professional/PrecisionCanvas';
import { ProfessionalMobileView } from './professional/ProfessionalMobileView';
import { VectorTools } from './VectorTools';
import { PRINT_SPECS } from './TShirtTemplate';

interface UnifiedCanvasEditorProps {
  initialDesignUrl?: string;
  onDesignChange?: (designData: string) => void;
  onExport?: (exportUrl: string) => void;
  designId?: string;
  productId?: string;
}

type ViewMode = 'front' | 'back' | 'sleeve-left' | 'sleeve-right';
type ActiveTool = 'select' | 'text' | 'shapes' | 'upload' | 'layers' | 'align' | 'photos' | 'graphics';

interface FabricObjectWithId extends fabric.Object {
  id?: string;
}

interface PrintArea {
  x: number;
  y: number;
  width: number;
  height: number;
  dpi: number;
}

const CANVAS_WIDTH = 500;
const CANVAS_HEIGHT = 600;

// Inner component that uses canvas context
const CanvasEditorContent: React.FC<UnifiedCanvasEditorProps> = ({
  initialDesignUrl,
  onDesignChange,
  onExport,
  productId = '1'
}) => {
  const { canvasRef } = useCanvas();
  const state = useCanvasState();
  const actions = useCanvasActions();
  const history = useCanvasHistory();
  const responsive = useCanvasResponsive();
  
  const [currentView, setCurrentView] = useState<ViewMode>('front');
  const [activeTool, setActiveTool] = useState<ActiveTool>('select');
  const [toolbarCollapsed, setToolbarCollapsed] = useState(false);
  const [printArea, setPrintArea] = useState<PrintArea>({
    x: 100,
    y: 120,
    width: 200,
    height: 240,
    dpi: 300
  });

  const { toast } = useToast();

  // Load product template and print area when canvas is ready
  useEffect(() => {
    if (state.canvas) {
      loadProductTemplate(state.canvas, currentView);
      addPrecisionPrintArea(state.canvas, printArea);
    }
  }, [state.canvas, currentView]);

  // Load initial design when canvas is ready
  useEffect(() => {
    if (state.canvas && initialDesignUrl) {
      loadInitialDesign(state.canvas, initialDesignUrl);
    }
  }, [state.canvas, initialDesignUrl]);

  // Track design changes
  useEffect(() => {
    if (state.canvas && onDesignChange) {
      const handleChange = () => {
        try {
          const canvasData = JSON.stringify(state.canvas!.toJSON());
          onDesignChange(canvasData);
        } catch (error) {
          logger.error('Failed to serialize canvas data for design change tracking', { error });
        }
      };

      state.canvas.on('object:modified', handleChange);
      state.canvas.on('object:added', handleChange);
      state.canvas.on('object:removed', handleChange);

      return () => {
        state.canvas!.off('object:modified', handleChange);
        state.canvas!.off('object:added', handleChange);
        state.canvas!.off('object:removed', handleChange);
      };
    }
  }, [state.canvas, onDesignChange]);

  const loadProductTemplate = (canvas: any, view: ViewMode) => {
    // Remove existing template
    const existingTemplate = canvas.getObjects().find((obj: FabricObjectWithId) => obj.id === 'template');
    if (existingTemplate) {
      canvas.remove(existingTemplate);
    }

    // Create product template (t-shirt outline)
    const template = new fabric.Rect({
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

  const addPrecisionPrintArea = (canvas: any, area: PrintArea) => {
    // Remove existing print area
    const existingPrintArea = canvas.getObjects().find((obj: FabricObjectWithId) => obj.id === 'printArea');
    if (existingPrintArea) {
      canvas.remove(existingPrintArea);
    }

    // Create precision print area guide
    const printAreaGuide = new fabric.Rect({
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

  const loadInitialDesign = async (canvas: any, imageUrl: string) => {
    try {
      const img = await fabric.Image.fromURL(imageUrl);
      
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
      
      toast({
        title: "Design Loaded! 🎨",
        description: "Your initial design has been loaded onto the canvas.",
      });
    } catch (error) {
      logger.error('Failed to load initial design onto canvas', {
        error,
        imageUrl,
        printArea
      });
      toast({
        title: "Design Load Failed",
        description: "Could not load the initial design. You can still create new designs.",
        variant: "destructive",
      });
    }
  };

  const handleToolSelect = (tool: ActiveTool) => {
    setActiveTool(tool);
  };

  const handleObjectAdd = (object: fabric.Object) => {
    actions.addObject(object);
  };

  const handleExport = () => {
    if (!state.canvas || !onExport) return;
    
    try {
      // Hide guides for export
      const printAreaGuide = state.canvas.getObjects().find((obj: FabricObjectWithId) => obj.id === 'printArea');
      const template = state.canvas.getObjects().find((obj: FabricObjectWithId) => obj.id === 'template');
      
      if (printAreaGuide) printAreaGuide.visible = false;
      if (template) template.visible = false;

      const dataURL = state.canvas.toDataURL({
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
      state.canvas.renderAll();

      onExport(dataURL);
      
      toast({
        title: "Design Exported! 📸",
        description: "Your design has been exported successfully.",
      });
    } catch (error) {
      console.error('Export failed:', error);
      toast({
        title: "Export Failed",
        description: "Could not export your design. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Mobile view for responsive design
  if (responsive.isMobile) {
    return (
      <ProfessionalMobileView
        canvas={state.canvas}
        selectedObject={state.selectedObject}
        activeTool={activeTool}
        onToolSelect={handleToolSelect}
        onObjectAdd={handleObjectAdd}
        onExport={handleExport}
        printArea={printArea}
        productId={productId}
      />
    );
  }

  // Desktop view
  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Professional Header */}
      <PrintifyProductHeader
        productId={productId}
        currentView={currentView}
        onViewChange={setCurrentView}
        onExport={handleExport}
        isLoading={state.isLoading}
        canUndo={history.canUndo}
        canRedo={history.canRedo}
        onUndo={history.undo}
        onRedo={history.redo}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Compact Left Toolbar */}
        <CompactToolbar
          activeTool={activeTool}
          onToolSelect={handleToolSelect}
          collapsed={toolbarCollapsed}
          onToggleCollapse={() => setToolbarCollapsed(!toolbarCollapsed)}
          selectedObject={state.selectedObject}
          canvas={state.canvas}
          onObjectAdd={handleObjectAdd}
        />

        {/* Main Canvas Area */}
        <div className="flex-1 flex items-center justify-center p-6">
          <Card className="bg-white shadow-lg border-0">
            <CardContent className="p-0">
              <div className="relative">
                <canvas
                  ref={canvasRef}
                  className="border border-gray-200 rounded-lg"
                />
                {state.isInitializing && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-lg">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mx-auto mb-2"></div>
                      <p className="text-sm text-gray-600">Initializing Canvas...</p>
                    </div>
                  </div>
                )}
                {state.error && (
                  <div className="absolute inset-0 flex items-center justify-center bg-red-50 rounded-lg">
                    <div className="text-center p-4">
                      <p className="text-red-600 mb-2">Canvas Error</p>
                      <p className="text-sm text-red-500">{state.error.message}</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Properties Panel */}
        <PropertiesPanel
          selectedObject={state.selectedObject}
          selectedObjects={state.selectedObjects}
          canvas={state.canvas}
          productId={productId}
          printArea={printArea}
          onPrintAreaChange={setPrintArea}
        />
        
        {/* Vector Tools */}
        <VectorTools
          canvas={state.canvas}
          onShapeCreate={handleObjectAdd}
        />      </div>
    </div>
  );
};

// Main component with Canvas Provider
export const UnifiedCanvasEditor: React.FC<UnifiedCanvasEditorProps> = (props) => {
  return (
    <CanvasProvider
      designId={props.designId}
      config={{
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
        backgroundColor: '#f8fafc'
      }}
      enablePersistence={true}
      enableGestures={true}
    >
      <CanvasEditorContent {...props} />
    </CanvasProvider>
  );
};

export default UnifiedCanvasEditor;
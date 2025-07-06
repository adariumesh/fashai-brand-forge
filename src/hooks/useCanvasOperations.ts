import { useState, useCallback } from 'react';
import * as fabric from 'fabric';
import { useToast } from '@/hooks/use-toast';
import { PrintifyExportValidator, PRINTIFY_SPECS } from '@/utils/printifyExport';

type ViewMode = 'front' | 'back' | 'sleeve-left' | 'sleeve-right';

const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 500;
const PRINT_AREA = {
  front: { x: 100, y: 120, width: 200, height: 240 },
  back: { x: 100, y: 120, width: 200, height: 240 },
  'sleeve-left': { x: 150, y: 200, width: 100, height: 120 },
  'sleeve-right': { x: 150, y: 200, width: 100, height: 120 }
};

const templateUrls = {
  front: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=500&fit=crop&q=80',
  back: 'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=400&h=500&fit=crop&q=80',
  'sleeve-left': 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=400&h=500&fit=crop&q=80',
  'sleeve-right': 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=400&h=500&fit=crop&q=80'
};

export const useCanvasOperations = (
  fabricCanvas: fabric.Canvas | null,
  currentView: ViewMode,
  onDesignChange?: (designData: string) => void,
  onExport?: (exportUrl: string) => void
) => {
  const [selectedObject, setSelectedObject] = useState<fabric.Object | null>(null);
  const [textValue, setTextValue] = useState('');
  const [fontSize, setFontSize] = useState([24]);
  const [fontFamily, setFontFamily] = useState('Arial');
  const [textColor, setTextColor] = useState('#000000');
  const { toast } = useToast();

  const loadTemplate = useCallback((canvas: fabric.Canvas, view: ViewMode) => {
    fabric.Image.fromURL(templateUrls[view], (img) => {
      img.set({
        left: 0,
        top: 0,
        selectable: false,
        evented: false,
        opacity: 0.3
      });
      img.scaleToWidth(CANVAS_WIDTH);
      canvas.add(img);
      canvas.sendToBack(img);
      canvas.renderAll();
    });
  }, []);

  const addPrintAreaGuide = useCallback((canvas: fabric.Canvas, view: ViewMode) => {
    const printArea = PRINT_AREA[view];
    const guide = new fabric.Rect({
      left: printArea.x,
      top: printArea.y,
      width: printArea.width,
      height: printArea.height,
      fill: 'transparent',
      stroke: '#3b82f6',
      strokeWidth: 2,
      strokeDashArray: [5, 5],
      selectable: false,
      evented: false,
      opacity: 0.7
    });
    canvas.add(guide);
  }, []);

  const addText = useCallback(() => {
    if (!fabricCanvas || !textValue.trim()) return;

    const text = new fabric.Text(textValue, {
      left: CANVAS_WIDTH / 2,
      top: CANVAS_HEIGHT / 2,
      originX: 'center',
      originY: 'center',
      fontFamily: fontFamily,
      fontSize: fontSize[0],
      fill: textColor
    });

    fabricCanvas.add(text);
    fabricCanvas.setActiveObject(text);
    fabricCanvas.renderAll();
    setTextValue('');

    if (onDesignChange) {
      onDesignChange(JSON.stringify(fabricCanvas.toJSON()));
    }

    toast({
      title: "Text Added",
      description: "Your text has been added to the canvas",
    });
  }, [fabricCanvas, textValue, fontFamily, fontSize, textColor, onDesignChange, toast]);

  const uploadImage = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file || !fabricCanvas) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const imageUrl = event.target?.result as string;
        fabric.Image.fromURL(imageUrl, (img) => {
          const printArea = PRINT_AREA[currentView];
          img.scaleToWidth(Math.min(printArea.width * 0.6, img.width || 100));
          img.set({
            left: printArea.x + printArea.width / 2,
            top: printArea.y + printArea.height / 2,
            originX: 'center',
            originY: 'center'
          });
          fabricCanvas.add(img);
          fabricCanvas.setActiveObject(img);
          fabricCanvas.renderAll();

          if (onDesignChange) {
            onDesignChange(JSON.stringify(fabricCanvas.toJSON()));
          }
        });
      };
      reader.readAsDataURL(file);
    };
    input.click();
  }, [fabricCanvas, currentView, onDesignChange]);

  const deleteSelected = useCallback(() => {
    if (!fabricCanvas || !selectedObject) return;
    fabricCanvas.remove(selectedObject);
    fabricCanvas.renderAll();
    setSelectedObject(null);

    if (onDesignChange) {
      onDesignChange(JSON.stringify(fabricCanvas.toJSON()));
    }
  }, [fabricCanvas, selectedObject, onDesignChange]);

  const rotateSelected = useCallback((direction: 'left' | 'right') => {
    if (!selectedObject || !fabricCanvas) return;
    const currentAngle = selectedObject.angle || 0;
    const newAngle = direction === 'left' ? currentAngle - 15 : currentAngle + 15;
    selectedObject.rotate(newAngle);
    fabricCanvas.renderAll();

    if (onDesignChange) {
      onDesignChange(JSON.stringify(fabricCanvas.toJSON()));
    }
  }, [selectedObject, fabricCanvas, onDesignChange]);

  const exportDesign = useCallback(() => {
    if (!fabricCanvas) return;

    try {
      // Determine placement type based on current view
      const placementType = currentView === 'front' ? 'tshirt-front' : 
                           currentView === 'back' ? 'tshirt-back' : 'sleeve';
      
      // Export at Printify-compliant resolution
      const { dataURL, validation } = PrintifyExportValidator.exportAtPrintifyResolution(
        fabricCanvas, 
        placementType as keyof typeof PRINTIFY_SPECS
      );
      
      // Show validation results to user
      if (!validation.isValid) {
        toast({
          title: "Export Quality Warning",
          description: `Issues found: ${validation.errors.join(', ')}`,
          variant: "destructive",
        });
      } else if (validation.warnings.length > 0) {
        toast({
          title: "Export Notice",
          description: `Warnings: ${validation.warnings.join(', ')}`,
        });
      }
      
      // Call parent export handler with high-res data
      if (onExport) {
        onExport(dataURL);
      }

      // Download option with quality info in filename
      const link = document.createElement('a');
      const spec = PRINTIFY_SPECS[placementType as keyof typeof PRINTIFY_SPECS];
      link.download = `design-${currentView}-${spec.width}x${spec.height}-${Date.now()}.png`;
      link.href = dataURL;
      link.click();

      toast({
        title: "Design Exported (Printify Ready)",
        description: `High-resolution ${validation.dimensions.width}x${validation.dimensions.height}px export created`,
      });
      
    } catch (error) {
      console.error('Export failed:', error);
      toast({
        title: "Export Failed",
        description: "Could not export design. Please try again.",
        variant: "destructive",
      });
    }
  }, [fabricCanvas, currentView, onExport, toast]);

  const updateSelectedProperties = useCallback(() => {
    if (!selectedObject || !(selectedObject instanceof fabric.Text) || !fabricCanvas) return;
    
    selectedObject.set({
      fontSize: fontSize[0],
      fontFamily: fontFamily,
      fill: textColor
    });
    fabricCanvas.renderAll();

    if (onDesignChange) {
      onDesignChange(JSON.stringify(fabricCanvas.toJSON()));
    }
  }, [selectedObject, fontSize, fontFamily, textColor, fabricCanvas, onDesignChange]);

  return {
    // State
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
    
    // Operations
    loadTemplate,
    addPrintAreaGuide,
    addText,
    uploadImage,
    deleteSelected,
    rotateSelected,
    exportDesign,
    updateSelectedProperties,
    
    // Constants
    CANVAS_WIDTH,
    CANVAS_HEIGHT,
    PRINT_AREA
  };
};
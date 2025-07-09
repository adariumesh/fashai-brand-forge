
import { useState, useCallback } from 'react';
import { Canvas, FabricText, FabricImage, Rect, Object as FabricObject } from 'fabric';

interface FabricObjectWithId extends FabricObject {
  id?: string;
}

export const useCanvasOperations = (
  canvas: Canvas | null,
  currentView: string,
  onDesignChange?: (data: string) => void,
  onExport?: (url: string) => void
) => {
  const [selectedObject, setSelectedObject] = useState<FabricObject | null>(null);
  const [textValue, setTextValue] = useState('Your Text Here');
  const [fontSize, setFontSize] = useState([24]);
  const [fontFamily, setFontFamily] = useState('Arial');
  const [textColor, setTextColor] = useState('#000000');

  const CANVAS_WIDTH = 400;
  const CANVAS_HEIGHT = 500;

  const loadTemplate = useCallback((canvas: Canvas, view: string) => {
    // Clear existing template
    const existingTemplate = canvas.getObjects().find(obj => (obj as FabricObjectWithId).id === 'template');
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
      evented: false
    });

    (template as FabricObjectWithId).id = 'template';
    canvas.add(template);
    canvas.sendObjectToBack(template);
  }, []);

  const addPrintAreaGuide = useCallback((canvas: Canvas, view: string) => {
    // Remove existing print area
    const existingPrintArea = canvas.getObjects().find(obj => (obj as FabricObjectWithId).id === 'printArea');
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
      evented: false
    });

    (printArea as FabricObjectWithId).id = 'printArea';
    canvas.add(printArea);
    canvas.renderAll();
  }, []);

  const addText = useCallback(() => {
    if (!canvas || !textValue.trim()) return;

    const text = new FabricText(textValue, {
      left: 200,
      top: 240,
      fontSize: fontSize[0],
      fontFamily: fontFamily,
      fill: textColor,
      originX: 'center',
      originY: 'center'
    });

    canvas.add(text);
    canvas.setActiveObject(text);
    canvas.renderAll();
    
    if (onDesignChange) {
      onDesignChange(JSON.stringify(canvas.toJSON()));
    }
  }, [canvas, textValue, fontSize, fontFamily, textColor, onDesignChange]);

  const uploadImage = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file && canvas) {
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
            canvas.add(img);
            canvas.renderAll();
            
            if (onDesignChange) {
              onDesignChange(JSON.stringify(canvas.toJSON()));
            }
          });
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  }, [canvas, onDesignChange]);

  const deleteSelected = useCallback(() => {
    if (!canvas || !selectedObject) return;
    canvas.remove(selectedObject);
    canvas.renderAll();
    setSelectedObject(null);
    
    if (onDesignChange) {
      onDesignChange(JSON.stringify(canvas.toJSON()));
    }
  }, [canvas, selectedObject, onDesignChange]);

  const rotateSelected = useCallback((direction: 'left' | 'right') => {
    if (!canvas || !selectedObject) return;
    const angle = direction === 'left' ? -15 : 15;
    selectedObject.rotate((selectedObject.angle || 0) + angle);
    canvas.renderAll();
    
    if (onDesignChange) {
      onDesignChange(JSON.stringify(canvas.toJSON()));
    }
  }, [canvas, selectedObject, onDesignChange]);

  const exportDesign = useCallback(() => {
    if (!canvas || !onExport) return;
    
    // Hide guides temporarily
    const printArea = canvas.getObjects().find(obj => (obj as FabricObjectWithId).id === 'printArea');
    if (printArea) {
      printArea.visible = false;
    }

    const dataURL = canvas.toDataURL({
      format: 'png',
      quality: 1,
      multiplier: 4 // High resolution for printing
    });

    // Show guides again
    if (printArea) {
      printArea.visible = true;
      canvas.renderAll();
    }

    onExport(dataURL);
  }, [canvas, onExport]);

  const updateSelectedProperties = useCallback(() => {
    if (!canvas || !selectedObject || selectedObject.type !== 'text') return;
    
    selectedObject.set({
      fontSize: fontSize[0],
      fontFamily: fontFamily,
      fill: textColor
    });
    canvas.renderAll();
    
    if (onDesignChange) {
      onDesignChange(JSON.stringify(canvas.toJSON()));
    }
  }, [canvas, selectedObject, fontSize, fontFamily, textColor, onDesignChange]);

  return {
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
    rotateSelected: (direction: 'left' | 'right') => rotateSelected(direction),
    exportDesign,
    updateSelectedProperties,
    CANVAS_WIDTH,
    CANVAS_HEIGHT
  };
};

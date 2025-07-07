import { useState, useCallback, useRef } from 'react';
import * as fabric from 'fabric';

interface AlignmentGuide {
  type: 'vertical' | 'horizontal';
  position: number;
  objects: fabric.Object[];
  strength: number; // 0-1, how strong the magnetic pull is
}

interface SmartAlignmentOptions {
  snapThreshold: number; // pixels
  enableMagneticSnap: boolean;
  showVisualGuides: boolean;
  enableSmartSpacing: boolean;
  gridSize: number;
}

interface AIAlignmentSuggestion {
  type: 'alignment' | 'spacing' | 'balance' | 'hierarchy';
  message: string;
  confidence: number;
  action?: () => void;
}

export const useAISmartAlignment = (canvas: fabric.Canvas | null) => {
  const [options, setOptions] = useState<SmartAlignmentOptions>({
    snapThreshold: 10,
    enableMagneticSnap: true,
    showVisualGuides: true,
    enableSmartSpacing: true,
    gridSize: 20
  });

  const [activeGuides, setActiveGuides] = useState<AlignmentGuide[]>([]);
  const [suggestions, setSuggestions] = useState<AIAlignmentSuggestion[]>([]);
  const guideLines = useRef<fabric.Line[]>([]);

  // Calculate alignment guides based on existing objects
  const calculateAlignmentGuides = useCallback((movingObject: fabric.Object): AlignmentGuide[] => {
    if (!canvas) return [];

    const objects = canvas.getObjects().filter(obj => 
      obj !== movingObject && 
      obj.selectable !== false &&
      obj.visible
    );

    const guides: AlignmentGuide[] = [];
    
    objects.forEach(obj => {
      const objBounds = obj.getBoundingRect();
      const movingBounds = movingObject.getBoundingRect();

      // Vertical alignment guides
      const verticalPositions = [
        { pos: objBounds.left, type: 'left-edge' },
        { pos: objBounds.left + objBounds.width / 2, type: 'center' },
        { pos: objBounds.left + objBounds.width, type: 'right-edge' }
      ];

      verticalPositions.forEach(({ pos, type }) => {
        const distance = Math.abs(pos - (movingBounds.left + movingBounds.width / 2));
        if (distance < options.snapThreshold * 3) {
          guides.push({
            type: 'vertical',
            position: pos,
            objects: [obj],
            strength: Math.max(0, 1 - distance / (options.snapThreshold * 3))
          });
        }
      });

      // Horizontal alignment guides
      const horizontalPositions = [
        { pos: objBounds.top, type: 'top-edge' },
        { pos: objBounds.top + objBounds.height / 2, type: 'center' },
        { pos: objBounds.top + objBounds.height, type: 'bottom-edge' }
      ];

      horizontalPositions.forEach(({ pos, type }) => {
        const distance = Math.abs(pos - (movingBounds.top + movingBounds.height / 2));
        if (distance < options.snapThreshold * 3) {
          guides.push({
            type: 'horizontal',
            position: pos,
            objects: [obj],
            strength: Math.max(0, 1 - distance / (options.snapThreshold * 3))
          });
        }
      });
    });

    // Add canvas center guides
    if (canvas.width && canvas.height) {
      guides.push({
        type: 'vertical',
        position: canvas.width / 2,
        objects: [],
        strength: 0.8
      });
      
      guides.push({
        type: 'horizontal',
        position: canvas.height / 2,
        objects: [],
        strength: 0.8
      });
    }

    return guides;
  }, [canvas, options.snapThreshold]);

  // Apply magnetic snap to object position
  const applyMagneticSnap = useCallback((object: fabric.Object, guides: AlignmentGuide[]) => {
    if (!options.enableMagneticSnap) return;

    const bounds = object.getBoundingRect();
    let snapX = bounds.left;
    let snapY = bounds.top;
    let snappedToGuide = false;

    // Find strongest vertical guide
    const verticalGuides = guides.filter(g => g.type === 'vertical');
    const strongestVertical = verticalGuides.reduce((strongest, guide) => {
      const distance = Math.abs(guide.position - (bounds.left + bounds.width / 2));
      return distance < options.snapThreshold && guide.strength > (strongest?.strength || 0) 
        ? guide : strongest;
    }, null as AlignmentGuide | null);

    if (strongestVertical) {
      snapX = strongestVertical.position - bounds.width / 2;
      snappedToGuide = true;
    }

    // Find strongest horizontal guide
    const horizontalGuides = guides.filter(g => g.type === 'horizontal');
    const strongestHorizontal = horizontalGuides.reduce((strongest, guide) => {
      const distance = Math.abs(guide.position - (bounds.top + bounds.height / 2));
      return distance < options.snapThreshold && guide.strength > (strongest?.strength || 0) 
        ? guide : strongest;
    }, null as AlignmentGuide | null);

    if (strongestHorizontal) {
      snapY = strongestHorizontal.position - bounds.height / 2;
      snappedToGuide = true;
    }

    // Apply snap with smooth animation
    if (snappedToGuide) {
      object.animate({
        left: snapX,
        top: snapY
      }, {
        duration: 150,
        easing: fabric.util.ease.easeOutCubic,
        onChange: () => canvas?.renderAll()
      });
    }
  }, [canvas, options.enableMagneticSnap, options.snapThreshold]);

  // Draw visual alignment guides
  const drawVisualGuides = useCallback((guides: AlignmentGuide[]) => {
    if (!canvas || !options.showVisualGuides) return;

    // Remove existing guide lines
    guideLines.current.forEach(line => canvas.remove(line));
    guideLines.current = [];

    // Draw new guide lines
    guides.forEach(guide => {
      if (guide.strength < 0.3) return; // Only show strong guides

      const line = new fabric.Line(
        guide.type === 'vertical' 
          ? [guide.position, 0, guide.position, canvas.height || 500]
          : [0, guide.position, canvas.width || 400, guide.position],
        {
          stroke: `rgba(99, 102, 241, ${guide.strength * 0.8})`,
          strokeWidth: 1,
          strokeDashArray: [5, 5],
          selectable: false,
          evented: false,
          excludeFromExport: true
        }
      );

      canvas.add(line);
      guideLines.current.push(line);
    });

    canvas.renderAll();
  }, [canvas, options.showVisualGuides]);

  // Analyze design and generate AI suggestions
  const generateAISuggestions = useCallback(() => {
    if (!canvas) return;

    const objects = canvas.getObjects().filter(obj => obj.selectable !== false);
    const newSuggestions: AIAlignmentSuggestion[] = [];

    // Check for misaligned objects
    const centerX = (canvas.width || 400) / 2;
    const centerY = (canvas.height || 500) / 2;

    objects.forEach(obj => {
      const bounds = obj.getBoundingRect();
      const objCenterX = bounds.left + bounds.width / 2;
      const objCenterY = bounds.top + bounds.height / 2;

      // Check if object is slightly off-center
      if (Math.abs(objCenterX - centerX) > 5 && Math.abs(objCenterX - centerX) < 30) {
        newSuggestions.push({
          type: 'alignment',
          message: 'This element is slightly off-center. Would you like me to center it?',
          confidence: 0.8,
          action: () => {
            obj.animate({
              left: centerX - bounds.width / 2
            }, {
              duration: 300,
              onChange: () => canvas.renderAll()
            });
          }
        });
      }

      // Check for poor spacing
      const nearbyObjects = objects.filter(other => {
        if (other === obj) return false;
        const otherBounds = other.getBoundingRect();
        const distance = Math.sqrt(
          Math.pow(objCenterX - (otherBounds.left + otherBounds.width / 2), 2) +
          Math.pow(objCenterY - (otherBounds.top + otherBounds.height / 2), 2)
        );
        return distance < 100;
      });

      if (nearbyObjects.length > 0) {
        newSuggestions.push({
          type: 'spacing',
          message: 'These elements could use better spacing for visual balance.',
          confidence: 0.6,
          action: () => {
            // Implement smart spacing logic
            console.log('Applying smart spacing...');
          }
        });
      }
    });

    // Check for hierarchy issues
    const textObjects = objects.filter(obj => obj.type === 'textbox' || obj.type === 'text');
    if (textObjects.length > 1) {
      // Analyze font sizes for hierarchy
      const fontSizes = textObjects.map(obj => (obj as any).fontSize || 12);
      const hasHierarchy = Math.max(...fontSizes) - Math.min(...fontSizes) > 8;
      
      if (!hasHierarchy) {
        newSuggestions.push({
          type: 'hierarchy',
          message: 'Consider creating visual hierarchy with different font sizes.',
          confidence: 0.7
        });
      }
    }

    setSuggestions(newSuggestions);
  }, [canvas]);

  // Initialize smart alignment on canvas
  const initializeSmartAlignment = useCallback(() => {
    if (!canvas) return;

    canvas.on('object:moving', (e) => {
      const object = e.target;
      if (!object) return;

      const guides = calculateAlignmentGuides(object);
      setActiveGuides(guides);
      drawVisualGuides(guides);
    });

    canvas.on('object:moved', (e) => {
      const object = e.target;
      if (!object) return;

      const guides = calculateAlignmentGuides(object);
      applyMagneticSnap(object, guides);
      
      // Clear guides after a delay
      setTimeout(() => {
        guideLines.current.forEach(line => canvas.remove(line));
        guideLines.current = [];
        canvas.renderAll();
        setActiveGuides([]);
      }, 1000);

      // Generate new suggestions after movement
      setTimeout(generateAISuggestions, 500);
    });

    canvas.on('selection:cleared', () => {
      // Clear guides when no object is selected
      guideLines.current.forEach(line => canvas.remove(line));
      guideLines.current = [];
      canvas.renderAll();
      setActiveGuides([]);
    });

    // Initial analysis
    generateAISuggestions();
  }, [canvas, calculateAlignmentGuides, drawVisualGuides, applyMagneticSnap, generateAISuggestions]);

  // Smart grid snap
  const snapToGrid = useCallback((object: fabric.Object) => {
    if (!options.enableMagneticSnap) return;

    const bounds = object.getBoundingRect();
    const gridSize = options.gridSize;

    const snappedLeft = Math.round(bounds.left / gridSize) * gridSize;
    const snappedTop = Math.round(bounds.top / gridSize) * gridSize;

    object.animate({
      left: snappedLeft,
      top: snappedTop
    }, {
      duration: 150,
      onChange: () => canvas?.renderAll()
    });
  }, [canvas, options.enableMagneticSnap, options.gridSize]);

  // Apply AI suggestion
  const applySuggestion = useCallback((suggestion: AIAlignmentSuggestion) => {
    if (suggestion.action) {
      suggestion.action();
    }
    
    // Remove applied suggestion
    setSuggestions(prev => prev.filter(s => s !== suggestion));
  }, []);

  // Dismiss suggestion
  const dismissSuggestion = useCallback((suggestion: AIAlignmentSuggestion) => {
    setSuggestions(prev => prev.filter(s => s !== suggestion));
  }, []);

  return {
    options,
    setOptions,
    activeGuides,
    suggestions,
    initializeSmartAlignment,
    snapToGrid,
    applySuggestion,
    dismissSuggestion,
    generateAISuggestions
  };
};
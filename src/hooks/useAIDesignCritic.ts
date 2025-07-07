import { useState, useCallback, useEffect } from 'react';
import * as fabric from 'fabric';

interface DesignCritique {
  id: string;
  type: 'contrast' | 'readability' | 'composition' | 'hierarchy' | 'spacing' | 'alignment' | 'color';
  severity: 'low' | 'medium' | 'high';
  message: string;
  suggestion: string;
  affectedObjects: fabric.Object[];
  confidence: number;
  autoFix?: () => void;
}

interface DesignMetrics {
  contrast: number;
  balance: number;
  hierarchy: number;
  spacing: number;
  readability: number;
  overallScore: number;
}

interface ColorAnalysis {
  dominantColors: string[];
  contrast: number;
  harmony: number;
  accessibility: boolean;
}

export const useAIDesignCritic = (canvas: fabric.Canvas | null) => {
  const [critiques, setCritiques] = useState<DesignCritique[]>([]);
  const [metrics, setMetrics] = useState<DesignMetrics>({
    contrast: 0,
    balance: 0,
    hierarchy: 0,
    spacing: 0,
    readability: 0,
    overallScore: 0
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [realTimeEnabled, setRealTimeEnabled] = useState(true);

  // Calculate color contrast between two colors
  const calculateContrast = useCallback((color1: string, color2: string): number => {
    const getLuminance = (color: string): number => {
      // Convert hex to RGB
      const hex = color.replace('#', '');
      const r = parseInt(hex.substr(0, 2), 16) / 255;
      const g = parseInt(hex.substr(2, 2), 16) / 255;
      const b = parseInt(hex.substr(4, 2), 16) / 255;

      // Calculate relative luminance
      const toLinear = (c: number) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
    };

    const lum1 = getLuminance(color1);
    const lum2 = getLuminance(color2);
    const brighter = Math.max(lum1, lum2);
    const darker = Math.min(lum1, lum2);
    
    return (brighter + 0.05) / (darker + 0.05);
  }, []);

  // Analyze text readability
  const analyzeTextReadability = useCallback((objects: fabric.Object[]): DesignCritique[] => {
    const textObjects = objects.filter(obj => obj.type === 'textbox' || obj.type === 'text');
    const critiques: DesignCritique[] = [];

    textObjects.forEach(textObj => {
      const textColor = (textObj as any).fill || '#000000';
      const backgroundColor = canvas?.backgroundColor || '#ffffff';
      
      // Calculate contrast ratio
      const contrast = calculateContrast(textColor, backgroundColor);
      
      if (contrast < 4.5) { // WCAG AA standard
        critiques.push({
          id: `contrast-${textObj.get('uid') || Date.now()}`,
          type: 'contrast',
          severity: contrast < 3 ? 'high' : 'medium',
          message: `Text contrast ratio is ${contrast.toFixed(1)}:1, which may be hard to read.`,
          suggestion: 'Consider using darker text or a lighter background for better readability.',
          affectedObjects: [textObj],
          confidence: 0.9,
          autoFix: () => {
            // Auto-fix by adjusting text color
            const newColor = backgroundColor === '#ffffff' ? '#000000' : '#ffffff';
            textObj.set('fill', newColor);
            canvas?.renderAll();
          }
        });
      }

      // Check font size
      const fontSize = (textObj as any).fontSize || 12;
      if (fontSize < 14) {
        critiques.push({
          id: `font-size-${textObj.get('uid') || Date.now()}`,
          type: 'readability',
          severity: fontSize < 10 ? 'high' : 'medium',
          message: `Font size ${fontSize}px might be too small for comfortable reading.`,
          suggestion: 'Consider using a larger font size (at least 14px for body text).',
          affectedObjects: [textObj],
          confidence: 0.8,
          autoFix: () => {
            textObj.set('fontSize', Math.max(14, fontSize * 1.2));
            canvas?.renderAll();
          }
        });
      }
    });

    return critiques;
  }, [canvas, calculateContrast]);

  // Analyze visual hierarchy
  const analyzeHierarchy = useCallback((objects: fabric.Object[]): DesignCritique[] => {
    const textObjects = objects.filter(obj => obj.type === 'textbox' || obj.type === 'text');
    const critiques: DesignCritique[] = [];

    if (textObjects.length > 1) {
      const fontSizes = textObjects.map(obj => (obj as any).fontSize || 12);
      const maxSize = Math.max(...fontSizes);
      const minSize = Math.min(...fontSizes);
      const sizeRange = maxSize - minSize;

      // Check if there's enough hierarchy
      if (sizeRange < 6) {
        critiques.push({
          id: 'hierarchy-weak',
          type: 'hierarchy',
          severity: 'medium',
          message: 'Text elements have similar sizes, making it hard to establish visual hierarchy.',
          suggestion: 'Create clear hierarchy by using significantly different font sizes for headings and body text.',
          affectedObjects: textObjects,
          confidence: 0.7,
          autoFix: () => {
            // Auto-fix by creating hierarchy
            textObjects.forEach((obj, index) => {
              const newSize = index === 0 ? 24 : 14; // First element as heading
              obj.set('fontSize', newSize);
            });
            canvas?.renderAll();
          }
        });
      }
    }

    return critiques;
  }, [canvas]);

  // Analyze composition and balance
  const analyzeComposition = useCallback((objects: fabric.Object[]): DesignCritique[] => {
    const critiques: DesignCritique[] = [];
    
    if (!canvas || objects.length === 0) return critiques;

    const canvasCenter = {
      x: (canvas.width || 400) / 2,
      y: (canvas.height || 500) / 2
    };

    // Calculate visual weight distribution
    let totalWeight = 0;
    let weightedX = 0;
    let weightedY = 0;

    objects.forEach(obj => {
      const bounds = obj.getBoundingRect();
      const objCenter = {
        x: bounds.left + bounds.width / 2,
        y: bounds.top + bounds.height / 2
      };
      
      // Calculate visual weight (size * opacity)
      const weight = (bounds.width * bounds.height) * (obj.opacity || 1);
      totalWeight += weight;
      weightedX += objCenter.x * weight;
      weightedY += objCenter.y * weight;
    });

    if (totalWeight > 0) {
      const visualCenter = {
        x: weightedX / totalWeight,
        y: weightedY / totalWeight
      };

      // Check if design is too off-balance
      const offsetX = Math.abs(visualCenter.x - canvasCenter.x);
      const offsetY = Math.abs(visualCenter.y - canvasCenter.y);
      const maxOffset = Math.min(canvas.width || 400, canvas.height || 500) * 0.15;

      if (offsetX > maxOffset || offsetY > maxOffset) {
        critiques.push({
          id: 'composition-balance',
          type: 'composition',
          severity: 'medium',
          message: 'Design appears visually unbalanced. Elements are heavily weighted to one side.',
          suggestion: 'Try redistributing elements to create better visual balance.',
          affectedObjects: objects,
          confidence: 0.6
        });
      }
    }

    // Check for overcrowding
    const totalArea = objects.reduce((sum, obj) => {
      const bounds = obj.getBoundingRect();
      return sum + (bounds.width * bounds.height);
    }, 0);

    const canvasArea = (canvas.width || 400) * (canvas.height || 500);
    const coverage = totalArea / canvasArea;

    if (coverage > 0.7) {
      critiques.push({
        id: 'composition-crowded',
        type: 'spacing',
        severity: 'medium',
        message: 'Design feels overcrowded. Elements are taking up too much space.',
        suggestion: 'Consider reducing the number of elements or increasing white space.',
        affectedObjects: objects,
        confidence: 0.7
      });
    }

    return critiques;
  }, [canvas]);

  // Analyze spacing between objects
  const analyzeSpacing = useCallback((objects: fabric.Object[]): DesignCritique[] => {
    const critiques: DesignCritique[] = [];
    
    for (let i = 0; i < objects.length; i++) {
      for (let j = i + 1; j < objects.length; j++) {
        const obj1 = objects[i];
        const obj2 = objects[j];
        
        const bounds1 = obj1.getBoundingRect();
        const bounds2 = obj2.getBoundingRect();
        
        // Calculate minimum distance between objects
        const centerDistance = Math.sqrt(
          Math.pow((bounds1.left + bounds1.width / 2) - (bounds2.left + bounds2.width / 2), 2) +
          Math.pow((bounds1.top + bounds1.height / 2) - (bounds2.top + bounds2.height / 2), 2)
        );
        
        const minSeparation = Math.min(bounds1.width, bounds1.height, bounds2.width, bounds2.height) * 0.5;
        
        if (centerDistance < minSeparation) {
          critiques.push({
            id: `spacing-${i}-${j}`,
            type: 'spacing',
            severity: centerDistance < minSeparation * 0.5 ? 'high' : 'medium',
            message: 'Elements are too close together, creating visual clutter.',
            suggestion: 'Increase spacing between elements for better readability and visual appeal.',
            affectedObjects: [obj1, obj2],
            confidence: 0.8
          });
        }
      }
    }

    return critiques;
  }, []);

  // Calculate design metrics
  const calculateMetrics = useCallback((objects: fabric.Object[]): DesignMetrics => {
    if (!canvas || objects.length === 0) {
      return { contrast: 0, balance: 0, hierarchy: 0, spacing: 0, readability: 0, overallScore: 0 };
    }

    // Contrast score (based on text contrast)
    const textObjects = objects.filter(obj => obj.type === 'textbox' || obj.type === 'text');
    let contrastScore = 1;
    if (textObjects.length > 0) {
      const avgContrast = textObjects.reduce((sum, obj) => {
        const textColor = (obj as any).fill || '#000000';
        const backgroundColor = canvas.backgroundColor || '#ffffff';
        return sum + calculateContrast(textColor, backgroundColor);
      }, 0) / textObjects.length;
      contrastScore = Math.min(1, avgContrast / 7); // Normalize to 0-1
    }

    // Balance score (based on visual weight distribution)
    const canvasCenter = { x: (canvas.width || 400) / 2, y: (canvas.height || 500) / 2 };
    let totalWeight = 0;
    let weightedX = 0;
    let weightedY = 0;

    objects.forEach(obj => {
      const bounds = obj.getBoundingRect();
      const weight = bounds.width * bounds.height * (obj.opacity || 1);
      totalWeight += weight;
      weightedX += (bounds.left + bounds.width / 2) * weight;
      weightedY += (bounds.top + bounds.height / 2) * weight;
    });

    const balanceScore = totalWeight > 0 ? 
      1 - Math.min(1, (
        Math.abs(weightedX / totalWeight - canvasCenter.x) +
        Math.abs(weightedY / totalWeight - canvasCenter.y)
      ) / Math.min(canvas.width || 400, canvas.height || 500)) : 1;

    // Hierarchy score
    const fontSizes = textObjects.map(obj => (obj as any).fontSize || 12);
    const hierarchyScore = fontSizes.length > 1 ? 
      Math.min(1, (Math.max(...fontSizes) - Math.min(...fontSizes)) / 20) : 1;

    // Spacing score (inverse of overcrowding)
    const totalArea = objects.reduce((sum, obj) => {
      const bounds = obj.getBoundingRect();
      return sum + (bounds.width * bounds.height);
    }, 0);
    const spacingScore = Math.max(0, 1 - (totalArea / ((canvas.width || 400) * (canvas.height || 500))));

    // Readability score (based on font sizes and contrast)
    const readabilityScore = textObjects.length > 0 ?
      textObjects.reduce((sum, obj) => {
        const fontSize = (obj as any).fontSize || 12;
        return sum + Math.min(1, fontSize / 16);
      }, 0) / textObjects.length : 1;

    const overallScore = (contrastScore + balanceScore + hierarchyScore + spacingScore + readabilityScore) / 5;

    return {
      contrast: contrastScore,
      balance: balanceScore,
      hierarchy: hierarchyScore,
      spacing: spacingScore,
      readability: readabilityScore,
      overallScore
    };
  }, [canvas, calculateContrast]);

  // Main analysis function
  const analyzeDesign = useCallback(async () => {
    if (!canvas) return;

    setIsAnalyzing(true);
    
    const objects = canvas.getObjects().filter(obj => obj.selectable !== false);
    const newCritiques: DesignCritique[] = [];

    // Run all analysis functions
    newCritiques.push(...analyzeTextReadability(objects));
    newCritiques.push(...analyzeHierarchy(objects));
    newCritiques.push(...analyzeComposition(objects));
    newCritiques.push(...analyzeSpacing(objects));

    // Calculate metrics
    const newMetrics = calculateMetrics(objects);

    setCritiques(newCritiques);
    setMetrics(newMetrics);
    setIsAnalyzing(false);
  }, [canvas, analyzeTextReadability, analyzeHierarchy, analyzeComposition, analyzeSpacing, calculateMetrics]);

  // Auto-fix a critique
  const applyCritiqueFix = useCallback((critique: DesignCritique) => {
    if (critique.autoFix) {
      critique.autoFix();
      // Re-analyze after fix
      setTimeout(analyzeDesign, 500);
    }
  }, [analyzeDesign]);

  // Dismiss a critique
  const dismissCritique = useCallback((critiqueId: string) => {
    setCritiques(prev => prev.filter(c => c.id !== critiqueId));
  }, []);

  // Real-time analysis setup
  useEffect(() => {
    if (!canvas || !realTimeEnabled) return;

    const handleCanvasChange = () => {
      // Debounce analysis
      const timeoutId = setTimeout(analyzeDesign, 1000);
      return () => clearTimeout(timeoutId);
    };

    canvas.on('object:added', handleCanvasChange);
    canvas.on('object:removed', handleCanvasChange);
    canvas.on('object:modified', handleCanvasChange);

    // Initial analysis
    analyzeDesign();

    return () => {
      canvas.off('object:added', handleCanvasChange);
      canvas.off('object:removed', handleCanvasChange);
      canvas.off('object:modified', handleCanvasChange);
    };
  }, [canvas, realTimeEnabled, analyzeDesign]);

  return {
    critiques,
    metrics,
    isAnalyzing,
    realTimeEnabled,
    setRealTimeEnabled,
    analyzeDesign,
    applyCritiqueFix,
    dismissCritique
  };
};
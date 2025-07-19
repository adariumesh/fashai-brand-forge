import * as fabric from 'fabric';
import { logger } from '@/utils/logger';

// Professional vector graphics utilities for print-on-demand

interface VectorOptions {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  angle?: number;
  scaleX?: number;
  scaleY?: number;
}

interface PrintSpecs {
  dpi: number;
  bleed: number; // in mm
  safetyMargin: number; // in mm
  colorProfile: 'RGB' | 'CMYK';
}

// Create vector shapes with Fabric.js
export const createVector = (type: string, options: VectorOptions = {}): fabric.Object | null => {
  try {
    const defaultOptions = {
      left: options.x || 0,
      top: options.y || 0,
      fill: options.fill || '#000000',
      stroke: options.stroke || 'transparent',
      strokeWidth: options.strokeWidth || 0,
      opacity: options.opacity || 1,
      angle: options.angle || 0,
      scaleX: options.scaleX || 1,
      scaleY: options.scaleY || 1
    };

    switch (type.toLowerCase()) {
      case 'rectangle':
        return new fabric.Rect({
          ...defaultOptions,
          width: options.width || 100,
          height: options.height || 100
        });

      case 'circle':
        return new fabric.Circle({
          ...defaultOptions,
          radius: options.width ? options.width / 2 : 50
        });

      case 'ellipse':
        return new fabric.Ellipse({
          ...defaultOptions,
          rx: options.width ? options.width / 2 : 50,
          ry: options.height ? options.height / 2 : 30
        });

      case 'triangle':
        return new fabric.Triangle({
          ...defaultOptions,
          width: options.width || 100,
          height: options.height || 100
        });

      case 'line':
        return new fabric.Line([
          options.x || 0,
          options.y || 0,
          (options.x || 0) + (options.width || 100),
          (options.y || 0) + (options.height || 0)
        ], {
          ...defaultOptions,
          stroke: options.stroke || '#000000',
          strokeWidth: options.strokeWidth || 2
        });

      case 'polygon':
        // Create a simple star polygon as example
        const points = createStarPoints(5, options.width || 100);
        return new fabric.Polygon(points, defaultOptions);

      default:
        logger.warn(`Unknown vector type: ${type}`);
        return null;
    }
  } catch (error) {
    logger.error('Failed to create vector shape', { type, options, error });
    return null;
  }
};

// Create custom path from SVG path string
export const createVectorPath = (pathString: string, options: VectorOptions = {}): fabric.Path | null => {
  try {
    return new fabric.Path(pathString, {
      left: options.x || 0,
      top: options.y || 0,
      fill: options.fill || '#000000',
      stroke: options.stroke || 'transparent',
      strokeWidth: options.strokeWidth || 0,
      opacity: options.opacity || 1
    });
  } catch (error) {
    logger.error('Failed to create vector path', { pathString, options, error });
    return null;
  }
};

// Optimize vector for print production
export const optimizeVectorForPrint = (vector: fabric.Object, specs: PrintSpecs): fabric.Object => {
  try {
    // Convert to high DPI
    const scaleFactor = specs.dpi / 96; // 96 DPI is web standard
    vector.set({
      scaleX: (vector.scaleX || 1) * scaleFactor,
      scaleY: (vector.scaleY || 1) * scaleFactor
    });

    // Ensure stroke width is print-appropriate (minimum 0.25pt)
    const minStrokeWidth = 0.25 * (specs.dpi / 72); // 0.25pt to pixels
    if (vector.strokeWidth && vector.strokeWidth < minStrokeWidth) {
      vector.set('strokeWidth', minStrokeWidth);
    }

    // Convert colors for print if needed
    if (specs.colorProfile === 'CMYK') {
      // Basic RGB to CMYK approximation
      if (vector.fill && typeof vector.fill === 'string') {
        vector.set('fill', convertRGBtoCMYK(vector.fill));
      }
      if (vector.stroke && typeof vector.stroke === 'string') {
        vector.set('stroke', convertRGBtoCMYK(vector.stroke));
      }
    }

    logger.info('Vector optimized for print', { 
      specs, 
      scaleFactor,
      vectorType: vector.type 
    });
    
    return vector;
  } catch (error) {
    logger.error('Failed to optimize vector for print', { error, specs });
    return vector;
  }
};

// Convert canvas to high-quality SVG
export const convertToSVG = (canvas: fabric.Canvas, options = { includeBackground: true }): string => {
  try {
    const svgString = canvas.toSVG({
      suppressPreamble: false,
      width: canvas.width,
      height: canvas.height,
      viewBox: {
        x: 0,
        y: 0,
        width: canvas.width || 500,
        height: canvas.height || 600
      }
    });

    logger.info('Canvas converted to SVG', { 
      canvasSize: { width: canvas.width, height: canvas.height },
      objectCount: canvas.getObjects().length
    });
    
    return svgString;
  } catch (error) {
    logger.error('Failed to convert canvas to SVG', { error });
    return '';
  }
};

// Text to vector conversion for print safety
export const convertTextToVector = (textObject: fabric.Text): fabric.Path | null => {
  try {
    // Get text path - this requires the text to be rendered
    const pathString = textObject.path;
    if (!pathString) {
      logger.warn('Text object has no path property for vectorization');
      return null;
    }

    return new fabric.Path(pathString, {
      left: textObject.left,
      top: textObject.top,
      fill: textObject.fill,
      stroke: textObject.stroke,
      strokeWidth: textObject.strokeWidth,
      opacity: textObject.opacity,
      angle: textObject.angle,
      scaleX: textObject.scaleX,
      scaleY: textObject.scaleY
    });
  } catch (error) {
    logger.error('Failed to convert text to vector', { error });
    return null;
  }
};

// Helper: Create star polygon points
function createStarPoints(numPoints: number, radius: number): fabric.Point[] {
  const points: fabric.Point[] = [];
  const angleStep = (Math.PI * 2) / (numPoints * 2);
  const innerRadius = radius * 0.5;
  
  for (let i = 0; i < numPoints * 2; i++) {
    const angle = i * angleStep - Math.PI / 2;
    const r = i % 2 === 0 ? radius : innerRadius;
    points.push(new fabric.Point(
      r * Math.cos(angle),
      r * Math.sin(angle)
    ));
  }
  
  return points;
}

// Helper: Basic RGB to CMYK conversion
function convertRGBtoCMYK(rgbColor: string): string {
  // This is a basic approximation - real CMYK conversion requires color profiles
  const hex = rgbColor.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16) / 255;
  const g = parseInt(hex.substr(2, 2), 16) / 255;
  const b = parseInt(hex.substr(4, 2), 16) / 255;
  
  const k = 1 - Math.max(r, Math.max(g, b));
  const c = (1 - r - k) / (1 - k) || 0;
  const m = (1 - g - k) / (1 - k) || 0;
  const y = (1 - b - k) / (1 - k) || 0;
  
  // Convert back to RGB for web display (this is simplified)
  const r2 = Math.round(255 * (1 - c) * (1 - k));
  const g2 = Math.round(255 * (1 - m) * (1 - k));
  const b2 = Math.round(255 * (1 - y) * (1 - k));
  
  return `#${r2.toString(16).padStart(2, '0')}${g2.toString(16).padStart(2, '0')}${b2.toString(16).padStart(2, '0')}`;
}

// Export print specifications presets
export const PRINT_SPECS = {
  STANDARD: { dpi: 300, bleed: 3, safetyMargin: 5, colorProfile: 'RGB' as const },
  PREMIUM: { dpi: 600, bleed: 3, safetyMargin: 5, colorProfile: 'CMYK' as const },
  POSTER: { dpi: 150, bleed: 5, safetyMargin: 10, colorProfile: 'RGB' as const }
};

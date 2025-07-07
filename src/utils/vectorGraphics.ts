import * as fabric from 'fabric';

export interface VectorImportOptions {
  preserveAspectRatio: boolean;
  maxWidth?: number;
  maxHeight?: number;
  optimizeForPrint: boolean;
  simplifyPaths: boolean;
}

export interface VectorExportOptions {
  format: 'svg' | 'pdf' | 'eps';
  quality: 'web' | 'print' | 'vector';
  includeBackground: boolean;
  viewBox?: { x: number; y: number; width: number; height: number };
}

export interface SVGOptimizationResult {
  originalSize: number;
  optimizedSize: number;
  compressionRatio: number;
  optimizations: string[];
}

export class VectorGraphicsEngine {
  private canvas: fabric.Canvas;
  private printifySpecs: { width: number; height: number; dpi: number };

  constructor(canvas: fabric.Canvas) {
    this.canvas = canvas;
    this.printifySpecs = { width: 3951, height: 4477, dpi: 300 };
  }

  /**
   * Import SVG content and add to canvas
   */
  async importSVG(
    svgContent: string | File, 
    options: Partial<VectorImportOptions> = {}
  ): Promise<fabric.Group> {
    const defaultOptions: VectorImportOptions = {
      preserveAspectRatio: true,
      maxWidth: 400,
      maxHeight: 400,
      optimizeForPrint: true,
      simplifyPaths: false,
      ...options
    };

    try {
      let svgString: string;
      
      if (svgContent instanceof File) {
        svgString = await this.readFileAsText(svgContent);
      } else {
        svgString = svgContent;
      }

      // Optimize SVG for our use case
      if (defaultOptions.optimizeForPrint) {
        svgString = this.optimizeSVGForPrint(svgString);
      }

      if (defaultOptions.simplifyPaths) {
        svgString = this.simplifyPaths(svgString);
      }

      return new Promise((resolve, reject) => {
        fabric.loadSVGFromString(svgString, (objects, options) => {
          try {
            const group = new fabric.Group(objects, {
              ...options,
              selectable: true,
              moveCursor: 'move',
              hoverCursor: 'move'
            });

            // Scale to fit constraints while preserving aspect ratio
            if (defaultOptions.preserveAspectRatio && defaultOptions.maxWidth && defaultOptions.maxHeight) {
              this.scaleToFit(group, defaultOptions.maxWidth, defaultOptions.maxHeight);
            }

            // Add vector metadata for print optimization
            group.set('vectorMetadata', {
              isVector: true,
              originalSVG: svgString,
              printOptimized: defaultOptions.optimizeForPrint,
              importDate: new Date().toISOString()
            });

            this.canvas.add(group);
            this.canvas.renderAll();
            
            resolve(group);
          } catch (error) {
            reject(new Error(`Failed to create SVG group: ${error.message}`));
          }
        });
      });
    } catch (error) {
      throw new Error(`SVG import failed: ${error.message}`);
    }
  }

  /**
   * Export canvas or selection as SVG
   */
  exportSVG(options: Partial<VectorExportOptions> = {}): string {
    const defaultOptions: VectorExportOptions = {
      format: 'svg',
      quality: 'print',
      includeBackground: true,
      ...options
    };

    const activeObject = this.canvas.getActiveObject();
    let exportTarget = activeObject || this.canvas;

    // Configure export settings based on quality
    const exportOptions = this.getExportOptions(defaultOptions.quality);

    if (activeObject) {
      // Export selected object(s)
      return this.exportObjectAsSVG(activeObject, exportOptions);
    } else {
      // Export entire canvas
      return this.exportCanvasAsSVG(exportOptions, defaultOptions.includeBackground);
    }
  }

  /**
   * Create vector shape tools
   */
  createVectorShape(type: 'rectangle' | 'circle' | 'triangle' | 'polygon', options: any = {}): fabric.Object {
    const defaultStyles = {
      fill: 'transparent',
      stroke: '#333333',
      strokeWidth: 2,
      selectable: true,
      ...options
    };

    let shape: fabric.Object;

    switch (type) {
      case 'rectangle':
        shape = new fabric.Rect({
          width: 100,
          height: 100,
          ...defaultStyles
        });
        break;
      
      case 'circle':
        shape = new fabric.Circle({
          radius: 50,
          ...defaultStyles
        });
        break;
      
      case 'triangle':
        shape = new fabric.Triangle({
          width: 100,
          height: 100,
          ...defaultStyles
        });
        break;
      
      case 'polygon':
        const points = options.points || [
          { x: 50, y: 0 },
          { x: 100, y: 38 },
          { x: 82, y: 100 },
          { x: 18, y: 100 },
          { x: 0, y: 38 }
        ];
        shape = new fabric.Polygon(points, defaultStyles);
        break;
      
      default:
        throw new Error(`Unsupported shape type: ${type}`);
    }

    // Add vector metadata
    shape.set('vectorMetadata', {
      isVector: true,
      shapeType: type,
      createdDate: new Date().toISOString(),
      printOptimized: true
    });

    // Position at canvas center
    shape.set({
      left: (this.canvas.width || 400) / 2,
      top: (this.canvas.height || 500) / 2,
      originX: 'center',
      originY: 'center'
    });

    this.canvas.add(shape);
    this.canvas.setActiveObject(shape);
    this.canvas.renderAll();

    return shape;
  }

  /**
   * Create bezier path tool
   */
  createBezierPath(points: Array<{ x: number; y: number; cp1x?: number; cp1y?: number; cp2x?: number; cp2y?: number }>): fabric.Path {
    let pathString = `M ${points[0].x} ${points[0].y}`;

    for (let i = 1; i < points.length; i++) {
      const point = points[i];
      const prevPoint = points[i - 1];

      if (point.cp1x !== undefined && point.cp1y !== undefined && point.cp2x !== undefined && point.cp2y !== undefined) {
        // Cubic bezier curve
        pathString += ` C ${point.cp1x} ${point.cp1y}, ${point.cp2x} ${point.cp2y}, ${point.x} ${point.y}`;
      } else {
        // Simple line
        pathString += ` L ${point.x} ${point.y}`;
      }
    }

    const path = new fabric.Path(pathString, {
      fill: 'transparent',
      stroke: '#333333',
      strokeWidth: 2,
      selectable: true
    });

    // Add vector metadata
    path.set('vectorMetadata', {
      isVector: true,
      pathType: 'bezier',
      originalPath: pathString,
      createdDate: new Date().toISOString(),
      printOptimized: true
    });

    this.canvas.add(path);
    this.canvas.setActiveObject(path);
    this.canvas.renderAll();

    return path;
  }

  /**
   * Optimize vector graphics for print quality
   */
  optimizeForPrint(object: fabric.Object): fabric.Object {
    if (!object) return object;

    const metadata = object.get('vectorMetadata');
    if (!metadata?.isVector) return object;

    // Ensure stroke width is appropriate for print DPI
    const currentStroke = object.get('strokeWidth') || 1;
    const printOptimizedStroke = Math.max(currentStroke, this.printifySpecs.dpi / 300);
    
    object.set('strokeWidth', printOptimizedStroke);

    // Ensure colors are print-friendly (CMYK compatible)
    const fill = object.get('fill');
    const stroke = object.get('stroke');

    if (fill && typeof fill === 'string') {
      object.set('fill', this.convertToPrintFriendlyColor(fill));
    }

    if (stroke && typeof stroke === 'string') {
      object.set('stroke', this.convertToPrintFriendlyColor(stroke));
    }

    // Update metadata
    object.set('vectorMetadata', {
      ...metadata,
      printOptimized: true,
      optimizedDate: new Date().toISOString()
    });

    return object;
  }

  /**
   * Get vector objects info for analysis
   */
  getVectorInfo(): Array<{ object: fabric.Object; metadata: any; printReady: boolean }> {
    return this.canvas.getObjects()
      .filter(obj => obj.get('vectorMetadata')?.isVector)
      .map(obj => {
        const metadata = obj.get('vectorMetadata');
        return {
          object: obj,
          metadata,
          printReady: this.isVectorPrintReady(obj)
        };
      });
  }

  // Private helper methods
  private async readFileAsText(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  private optimizeSVGForPrint(svgString: string): string {
    // Remove unnecessary attributes that don't affect print quality
    let optimized = svgString
      .replace(/data-\w+="[^"]*"/g, '') // Remove data attributes
      .replace(/class="[^"]*"/g, '') // Remove class attributes
      .replace(/id="[^"]*"/g, '') // Remove id attributes unless referenced
      .replace(/<!--[\s\S]*?-->/g, '') // Remove comments
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();

    // Ensure proper viewBox for scaling
    if (!optimized.includes('viewBox=')) {
      const widthMatch = optimized.match(/width="([^"]+)"/);
      const heightMatch = optimized.match(/height="([^"]+)"/);
      
      if (widthMatch && heightMatch) {
        const width = parseFloat(widthMatch[1]);
        const height = parseFloat(heightMatch[1]);
        optimized = optimized.replace('<svg', `<svg viewBox="0 0 ${width} ${height}"`);
      }
    }

    return optimized;
  }

  private simplifyPaths(svgString: string): string {
    // Basic path simplification - remove redundant points
    return svgString.replace(/d="([^"]+)"/g, (match, pathData) => {
      // Simplify path by removing very close consecutive points
      const simplified = pathData.replace(/([ML])\s*(\d+\.?\d*)\s*(\d+\.?\d*)\s*[L]\s*(\d+\.?\d*)\s*(\d+\.?\d*)/g, 
        (match, command, x1, y1, x2, y2) => {
          const dx = parseFloat(x2) - parseFloat(x1);
          const dy = parseFloat(y2) - parseFloat(y1);
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          // If points are very close, remove the second one
          return distance < 1 ? `${command} ${x1} ${y1}` : match;
        });
      
      return `d="${simplified}"`;
    });
  }

  private scaleToFit(object: fabric.Object, maxWidth: number, maxHeight: number): void {
    const bounds = object.getBoundingRect();
    const scaleX = maxWidth / bounds.width;
    const scaleY = maxHeight / bounds.height;
    const scale = Math.min(scaleX, scaleY);

    if (scale < 1) {
      object.scale(scale);
    }
  }

  private getExportOptions(quality: 'web' | 'print' | 'vector') {
    switch (quality) {
      case 'print':
        return {
          format: 'svg',
          multiplier: this.printifySpecs.dpi / 96, // Convert from screen DPI to print DPI
          quality: 1.0
        };
      case 'vector':
        return {
          format: 'svg',
          multiplier: 1,
          quality: 1.0
        };
      case 'web':
      default:
        return {
          format: 'svg',
          multiplier: 1,
          quality: 0.8
        };
    }
  }

  private exportObjectAsSVG(object: fabric.Object, options: any): string {
    const group = object.type === 'group' ? object : new fabric.Group([object]);
    return group.toSVG(options);
  }

  private exportCanvasAsSVG(options: any, includeBackground: boolean): string {
    return this.canvas.toSVG({
      ...options,
      suppressPreamble: false,
      viewBox: {
        x: 0,
        y: 0,
        width: this.canvas.width || 400,
        height: this.canvas.height || 500
      }
    });
  }

  private convertToPrintFriendlyColor(color: string): string {
    // Convert colors to print-friendly alternatives
    // This is a simplified version - in practice, you'd want proper CMYK conversion
    const printFriendlyMap: { [key: string]: string } = {
      '#ff0000': '#dc143c', // Pure red to crimson
      '#00ff00': '#228b22', // Pure green to forest green
      '#0000ff': '#4169e1', // Pure blue to royal blue
      '#ffff00': '#ffd700', // Pure yellow to gold
      '#ff00ff': '#ba55d3', // Pure magenta to medium orchid
      '#00ffff': '#20b2aa'  // Pure cyan to light sea green
    };

    return printFriendlyMap[color.toLowerCase()] || color;
  }

  private isVectorPrintReady(object: fabric.Object): boolean {
    const metadata = object.get('vectorMetadata');
    if (!metadata?.isVector) return false;

    const strokeWidth = object.get('strokeWidth') || 0;
    const minStrokeForPrint = this.printifySpecs.dpi / 300;

    return strokeWidth >= minStrokeForPrint && metadata.printOptimized;
  }
}
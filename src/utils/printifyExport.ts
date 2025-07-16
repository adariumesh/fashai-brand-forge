import { logger } from '@/utils/logger';
/**
 * Printify Export Specifications and Validation
 * 
 * This module ensures all exported designs meet Printify's requirements
 * for high-quality printing and order processing.
 */

export interface PrintifyExportSpec {
  width: number;
  height: number;
  dpi: number;
  format: 'png' | 'jpg';
  maxFileSizeMB: number;
  quality: number;
}

// Official Printify requirements for high-quality printing
export const PRINTIFY_SPECS: Record<string, PrintifyExportSpec> = {
  'tshirt-front': {
    width: 3951,  // Official Printify requirement
    height: 4477, // Official Printify requirement
    dpi: 300,
    format: 'png',
    maxFileSizeMB: 50,
    quality: 1.0
  },
  'tshirt-back': {
    width: 3951,
    height: 4477,
    dpi: 300,
    format: 'png',
    maxFileSizeMB: 50,
    quality: 1.0
  },
  'sleeve': {
    width: 1968,  // Sleeve dimensions from Printify docs
    height: 2362,
    dpi: 300,
    format: 'png',
    maxFileSizeMB: 50,
    quality: 1.0
  }
};

export interface ExportValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  fileSize: number;
  dimensions: { width: number; height: number };
}

export class PrintifyExportValidator {
  
  /**
   * Validates a canvas export against Printify specifications
   */
  static validateExport(
    canvas: HTMLCanvasElement, 
    placementType: keyof typeof PRINTIFY_SPECS = 'tshirt-front'
  ): ExportValidationResult {
    const spec = PRINTIFY_SPECS[placementType];
    const errors: string[] = [];
    const warnings: string[] = [];
    
    // Check dimensions
    if (canvas.width < spec.width || canvas.height < spec.height) {
      errors.push(`Resolution too low: ${canvas.width}x${canvas.height}. Required: ${spec.width}x${spec.height}`);
    }
    
    // Check aspect ratio (allow 5% tolerance)
    const expectedRatio = spec.width / spec.height;
    const actualRatio = canvas.width / canvas.height;
    const ratioTolerance = 0.05;
    
    if (Math.abs(expectedRatio - actualRatio) > ratioTolerance) {
      warnings.push(`Aspect ratio mismatch. Expected: ${expectedRatio.toFixed(2)}, Got: ${actualRatio.toFixed(2)}`);
    }
    
    // Estimate file size (rough calculation)
    const estimatedFileSize = (canvas.width * canvas.height * 4) / (1024 * 1024); // RGBA bytes to MB
    
    if (estimatedFileSize > spec.maxFileSizeMB) {
      errors.push(`File size too large: ~${estimatedFileSize.toFixed(1)}MB. Max: ${spec.maxFileSizeMB}MB`);
    }
    
    // DPI warning (can't be validated directly from canvas)
    if (canvas.width < spec.width) {
      warnings.push(`DPI may be below ${spec.dpi}. Ensure source images are high resolution.`);
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      fileSize: estimatedFileSize,
      dimensions: { width: canvas.width, height: canvas.height }
    };
  }
  
  /**
   * Calculates the required scale to meet Printify specifications
   */
  static calculateRequiredScale(
    currentWidth: number, 
    currentHeight: number, 
    placementType: keyof typeof PRINTIFY_SPECS = 'tshirt-front'
  ): number {
    const spec = PRINTIFY_SPECS[placementType];
    const scaleX = spec.width / currentWidth;
    const scaleY = spec.height / currentHeight;
    
    // Use the larger scale to ensure minimum requirements are met
    return Math.max(scaleX, scaleY);
  }
  
  /**
   * Exports canvas at Printify-compliant resolution
   */
  static exportAtPrintifyResolution(
    fabricCanvas: fabric.Canvas, // fabric.Canvas type
    placementType: keyof typeof PRINTIFY_SPECS = 'tshirt-front'
  ): { dataURL: string; validation: ExportValidationResult } {
    const spec = PRINTIFY_SPECS[placementType];
    
    // Calculate required scale
    const currentWidth = fabricCanvas.width || 400;
    const currentHeight = fabricCanvas.height || 500;
    const requiredScale = this.calculateRequiredScale(currentWidth, currentHeight, placementType);
    
    logger.info(`🎯 Exporting for Printify:`, {
      placementType,
      currentSize: `${currentWidth}x${currentHeight}`,
      targetSize: `${spec.width}x${spec.height}`,
      scale: requiredScale.toFixed(2)
    });
    
    // Export at required resolution
    const exportCanvas = fabricCanvas.toCanvasElement(requiredScale);
    
    // Validate the export
    const validation = this.validateExport(exportCanvas, placementType);
    
    // Generate data URL with appropriate quality
    const dataURL = exportCanvas.toDataURL(
      spec.format === 'png' ? 'image/png' : 'image/jpeg',
      spec.quality
    );
    
    if (validation.warnings.length > 0) {
      console.warn('⚠️ Export warnings:', validation.warnings);
    }
    
    if (!validation.isValid) {
      console.error('❌ Export validation failed:', validation.errors);
    } else {
      logger.info('✅ Export validated successfully:', {
        size: `${validation.dimensions.width}x${validation.dimensions.height}`,
        fileSize: `${validation.fileSize.toFixed(1)}MB`
      });
    }
    
    return { dataURL, validation };
  }
}

/**
 * Print area mappings for different placements
 * These coordinates are based on Printify's template specifications
 */
export const PRINTIFY_PRINT_AREAS = {
  'tshirt-front': {
    x: 1180,      // pixels from left edge
    y: 1438,      // pixels from top edge
    width: 2591,  // print area width
    height: 3201  // print area height
  },
  'tshirt-back': {
    x: 1180,
    y: 1033,
    width: 2591,
    height: 3643
  },
  'sleeve': {
    x: 295,
    y: 472,
    width: 1378,
    height: 1417
  }
} as const;

/**
 * Helper to get print area coordinates for a specific placement
 */
export function getPrintifyPrintArea(placementType: keyof typeof PRINTIFY_PRINT_AREAS) {
  return PRINTIFY_PRINT_AREAS[placementType];
}

/**
 * Validates if a design fits within the print area
 */
export function validatePrintAreaFit(
  designWidth: number,
  designHeight: number,
  placementType: keyof typeof PRINTIFY_PRINT_AREAS
): { fits: boolean; message: string } {
  const printArea = getPrintifyPrintArea(placementType);
  
  const fitsWidth = designWidth <= printArea.width;
  const fitsHeight = designHeight <= printArea.height;
  
  if (fitsWidth && fitsHeight) {
    return { fits: true, message: 'Design fits within print area' };
  }
  
  const issues = [];
  if (!fitsWidth) issues.push(`width ${designWidth}px > ${printArea.width}px`);
  if (!fitsHeight) issues.push(`height ${designHeight}px > ${printArea.height}px`);
  
  return { 
    fits: false, 
    message: `Design exceeds print area: ${issues.join(', ')}` 
  };
}
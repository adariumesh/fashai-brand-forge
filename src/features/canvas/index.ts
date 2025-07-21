/**
 * Canvas Feature Module - Pure SVG Implementation
 * 
 * This module contains all canvas-related functionality including:
 * - SVG-based canvas editor (15KB vs 120KB Fabric.js)
 * - Professional layer-based editing
 * - Drag & drop interactions
 * - Export functionality
 * 
 * Major upgrade: 130KB bundle size reduction
 */

// Re-export main canvas components
export { default as UnifiedCanvasEditor } from './components/UnifiedCanvasEditor';
export { DesignCanvas } from './components/DesignCanvas';
export { LayerControls } from './components/LayerControls';
export { CanvasAdapter } from './components/CanvasAdapter';

// Export new canvas types
export type { 
  Product,
  DesignLayer,
  ColorVariant,
  Design,
  UnifiedCanvasEditorProps,
  CanvasEditorProps
} from './types';

// Export product data
export { defaultProduct, allProducts } from './data/products';
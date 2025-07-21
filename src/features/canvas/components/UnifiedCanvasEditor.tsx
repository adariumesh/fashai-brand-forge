// New Canvas Implementation - Pure SVG, No Fabric.js
import React from 'react';
import { CanvasAdapter } from './CanvasAdapter';
import { UnifiedCanvasEditorProps } from '../types';

/**
 * Unified Canvas Editor - Professional SVG-based canvas implementation
 * 
 * Features:
 * - Layer-based editing (text, images)
 * - Professional drag & drop interface
 * - Zoom controls and product variants
 * - Print area guidelines
 * - SVG-to-image export
 * - 130KB smaller than Fabric.js version
 * 
 * Integration:
 * - Maintains same props interface as legacy canvas
 * - Seamless drop-in replacement
 * - Compatible with existing Design → Canvas Editor flow
 */
export const UnifiedCanvasEditor: React.FC<UnifiedCanvasEditorProps> = (props) => {
  return <CanvasAdapter {...props} />;
};

export default UnifiedCanvasEditor;
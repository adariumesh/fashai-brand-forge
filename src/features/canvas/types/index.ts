// New Canvas Types - Pure SVG Implementation (No Fabric.js)
export interface Product {
  id: string;
  name: string;
  brand: string;
  model: string;
  basePrice: number;
  printCost: number;
  stockCount: number;
  colors: ColorVariant[];
  availableSides: ('front' | 'back')[];
  defaultZoomLevel: number;
  printArea: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  image: string;
  displayType: 'svg' | 'image';
  svgPathD?: string;
  svgNeckEllipse?: {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
  };
  canvasScale: number;
  canvasOffsetX: number;
  canvasOffsetY: number;
}

export interface ColorVariant {
  id: string;
  name: string;
  hex: string;
  available: boolean;
}

export interface DesignLayer {
  id: string;
  type: 'text' | 'image';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  visible: boolean;
  zIndex: number;
  // Text-specific properties
  text?: string;
  fontSize?: number;
  fontColor?: string;
  fontFamily?: string;
  // Image-specific properties
  imageUrl?: string;
}

export interface Design {
  id: string;
  productId: string;
  side: 'front' | 'back';
  layers: DesignLayer[];
  selectedColor: string;
}

// Legacy interface for backward compatibility
export interface UnifiedCanvasEditorProps {
  initialDesignUrl?: string;
  onDesignChange?: (designData: string) => void;
  onExport?: (exportUrl: string) => void;
  designId?: string;
  productId?: string;
  user?: import('@supabase/supabase-js').User | null;
}

// Backward compatibility aliases
export type CanvasEditorProps = UnifiedCanvasEditorProps;
// Apparel-Specific Canvas Templates
// Optimized templates for different clothing categories with proper print areas

import React from 'react';
import { CANVAS_TEMPLATES } from '@/config/curatedCatalog';

export interface ApparelTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  printAreas: PrintAreaTemplate[];
  mockupImage?: string;
  designGuidelines: DesignGuidelines;
}

export interface PrintAreaTemplate {
  id: string;
  name: string;
  position: 'front' | 'back' | 'sleeve_left' | 'sleeve_right' | 'pocket' | 'full';
  coordinates: {
    x: number;     // Center X (0-1 scale)
    y: number;     // Center Y (0-1 scale)  
    width: number; // Width in pixels at 300 DPI
    height: number;// Height in pixels at 300 DPI
  };
  safeZone: {
    margin: number; // Safe margin in pixels
  };
  recommended: boolean; // Is this the primary print area?
}

export interface DesignGuidelines {
  optimalSize: { width: number; height: number };
  minSize: { width: number; height: number };
  maxSize: { width: number; height: number };
  dpi: number;
  colorProfile: string;
  designTips: string[];
}

// Men's T-Shirt Template
export const MENS_TSHIRT_TEMPLATE: ApparelTemplate = {
  id: 'mens-tshirt-standard',
  name: "Men's T-Shirt",
  category: 'mens-tshirts',
  description: 'Standard fit men\'s t-shirt with front and back print areas',
  printAreas: [
    {
      id: 'front-center',
      name: 'Front Center',
      position: 'front',
      coordinates: {
        x: 0.5,      // Center horizontally
        y: 0.35,     // Slightly above center (chest area)
        width: 280,  // ~9.3 inches at 300 DPI
        height: 320  // ~10.7 inches at 300 DPI
      },
      safeZone: { margin: 20 },
      recommended: true
    },
    {
      id: 'back-center',
      name: 'Back Center',
      position: 'back',
      coordinates: {
        x: 0.5,
        y: 0.4,      // Slightly lower than front
        width: 280,
        height: 360  // Can be taller on back
      },
      safeZone: { margin: 20 },
      recommended: false
    }
  ],
  designGuidelines: {
    optimalSize: { width: 280, height: 320 },
    minSize: { width: 150, height: 150 },
    maxSize: { width: 320, height: 400 },
    dpi: 300,
    colorProfile: 'CMYK',
    designTips: [
      'Keep main design elements in the upper chest area',
      'Text should be at least 8pt for readability',
      'Consider shirt color when choosing design colors',
      'Leave breathing room around design edges'
    ]
  }
};

// Women's T-Shirt Template
export const WOMENS_TSHIRT_TEMPLATE: ApparelTemplate = {
  id: 'womens-tshirt-fitted',
  name: "Women's T-Shirt",
  category: 'womens-tshirts',
  description: 'Fitted women\'s t-shirt with adjusted print areas',
  printAreas: [
    {
      id: 'front-center',
      name: 'Front Center',
      position: 'front',
      coordinates: {
        x: 0.5,
        y: 0.38,     // Slightly higher for fitted cut
        width: 260,  // Slightly narrower for fitted style
        height: 300
      },
      safeZone: { margin: 18 },
      recommended: true
    },
    {
      id: 'back-center', 
      name: 'Back Center',
      position: 'back',
      coordinates: {
        x: 0.5,
        y: 0.4,
        width: 260,
        height: 340
      },
      safeZone: { margin: 18 },
      recommended: false
    }
  ],
  designGuidelines: {
    optimalSize: { width: 260, height: 300 },
    minSize: { width: 140, height: 140 },
    maxSize: { width: 300, height: 380 },
    dpi: 300,
    colorProfile: 'CMYK',
    designTips: [
      'Consider fitted silhouette in design placement',
      'Avoid designs that stretch across curves',
      'Smaller, centered designs often work best',
      'Test design on different shirt colors'
    ]
  }
};

// Men's Hoodie Template
export const MENS_HOODIE_TEMPLATE: ApparelTemplate = {
  id: 'mens-hoodie-standard',
  name: "Men's Hoodie",
  category: 'mens-hoodies',
  description: 'Standard men\'s hoodie with multiple print areas',
  printAreas: [
    {
      id: 'front-center',
      name: 'Front Center',
      position: 'front',
      coordinates: {
        x: 0.5,
        y: 0.45,     // Lower due to hood/pocket
        width: 300,  // Larger print area
        height: 350
      },
      safeZone: { margin: 25 },
      recommended: true
    },
    {
      id: 'back-center',
      name: 'Back Center', 
      position: 'back',
      coordinates: {
        x: 0.5,
        y: 0.4,
        width: 320,
        height: 400  // Large back print area
      },
      safeZone: { margin: 25 },
      recommended: false
    },
    {
      id: 'sleeve-left',
      name: 'Left Sleeve',
      position: 'sleeve_left',
      coordinates: {
        x: 0.3,
        y: 0.3,
        width: 80,   // Small sleeve print
        height: 120
      },
      safeZone: { margin: 10 },
      recommended: false
    }
  ],
  designGuidelines: {
    optimalSize: { width: 300, height: 350 },
    minSize: { width: 180, height: 180 },
    maxSize: { width: 400, height: 450 },
    dpi: 300,
    colorProfile: 'CMYK',
    designTips: [
      'Account for kangaroo pocket placement',
      'Avoid designs that conflict with hood seams',
      'Consider hoodie string placement',
      'Test design scale on oversized fits'
    ]
  }
};

// Phone Case Template
export const PHONE_CASE_TEMPLATE: ApparelTemplate = {
  id: 'phone-case-standard',
  name: 'Phone Case',
  category: 'phone-cases',
  description: 'Standard phone case with full coverage print area',
  printAreas: [
    {
      id: 'back-full',
      name: 'Full Coverage',
      position: 'full',
      coordinates: {
        x: 0.5,
        y: 0.5,
        width: 180,  // Standard phone width
        height: 320  // Standard phone height
      },
      safeZone: { margin: 15 }, // Account for camera cutouts
      recommended: true
    }
  ],
  designGuidelines: {
    optimalSize: { width: 180, height: 320 },
    minSize: { width: 160, height: 280 },
    maxSize: { width: 200, height: 360 },
    dpi: 300,
    colorProfile: 'RGB',
    designTips: [
      'Keep important elements away from camera cutouts',
      'Design for edge-to-edge coverage',
      'Consider phone model variations',
      'Use high contrast for text readability'
    ]
  }
};

// Tank Top Template
export const TANK_TOP_TEMPLATE: ApparelTemplate = {
  id: 'tank-top-standard',
  name: 'Tank Top',
  category: 'tanks',
  description: 'Tank top with adjusted print area for sleeveless design',
  printAreas: [
    {
      id: 'front-center',
      name: 'Front Center',
      position: 'front',
      coordinates: {
        x: 0.5,
        y: 0.4,
        width: 240,  // Narrower due to armholes
        height: 280
      },
      safeZone: { margin: 20 },
      recommended: true
    },
    {
      id: 'back-center',
      name: 'Back Center',
      position: 'back',
      coordinates: {
        x: 0.5,
        y: 0.42,
        width: 240,
        height: 320
      },
      safeZone: { margin: 20 },
      recommended: false
    }
  ],
  designGuidelines: {
    optimalSize: { width: 240, height: 280 },
    minSize: { width: 140, height: 140 },
    maxSize: { width: 280, height: 340 },
    dpi: 300,
    colorProfile: 'CMYK',
    designTips: [
      'Account for large armholes',
      'Keep design centered and compact',
      'Consider fabric stretch on fitted tanks',
      'Avoid designs near neckline seams'
    ]
  }
};

// Socks Template
export const SOCKS_TEMPLATE: ApparelTemplate = {
  id: 'socks-standard',
  name: 'Socks',
  category: 'socks',
  description: 'Custom socks with cuff and ankle print areas',
  printAreas: [
    {
      id: 'cuff-area',
      name: 'Cuff Area',
      position: 'front',
      coordinates: {
        x: 0.5,
        y: 0.2,      // Upper cuff area
        width: 120,
        height: 60
      },
      safeZone: { margin: 8 },
      recommended: true
    },
    {
      id: 'ankle-area',
      name: 'Ankle Area',
      position: 'front',
      coordinates: {
        x: 0.5,
        y: 0.6,      // Ankle/foot area
        width: 100,
        height: 80
      },
      safeZone: { margin: 8 },
      recommended: false
    }
  ],
  designGuidelines: {
    optimalSize: { width: 120, height: 60 },
    minSize: { width: 80, height: 40 },
    maxSize: { width: 150, height: 100 },
    dpi: 300,
    colorProfile: 'CMYK',
    designTips: [
      'Keep designs simple and bold',
      'Consider sock stretching when worn',
      'Use high contrast colors',
      'Text should be large and readable'
    ]
  }
};

// Template Registry
export const APPAREL_TEMPLATES: Record<string, ApparelTemplate> = {
  'mens-tshirts': MENS_TSHIRT_TEMPLATE,
  'womens-tshirts': WOMENS_TSHIRT_TEMPLATE,
  'mens-hoodies': MENS_HOODIE_TEMPLATE,
  'womens-hoodies': { ...MENS_HOODIE_TEMPLATE, id: 'womens-hoodie-standard', name: "Women's Hoodie" },
  'phone-cases': PHONE_CASE_TEMPLATE,
  'tanks': TANK_TOP_TEMPLATE,
  'socks': SOCKS_TEMPLATE
};

// Helper function to get template by category
export const getTemplateByCategory = (category: string): ApparelTemplate | null => {
  // Normalize category to match template keys
  const normalizedCategory = category.toLowerCase().replace(/['\s]/g, '-');
  
  // Try exact match first
  if (APPAREL_TEMPLATES[normalizedCategory]) {
    return APPAREL_TEMPLATES[normalizedCategory];
  }
  
  // Try partial matches
  for (const [key, template] of Object.entries(APPAREL_TEMPLATES)) {
    if (category.toLowerCase().includes(key.split('-')[1]) || 
        key.includes(category.toLowerCase().replace(/['\s]/g, ''))) {
      return template;
    }
  }
  
  // Default to men's t-shirt template
  return MENS_TSHIRT_TEMPLATE;
};

// Helper function to get print area by position
export const getPrintAreaByPosition = (template: ApparelTemplate, position: string): PrintAreaTemplate | null => {
  return template.printAreas.find(area => area.position === position) || null;
};

// Helper function to convert template coordinates to canvas pixels
export const templateToCanvasCoordinates = (
  templateCoords: { x: number; y: number; width: number; height: number },
  canvasSize: { width: number; height: number }
) => {
  return {
    x: templateCoords.x * canvasSize.width - (templateCoords.width / 2),
    y: templateCoords.y * canvasSize.height - (templateCoords.height / 2),
    width: templateCoords.width,
    height: templateCoords.height
  };
};

export default {
  APPAREL_TEMPLATES,
  getTemplateByCategory,
  getPrintAreaByPosition,
  templateToCanvasCoordinates
};
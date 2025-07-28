// Product Template Loader - Dynamically loads SVG templates by product category
import React, { useState, useEffect, useCallback } from 'react';

export interface ProductTemplate {
  id: string;
  category: string;
  name: string;
  svgPath: string;
  surfaces: string[];
  aspectRatio: number;
  defaultDimensions: {
    width: number;
    height: number;
  };
}

export interface TemplateLoadResult {
  template: ProductTemplate | null;
  svgContent: string | null;
  loading: boolean;
  error: string | null;
}

// Template Registry - Maps product categories to template configurations
const TEMPLATE_REGISTRY: Record<string, ProductTemplate> = {
  'generic': {
    id: 'generic',
    category: 'generic',
    name: 'Generic Product',
    svgPath: '/templates/generic.svg',
    surfaces: ['front'],
    aspectRatio: 1.0,
    defaultDimensions: { width: 300, height: 300 }
  },
  'tshirts': {
    id: 'tshirt',
    category: 'tshirts',
    name: 'T-Shirt',
    svgPath: '/templates/tshirt.svg',
    surfaces: ['front', 'back'],
    aspectRatio: 0.75,
    defaultDimensions: { width: 300, height: 400 }
  },
  'mugs': {
    id: 'mug',
    category: 'mugs',
    name: 'Mug',
    svgPath: '/templates/mug.svg',
    surfaces: ['wrap'],
    aspectRatio: 1.2,
    defaultDimensions: { width: 360, height: 300 }
  },
  'phone-cases': {
    id: 'phone',
    category: 'phone-cases',
    name: 'Phone Case',
    svgPath: '/templates/phone.svg',
    surfaces: ['back'],
    aspectRatio: 0.5,
    defaultDimensions: { width: 200, height: 400 }
  },
  'bags': {
    id: 'bag',
    category: 'bags',
    name: 'Bag',
    svgPath: '/templates/bag.svg',
    surfaces: ['front', 'back'],
    aspectRatio: 1.0,
    defaultDimensions: { width: 300, height: 300 }
  },
  'hoodies': {
    id: 'hoodie',
    category: 'hoodies',
    name: 'Hoodie',
    svgPath: '/templates/hoodie.svg',
    surfaces: ['front', 'back'],
    aspectRatio: 0.8,
    defaultDimensions: { width: 320, height: 400 }
  },
  'posters': {
    id: 'poster',
    category: 'posters',
    name: 'Poster',
    svgPath: '/templates/poster.svg',
    surfaces: ['front'],
    aspectRatio: 0.7,
    defaultDimensions: { width: 280, height: 400 }
  }
};

// Smart category mapping from product data
export const categorizeProductForTemplate = (product: any): string => {
  if (!product) return 'generic';
  
  const title = (product.title || '').toLowerCase();
  const category = (product.category || '').toLowerCase();
  const tags = (product.tags || []).join(' ').toLowerCase();
  const searchText = `${title} ${category} ${tags}`;

  // T-Shirts and apparel
  if (searchText.includes('shirt') || searchText.includes('tee') || 
      searchText.includes('tank') || category.includes('shirt')) {
    return 'tshirts';
  }
  
  // Hoodies and sweatshirts
  if (searchText.includes('hoodie') || searchText.includes('sweatshirt') || 
      searchText.includes('pullover') || searchText.includes('zip')) {
    return 'hoodies';
  }
  
  // Mugs and drinkware
  if (searchText.includes('mug') || searchText.includes('cup') || 
      searchText.includes('tumbler') || category.includes('mug')) {
    return 'mugs';
  }
  
  // Phone cases
  if (searchText.includes('phone') || searchText.includes('case') || 
      searchText.includes('cover') || category.includes('phone')) {
    return 'phone-cases';
  }
  
  // Bags and accessories
  if (searchText.includes('bag') || searchText.includes('pouch') || 
      searchText.includes('tote') || searchText.includes('backpack')) {
    return 'bags';
  }
  
  // Posters and prints
  if (searchText.includes('poster') || searchText.includes('print') || 
      searchText.includes('canvas') || searchText.includes('wall')) {
    return 'posters';
  }
  
  return 'generic';
};

// Hook for loading product templates
export const useProductTemplate = (product: any): TemplateLoadResult => {
  const [templateResult, setTemplateResult] = useState<TemplateLoadResult>({
    template: null,
    svgContent: null,
    loading: false,
    error: null
  });

  const loadTemplate = useCallback(async (templateCategory: string) => {
    setTemplateResult(prev => ({ ...prev, loading: true, error: null }));

    try {
      const template = TEMPLATE_REGISTRY[templateCategory] || TEMPLATE_REGISTRY.generic;
      
      // Load SVG content
      const response = await fetch(template.svgPath);
      if (!response.ok) {
        // Fallback to generic template if specific template fails
        if (templateCategory !== 'generic') {
          console.warn(`Template ${templateCategory} not found, falling back to generic`);
          const genericTemplate = TEMPLATE_REGISTRY.generic;
          const genericResponse = await fetch(genericTemplate.svgPath);
          if (genericResponse.ok) {
            const svgContent = await genericResponse.text();
            setTemplateResult({
              template: genericTemplate,
              svgContent,
              loading: false,
              error: null
            });
            return;
          }
        }
        throw new Error(`Failed to load template: ${response.statusText}`);
      }

      const svgContent = await response.text();
      
      setTemplateResult({
        template,
        svgContent,
        loading: false,
        error: null
      });

    } catch (error) {
      console.error('Template loading error:', error);
      setTemplateResult({
        template: null,
        svgContent: null,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to load template'
      });
    }
  }, []);

  useEffect(() => {
    if (product) {
      const category = categorizeProductForTemplate(product);
      loadTemplate(category);
    } else {
      setTemplateResult({
        template: null,
        svgContent: null,
        loading: false,
        error: null
      });
    }
  }, [product, loadTemplate]);

  return templateResult;
};

// Template Preview Component
interface TemplatePreviewProps {
  template: ProductTemplate;
  svgContent: string;
  width?: number;
  height?: number;
  className?: string;
}

export const TemplatePreview: React.FC<TemplatePreviewProps> = ({ 
  template, 
  svgContent, 
  width, 
  height, 
  className = "" 
}) => {
  const displayWidth = width || template.defaultDimensions.width;
  const displayHeight = height || template.defaultDimensions.height;

  return (
    <div 
      className={`template-preview ${className}`}
      style={{ width: displayWidth, height: displayHeight }}
    >
      <div
        dangerouslySetInnerHTML={{ __html: svgContent }}
        style={{ 
          width: '100%', 
          height: '100%',
          opacity: 0.3,
          pointerEvents: 'none'
        }}
      />
    </div>
  );
};

// Template Info Component
interface TemplateInfoProps {
  template: ProductTemplate;
  className?: string;
}

export const TemplateInfo: React.FC<TemplateInfoProps> = ({ template, className = "" }) => {
  return (
    <div className={`template-info ${className}`}>
      <h4 className="font-medium text-sm">{template.name}</h4>
      <div className="text-xs text-gray-600 space-y-1">
        <div>Category: {template.category}</div>
        <div>Surfaces: {template.surfaces.join(', ')}</div>
        <div>Aspect Ratio: {template.aspectRatio}</div>
        <div>
          Default Size: {template.defaultDimensions.width}×{template.defaultDimensions.height}
        </div>
      </div>
    </div>
  );
};

// Utility functions for template management
export const TemplateUtils = {
  // Get all available templates
  getAllTemplates: (): ProductTemplate[] => {
    return Object.values(TEMPLATE_REGISTRY);
  },

  // Get template by category
  getTemplateByCategory: (category: string): ProductTemplate | null => {
    return TEMPLATE_REGISTRY[category] || null;
  },

  // Check if template exists for category
  hasTemplate: (category: string): boolean => {
    return category in TEMPLATE_REGISTRY;
  },

  // Get template categories
  getCategories: (): string[] => {
    return Object.keys(TEMPLATE_REGISTRY);
  },

  // Get surface types for a category
  getSurfacesForCategory: (category: string): string[] => {
    const template = TEMPLATE_REGISTRY[category];
    return template ? template.surfaces : ['front'];
  },

  // Calculate optimal dimensions for a template
  getOptimalDimensions: (template: ProductTemplate, containerWidth: number, containerHeight: number) => {
    const { aspectRatio, defaultDimensions } = template;
    
    // Calculate dimensions that fit within container while maintaining aspect ratio
    const targetWidth = Math.min(containerWidth, defaultDimensions.width);
    const targetHeight = targetWidth / aspectRatio;
    
    if (targetHeight > containerHeight) {
      const adjustedHeight = containerHeight;
      const adjustedWidth = adjustedHeight * aspectRatio;
      return { width: adjustedWidth, height: adjustedHeight };
    }
    
    return { width: targetWidth, height: targetHeight };
  }
};

export default useProductTemplate;
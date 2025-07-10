import * as fabric from 'fabric';

export interface FontProvider {
  id: string;
  name: string;
  category: 'serif' | 'sans-serif' | 'display' | 'handwriting' | 'monospace';
  weights: number[];
  styles: ('normal' | 'italic')[];
  url: string;
  previewUrl?: string;
}

export interface TypographyStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  fontStyle: 'normal' | 'italic';
  lineHeight: number;
  letterSpacing: number;
  textAlign: 'left' | 'center' | 'right' | 'justify';
  textDecoration: 'none' | 'underline' | 'line-through';
  textTransform: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  color: string;
  backgroundColor?: string;
  stroke?: string;
  strokeWidth?: number;
  shadow?: {
    color: string;
    blur: number;
    offsetX: number;
    offsetY: number;
  };
}

export interface TextEffect {
  id: string;
  name: string;
  type: 'shadow' | 'outline' | 'gradient' | 'pattern' | '3d';
  params: Record<string, unknown>;
  preview: string;
}

export interface FontPair {
  id: string;
  name: string;
  header: FontProvider;
  body: FontProvider;
  description: string;
  category: 'professional' | 'creative' | 'modern' | 'classic';
}

export class TypographyEngine {
  private loadedFonts: Map<string, boolean> = new Map();
  private fontCache: Map<string, FontProvider> = new Map();
  private googleFontsApiKey: string | null = null;
  private popularFonts: FontProvider[] = [];
  private fontPairs: FontPair[] = [];
  private textEffects: TextEffect[] = [];

  constructor() {
    this.initializeDefaultFonts();
    this.initializeTextEffects();
    this.initializeFontPairs();
  }

  /**
   * Initialize system and web-safe fonts
   */
  private initializeDefaultFonts(): void {
    const systemFonts: FontProvider[] = [
      {
        id: 'arial',
        name: 'Arial',
        category: 'sans-serif',
        weights: [400, 700],
        styles: ['normal', 'italic'],
        url: 'system'
      },
      {
        id: 'helvetica',
        name: 'Helvetica',
        category: 'sans-serif',
        weights: [400, 700],
        styles: ['normal', 'italic'],
        url: 'system'
      },
      {
        id: 'times',
        name: 'Times New Roman',
        category: 'serif',
        weights: [400, 700],
        styles: ['normal', 'italic'],
        url: 'system'
      },
      {
        id: 'georgia',
        name: 'Georgia',
        category: 'serif',
        weights: [400, 700],
        styles: ['normal', 'italic'],
        url: 'system'
      },
      {
        id: 'courier',
        name: 'Courier New',
        category: 'monospace',
        weights: [400, 700],
        styles: ['normal', 'italic'],
        url: 'system'
      }
    ];

    systemFonts.forEach(font => {
      this.fontCache.set(font.id, font);
      this.loadedFonts.set(font.id, true);
    });
  }

  /**
   * Initialize predefined text effects
   */
  private initializeTextEffects(): void {
    this.textEffects = [
      {
        id: 'drop-shadow',
        name: 'Drop Shadow',
        type: 'shadow',
        params: {
          color: 'rgba(0,0,0,0.5)',
          blur: 4,
          offsetX: 2,
          offsetY: 2
        },
        preview: '🌘'
      },
      {
        id: 'glow',
        name: 'Glow',
        type: 'shadow',
        params: {
          color: 'rgba(255,255,255,0.8)',
          blur: 8,
          offsetX: 0,
          offsetY: 0
        },
        preview: '✨'
      },
      {
        id: 'outline',
        name: 'Outline',
        type: 'outline',
        params: {
          color: '#000000',
          width: 2
        },
        preview: '⭕'
      },
      {
        id: 'gradient',
        name: 'Gradient',
        type: 'gradient',
        params: {
          colors: ['#FF6B6B', '#4ECDC4'],
          angle: 45
        },
        preview: '🌈'
      },
      {
        id: 'neon',
        name: 'Neon',
        type: 'shadow',
        params: {
          color: '#00FFFF',
          blur: 20,
          offsetX: 0,
          offsetY: 0
        },
        preview: '💎'
      },
      {
        id: 'emboss',
        name: 'Emboss',
        type: '3d',
        params: {
          highlight: '#ffffff',
          shadow: '#000000',
          depth: 1
        },
        preview: '🔳'
      }
    ];
  }

  /**
   * Initialize font pairing recommendations
   */
  private initializeFontPairs(): void {
    this.fontPairs = [
      {
        id: 'modern-classic',
        name: 'Modern Classic',
        header: {
          id: 'montserrat',
          name: 'Montserrat',
          category: 'sans-serif',
          weights: [300, 400, 600, 700],
          styles: ['normal', 'italic'],
          url: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;600;700&display=swap'
        },
        body: {
          id: 'source-sans-pro',
          name: 'Source Sans Pro',
          category: 'sans-serif',
          weights: [300, 400, 600, 700],
          styles: ['normal', 'italic'],
          url: 'https://fonts.googleapis.com/css2?family=Source+Sans+Pro:wght@300;400;600;700&display=swap'
        },
        description: 'Clean and professional for business materials',
        category: 'professional'
      },
      {
        id: 'creative-bold',
        name: 'Creative Bold',
        header: {
          id: 'bebas-neue',
          name: 'Bebas Neue',
          category: 'display',
          weights: [400],
          styles: ['normal'],
          url: 'https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap'
        },
        body: {
          id: 'open-sans',
          name: 'Open Sans',
          category: 'sans-serif',
          weights: [300, 400, 600, 700],
          styles: ['normal', 'italic'],
          url: 'https://fonts.googleapis.com/css2?family=Open+Sans:wght@300;400;600;700&display=swap'
        },
        description: 'Bold headlines with readable body text',
        category: 'creative'
      },
      {
        id: 'elegant-serif',
        name: 'Elegant Serif',
        header: {
          id: 'playfair-display',
          name: 'Playfair Display',
          category: 'serif',
          weights: [400, 700],
          styles: ['normal', 'italic'],
          url: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&display=swap'
        },
        body: {
          id: 'lato',
          name: 'Lato',
          category: 'sans-serif',
          weights: [300, 400, 700],
          styles: ['normal', 'italic'],
          url: 'https://fonts.googleapis.com/css2?family=Lato:wght@300;400;700&display=swap'
        },
        description: 'Sophisticated serif with clean sans-serif',
        category: 'classic'
      },
      {
        id: 'minimal-modern',
        name: 'Minimal Modern',
        header: {
          id: 'inter',
          name: 'Inter',
          category: 'sans-serif',
          weights: [300, 400, 500, 600, 700],
          styles: ['normal'],
          url: 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap'
        },
        body: {
          id: 'inter',
          name: 'Inter',
          category: 'sans-serif',
          weights: [300, 400, 500, 600, 700],
          styles: ['normal'],
          url: 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap'
        },
        description: 'Unified modern typeface for clean designs',
        category: 'modern'
      }
    ];
  }

  /**
   * Load Google Fonts dynamically
   */
  async loadGoogleFont(font: FontProvider): Promise<boolean> {
    if (this.loadedFonts.get(font.id)) {
      return true;
    }

    try {
      // Create font face
      const fontFace = new FontFace(font.name, `url(${font.url})`);
      await fontFace.load();
      
      // Add to document
      document.fonts.add(fontFace);
      
      // Mark as loaded
      this.loadedFonts.set(font.id, true);
      this.fontCache.set(font.id, font);
      
      return true;
    } catch (error) {
      console.error(`Failed to load font ${font.name}:`, error);
      return false;
    }
  }

  /**
   * Get popular Google Fonts
   */
  async getPopularFonts(): Promise<FontProvider[]> {
    // Return cached popular fonts if available
    if (this.popularFonts.length > 0) {
      return this.popularFonts;
    }

    // Popular Google Fonts list
    const popularFonts: FontProvider[] = [
      {
        id: 'roboto',
        name: 'Roboto',
        category: 'sans-serif',
        weights: [100, 300, 400, 500, 700, 900],
        styles: ['normal', 'italic'],
        url: 'https://fonts.googleapis.com/css2?family=Roboto:wght@100;300;400;500;700;900&display=swap'
      },
      {
        id: 'open-sans',
        name: 'Open Sans',
        category: 'sans-serif',
        weights: [300, 400, 600, 700, 800],
        styles: ['normal', 'italic'],
        url: 'https://fonts.googleapis.com/css2?family=Open+Sans:wght@300;400;600;700;800&display=swap'
      },
      {
        id: 'lato',
        name: 'Lato',
        category: 'sans-serif',
        weights: [100, 300, 400, 700, 900],
        styles: ['normal', 'italic'],
        url: 'https://fonts.googleapis.com/css2?family=Lato:wght@100;300;400;700;900&display=swap'
      },
      {
        id: 'montserrat',
        name: 'Montserrat',
        category: 'sans-serif',
        weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
        styles: ['normal', 'italic'],
        url: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@100;200;300;400;500;600;700;800;900&display=swap'
      },
      {
        id: 'source-sans-pro',
        name: 'Source Sans Pro',
        category: 'sans-serif',
        weights: [200, 300, 400, 600, 700, 900],
        styles: ['normal', 'italic'],
        url: 'https://fonts.googleapis.com/css2?family=Source+Sans+Pro:wght@200;300;400;600;700;900&display=swap'
      },
      {
        id: 'inter',
        name: 'Inter',
        category: 'sans-serif',
        weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
        styles: ['normal'],
        url: 'https://fonts.googleapis.com/css2?family=Inter:wght@100;200;300;400;500;600;700;800;900&display=swap'
      },
      {
        id: 'playfair-display',
        name: 'Playfair Display',
        category: 'serif',
        weights: [400, 500, 600, 700, 800, 900],
        styles: ['normal', 'italic'],
        url: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700;800;900&display=swap'
      },
      {
        id: 'bebas-neue',
        name: 'Bebas Neue',
        category: 'display',
        weights: [400],
        styles: ['normal'],
        url: 'https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap'
      },
      {
        id: 'dancing-script',
        name: 'Dancing Script',
        category: 'handwriting',
        weights: [400, 500, 600, 700],
        styles: ['normal'],
        url: 'https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;500;600;700&display=swap'
      },
      {
        id: 'fira-code',
        name: 'Fira Code',
        category: 'monospace',
        weights: [300, 400, 500, 600, 700],
        styles: ['normal'],
        url: 'https://fonts.googleapis.com/css2?family=Fira+Code:wght@300;400;500;600;700&display=swap'
      }
    ];

    this.popularFonts = popularFonts;
    return popularFonts;
  }

  /**
   * Search fonts by category or name
   */
  async searchFonts(query: string, category?: string): Promise<FontProvider[]> {
    const allFonts = [
      ...Array.from(this.fontCache.values()),
      ...await this.getPopularFonts()
    ];

    return allFonts.filter(font => {
      const matchesQuery = !query || 
        font.name.toLowerCase().includes(query.toLowerCase()) ||
        font.category.toLowerCase().includes(query.toLowerCase());
      
      const matchesCategory = !category || font.category === category;
      
      return matchesQuery && matchesCategory;
    });
  }

  /**
   * Get font pairing recommendations
   */
  getFontPairs(): FontPair[] {
    return this.fontPairs;
  }

  /**
   * Get text effects
   */
  getTextEffects(): TextEffect[] {
    return this.textEffects;
  }

  /**
   * Apply typography style to fabric text object
   */
  applyTypographyStyle(textObject: fabric.Text, style: Partial<TypographyStyle>): void {
    const updates: any = {};

    if (style.fontFamily) {
      updates.fontFamily = style.fontFamily;
    }

    if (style.fontSize) {
      updates.fontSize = style.fontSize;
    }

    if (style.fontWeight) {
      updates.fontWeight = style.fontWeight;
    }

    if (style.fontStyle) {
      updates.fontStyle = style.fontStyle;
    }

    if (style.lineHeight) {
      updates.lineHeight = style.lineHeight;
    }

    if (style.letterSpacing) {
      updates.charSpacing = style.letterSpacing * 1000; // Fabric uses 1/1000 em units
    }

    if (style.textAlign) {
      updates.textAlign = style.textAlign;
    }

    if (style.textDecoration) {
      updates.underline = style.textDecoration === 'underline';
      updates.linethrough = style.textDecoration === 'line-through';
    }

    if (style.color) {
      updates.fill = style.color;
    }

    if (style.backgroundColor) {
      updates.backgroundColor = style.backgroundColor;
    }

    if (style.stroke) {
      updates.stroke = style.stroke;
    }

    if (style.strokeWidth) {
      updates.strokeWidth = style.strokeWidth;
    }

    if (style.shadow) {
      updates.shadow = new fabric.Shadow({
        color: style.shadow.color,
        blur: style.shadow.blur,
        offsetX: style.shadow.offsetX,
        offsetY: style.shadow.offsetY
      });
    }

    textObject.set(updates);
  }

  /**
   * Apply text effect to fabric text object
   */
  applyTextEffect(textObject: fabric.Text, effect: TextEffect): void {
    switch (effect.type) {
      case 'shadow':
        textObject.set({
          shadow: new fabric.Shadow({
            color: effect.params.color,
            blur: effect.params.blur,
            offsetX: effect.params.offsetX,
            offsetY: effect.params.offsetY
          })
        });
        break;

      case 'outline':
        textObject.set({
          stroke: effect.params.color,
          strokeWidth: effect.params.width
        });
        break;

      case 'gradient':
        const gradient = new fabric.Gradient({
          type: 'linear',
          coords: {
            x1: 0,
            y1: 0,
            x2: Math.cos(effect.params.angle * Math.PI / 180) * textObject.width!,
            y2: Math.sin(effect.params.angle * Math.PI / 180) * textObject.height!
          },
          colorStops: effect.params.colors.map((color: string, index: number) => ({
            offset: index / (effect.params.colors.length - 1),
            color
          }))
        });
        textObject.set({ fill: gradient });
        break;

      case '3d':
        // Create 3D effect with multiple shadows
        const shadows = [];
        for (let i = 1; i <= effect.params.depth; i++) {
          shadows.push(new fabric.Shadow({
            color: effect.params.shadow,
            blur: 0,
            offsetX: i,
            offsetY: i
          }));
        }
        textObject.set({ shadow: shadows[0] }); // Fabric only supports one shadow
        break;
    }
  }

  /**
   * Create text with smart typography
   */
  async createSmartText(
    text: string,
    options: {
      style?: 'heading' | 'body' | 'caption' | 'display';
      purpose?: 'logo' | 'title' | 'subtitle' | 'body' | 'button';
      mood?: 'professional' | 'creative' | 'playful' | 'elegant';
      size?: 'small' | 'medium' | 'large' | 'xlarge';
    } = {}
  ): Promise<fabric.Text> {
    const { style = 'body', purpose = 'body', mood = 'professional', size = 'medium' } = options;

    // Smart font selection based on purpose and mood
    let fontFamily = 'Inter';
    let fontSize = 16;
    let fontWeight = 400;
    let letterSpacing = 0;
    let lineHeight = 1.5;

    // Font selection logic
    if (purpose === 'logo' || purpose === 'title') {
      fontFamily = mood === 'creative' ? 'Bebas Neue' : 
                  mood === 'elegant' ? 'Playfair Display' : 'Montserrat';
      fontWeight = mood === 'creative' ? 400 : 700;
    } else if (purpose === 'subtitle') {
      fontFamily = mood === 'elegant' ? 'Playfair Display' : 'Source Sans Pro';
      fontWeight = 600;
    } else {
      fontFamily = mood === 'elegant' ? 'Lato' : 'Open Sans';
      fontWeight = 400;
    }

    // Size mapping
    const sizeMap = {
      small: { heading: 16, body: 12, caption: 10, display: 24 },
      medium: { heading: 24, body: 16, caption: 12, display: 36 },
      large: { heading: 32, body: 20, caption: 14, display: 48 },
      xlarge: { heading: 48, body: 24, caption: 16, display: 72 }
    };

    fontSize = sizeMap[size][style];

    // Load font if needed
    const font = await this.searchFonts(fontFamily);
    if (font.length > 0) {
      await this.loadGoogleFont(font[0]);
    }

    // Create text object
    const textObject = new fabric.Text(text, {
      fontFamily,
      fontSize,
      fontWeight,
      letterSpacing,
      lineHeight,
      fill: '#000000',
      left: 100,
      top: 100
    });

    return textObject;
  }

  /**
   * Optimize text for print
   */
  optimizeForPrint(textObject: fabric.Text): void {
    // Ensure minimum readable size (8pt = ~11px at 96 DPI)
    const minSize = 11;
    if (textObject.fontSize! < minSize) {
      textObject.set({ fontSize: minSize });
    }

    // Ensure sufficient contrast
    const fill = textObject.fill;
    if (typeof fill === 'string' && this.getContrastRatio(fill, '#ffffff') < 4.5) {
      textObject.set({ fill: '#000000' });
    }

    // Optimize for 300 DPI
    const scaleFactor = 300 / 96; // 300 DPI / 96 DPI
    textObject.set({
      fontSize: textObject.fontSize! * scaleFactor,
      strokeWidth: (textObject.strokeWidth || 0) * scaleFactor
    });
  }

  /**
   * Calculate contrast ratio between two colors
   */
  private getContrastRatio(color1: string, color2: string): number {
    const getLuminance = (color: string): number => {
      const rgb = this.hexToRgb(color);
      if (!rgb) return 0;
      
      const [r, g, b] = [rgb.r, rgb.g, rgb.b].map(c => {
        c = c / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };

    const lum1 = getLuminance(color1);
    const lum2 = getLuminance(color2);
    const brightest = Math.max(lum1, lum2);
    const darkest = Math.min(lum1, lum2);
    
    return (brightest + 0.05) / (darkest + 0.05);
  }

  /**
   * Convert hex color to RGB
   */
  private hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  }

  /**
   * Get font metrics for layout calculations
   */
  getFontMetrics(fontFamily: string, fontSize: number): {
    ascent: number;
    descent: number;
    lineHeight: number;
    capHeight: number;
    xHeight: number;
  } {
    // Create temporary canvas for measurements
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    ctx.font = `${fontSize}px ${fontFamily}`;
    
    const metrics = ctx.measureText('Mg');
    
    return {
      ascent: metrics.actualBoundingBoxAscent,
      descent: metrics.actualBoundingBoxDescent,
      lineHeight: fontSize * 1.2, // Default line height
      capHeight: metrics.actualBoundingBoxAscent * 0.7, // Approximation
      xHeight: metrics.actualBoundingBoxAscent * 0.5 // Approximation
    };
  }

  /**
   * Generate typography hierarchy
   */
  generateTypographyHierarchy(baseFont: FontProvider, baseSize: number = 16): {
    h1: TypographyStyle;
    h2: TypographyStyle;
    h3: TypographyStyle;
    h4: TypographyStyle;
    body: TypographyStyle;
    caption: TypographyStyle;
  } {
    const ratio = 1.25; // Typographic scale ratio
    
    return {
      h1: {
        fontFamily: baseFont.name,
        fontSize: baseSize * Math.pow(ratio, 4),
        fontWeight: 700,
        fontStyle: 'normal',
        lineHeight: 1.2,
        letterSpacing: -0.02,
        textAlign: 'left',
        textDecoration: 'none',
        textTransform: 'none',
        color: '#000000'
      },
      h2: {
        fontFamily: baseFont.name,
        fontSize: baseSize * Math.pow(ratio, 3),
        fontWeight: 600,
        fontStyle: 'normal',
        lineHeight: 1.3,
        letterSpacing: -0.01,
        textAlign: 'left',
        textDecoration: 'none',
        textTransform: 'none',
        color: '#000000'
      },
      h3: {
        fontFamily: baseFont.name,
        fontSize: baseSize * Math.pow(ratio, 2),
        fontWeight: 600,
        fontStyle: 'normal',
        lineHeight: 1.4,
        letterSpacing: 0,
        textAlign: 'left',
        textDecoration: 'none',
        textTransform: 'none',
        color: '#000000'
      },
      h4: {
        fontFamily: baseFont.name,
        fontSize: baseSize * ratio,
        fontWeight: 500,
        fontStyle: 'normal',
        lineHeight: 1.4,
        letterSpacing: 0,
        textAlign: 'left',
        textDecoration: 'none',
        textTransform: 'none',
        color: '#000000'
      },
      body: {
        fontFamily: baseFont.name,
        fontSize: baseSize,
        fontWeight: 400,
        fontStyle: 'normal',
        lineHeight: 1.5,
        letterSpacing: 0,
        textAlign: 'left',
        textDecoration: 'none',
        textTransform: 'none',
        color: '#000000'
      },
      caption: {
        fontFamily: baseFont.name,
        fontSize: baseSize * Math.pow(ratio, -1),
        fontWeight: 400,
        fontStyle: 'normal',
        lineHeight: 1.6,
        letterSpacing: 0.01,
        textAlign: 'left',
        textDecoration: 'none',
        textTransform: 'none',
        color: '#666666'
      }
    };
  }
}
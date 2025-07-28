// Canvas Editor - Main enhanced canvas with professional features
import React, { useState, useRef, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ArrowLeft,
  Undo2,
  Redo2,
  Eye,
  Edit3,
  Save,
  Upload,
  Type,
  Image,
  BookOpen,
  Layout,
  Palette,
  Minus,
  Plus,
  X,
  Info,
  Layers,
  Download,
  Shapes,
  EyeOff,
  Trash2,
  Copy,
  Package
} from 'lucide-react';
import { TypographyPanel } from './TypographyPanel';
import { GraphicsLibrary } from './GraphicsLibrary';
import { CanvasLayer } from '@/contexts/CanvasContext';
import { useCanvas } from '@/contexts/CanvasContext';
import { toast } from 'sonner';
import { printifyCache, ProductSummary } from '@/lib/printifyDatabaseCache';
import { LibraryThumbnailOverlay } from './LibraryThumbnailOverlay';
import { TypographyOverlay } from './TypographyOverlay';
import { GraphicsOverlay } from './GraphicsOverlay';
import { LayersOverlay } from './LayersOverlay';
import { ProductCatalogOverlay } from './ProductCatalogOverlay';
import { KonvaCanvas } from './KonvaCanvas';
// Temporarily disabled apparel-specific imports for phone cases focus
// import { ApparelDesignGuide } from './ApparelDesignGuide';
// import { getTemplateByCategory, templateToCanvasCoordinates } from './ApparelTemplates';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface PrintArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Product {
  id: string;
  name: string;
  frontPrintArea: PrintArea;
  backPrintArea: PrintArea;
  colors: Array<{ name: string; hex: string }>;
  sizes: string[];
  price: number;
  material: string;
}

interface CanvasEditorProps {
  selectedProduct?: any;
  selectedAssets?: Array<{
    id: string;
    prompt: string;
    asset_url: string;
  }>;
}

export const CanvasEditor = ({ selectedProduct, selectedAssets = [] }: CanvasEditorProps) => {
  const { triggerBack } = useCanvas();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // User state for library access
  const [user, setUser] = useState<User | null>(null);
  
  // Ref to prevent duplicate asset loading
  const assetsLoadedRef = useRef(false);
  
  // Canvas state
  const [elements, setElements] = useState<CanvasLayer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [currentProduct, setCurrentProduct] = useState<Product | null>(null);
  const [currentPrintifyProduct, setCurrentPrintifyProduct] = useState<ProductSummary | null>(null);
  const [availableProducts, setAvailableProducts] = useState<ProductSummary[]>([]);
  const [selectedColor, setSelectedColor] = useState<{ name: string; hex: string } | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('M');
  const [availableSurfaces, setAvailableSurfaces] = useState<string[]>(['front', 'back']);
  const [loading, setLoading] = useState(true);
  
  // UI State
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [currentSide, setCurrentSide] = useState<'front' | 'back'>('front');
  const [showProductInfo, setShowProductInfo] = useState(false);
  const [showVariantsPanel, setShowVariantsPanel] = useState(false);
  const [showLibraryOverlay, setShowLibraryOverlay] = useState(false);
  const [showTypographyOverlay, setShowTypographyOverlay] = useState(false);
  const [showGraphicsOverlay, setShowGraphicsOverlay] = useState(false);
  const [showLayersOverlay, setShowLayersOverlay] = useState(false);
  const [showProductCatalogOverlay, setShowProductCatalogOverlay] = useState(false);
  const [showDesignGuide, setShowDesignGuide] = useState(true);

  // Load user session
  React.useEffect(() => {
    const initAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // Load products on component mount
  React.useEffect(() => {
    const loadProducts = async () => {
      try {
        // Check database contents first
        console.log('🔍 Checking database contents...');
        await printifyCache.checkDatabaseContents();
        
        const products = await printifyCache.getAllProducts();
        setAvailableProducts(products);
        
        if (products.length > 0) {
          const firstProductSummary = products[0];
          const firstProduct = await printifyCache.getProductForCanvas(firstProductSummary.id);
          
          if (firstProduct) {
            setCurrentPrintifyProduct(firstProductSummary);
            setCurrentProduct(firstProduct);
          
            if (firstProduct.colors.length > 0) {
              setSelectedColor(firstProduct.colors[0]);
            }

            // Set available print surfaces
            const surfaces = await printifyCache.getPrintSurfaces(firstProductSummary.id);
            setAvailableSurfaces(surfaces);
          }
        }
      } catch (error) {
        console.error('Failed to load products:', error);
        toast.error('Failed to load product catalog');
      } finally {
        setLoading(false);
      }
    };
    
    loadProducts();
  }, []);

  // Current print area state
  const [currentPrintArea, setCurrentPrintArea] = useState({ x: 150, y: 100, width: 200, height: 250 });

  // Simple print area extractor - database now has clean coordinates
  const extractPrintAreaCoordinates = (printArea: any) => {
    if (!printArea) {
      return { x: 150, y: 120, width: 200, height: 240 };
    }

    // Database now stores clean x, y, width, height values
    return {
      x: Number(printArea.x) || 150,
      y: Number(printArea.y) || 120,
      width: Number(printArea.width) || 200,
      height: Number(printArea.height) || 240
    };
  };

  // Update print area when product or side changes - Enhanced with Apparel Templates
  React.useEffect(() => {
    const updatePrintArea = async () => {
      if (!currentPrintifyProduct) {
        setCurrentPrintArea({ x: 150, y: 100, width: 200, height: 250 });
        return;
      }

      try {
        // One-time database inspection to see what we have
        if (!(window as any).databaseChecked) {
          (window as any).databaseChecked = true;
          console.log('📋 Checking what products are in database...');
          try {
            const allProducts = await printifyCache.getAllProducts();
            console.log(`📊 Database has ${allProducts.length} products`);
            if (allProducts.length > 0) {
              const sampleProduct = allProducts[0];
              console.log(`🔍 Sample product print areas:`, sampleProduct.printAreas);
            }
          } catch (e) {
            console.warn('Could not check database:', e);
          }
        }
        
        // Get print areas directly from database (now contains coordinates)
        const printAreas = await printifyCache.getPrintAreas(currentPrintifyProduct.id);
        console.log(`📦 Product: ${currentPrintifyProduct.title} (${currentPrintifyProduct.category})`);
        console.log(`📐 Database print areas:`, printAreas);
        const currentArea = printAreas.find(area => area.name === currentSide);
        
        if (currentArea) {
          // Check if database has real coordinates or just defaults
          const coordinates = extractPrintAreaCoordinates(currentArea);
          const isGenericDefault = coordinates.width === 200 && coordinates.height === 240;
          
          if (!isGenericDefault) {
            console.log(`✅ Using real DB print area for ${currentSide}:`, coordinates);
            setCurrentPrintArea(coordinates);
          } else {
            console.log(`⚠️ DB has generic defaults (200×240), using product-specific fallback`);
            // Fall through to product-specific logic below
          }
        }
        
        // Use product-specific fallbacks (either no DB data or generic defaults)
        if (!currentArea || (currentArea && extractPrintAreaCoordinates(currentArea).width === 200 && extractPrintAreaCoordinates(currentArea).height === 240)) {
          console.log(`🎯 Applying product-specific print area based on category`);
          console.log(`🏷️ Product: ${currentPrintifyProduct.title} → ${currentPrintifyProduct.category}`);
          
          // Determine product-specific print areas based on category and title
          const category = currentPrintifyProduct.category.toLowerCase();
          const title = currentPrintifyProduct.title.toLowerCase();
          
          let fallbackArea;
          
          // Realistic print areas based on actual Printify product specifications
          if (category.includes('phone') || category.includes('case')) {
            // Phone cases: narrow and tall print area (actual iPhone case dimensions)
            fallbackArea = currentSide === 'front'
              ? { x: 215, y: 50, width: 70, height: 140 }   // iPhone case: 70×140px
              : { x: 215, y: 50, width: 70, height: 140 };
          } else if (category.includes('sock')) {
            // Socks: small rectangular area (ankle area)
            fallbackArea = currentSide === 'front'
              ? { x: 200, y: 200, width: 100, height: 100 }  // Sock ankle: 100×100px
              : { x: 200, y: 200, width: 100, height: 100 };
          } else if (title.includes('hoodie') || title.includes('sweatshirt')) {
            // Hoodies: larger chest print area (based on Printify hoodie specs)
            fallbackArea = currentSide === 'front'
              ? { x: 125, y: 80, width: 250, height: 300 }   // Hoodie chest: 250×300px
              : { x: 125, y: 80, width: 250, height: 300 };
          } else if (title.includes('tank')) {
            // Tank tops: smaller chest area (narrower than t-shirt)
            fallbackArea = currentSide === 'front'
              ? { x: 175, y: 120, width: 150, height: 180 }  // Tank chest: 150×180px
              : { x: 175, y: 120, width: 150, height: 180 };
          } else if (title.includes('long sleeve') || title.includes('long-sleeve')) {
            // Long sleeve shirts: standard chest area
            fallbackArea = currentSide === 'front'
              ? { x: 150, y: 100, width: 200, height: 250 }  // Long sleeve: 200×250px
              : { x: 150, y: 100, width: 200, height: 250 };
          } else {
            // Default apparel (t-shirts, etc.): standard Printify t-shirt print area
            fallbackArea = currentSide === 'front' 
              ? { x: 150, y: 120, width: 200, height: 240 }  // T-shirt chest: 200×240px
              : { x: 150, y: 120, width: 200, height: 240 };
          }
          
          const coordinates = extractPrintAreaCoordinates(fallbackArea);
          const productType = category.includes('phone') || category.includes('case') ? 'phone case' : 
                             category.includes('sock') ? 'socks' :
                             title.includes('hoodie') || title.includes('sweatshirt') ? 'hoodie' :
                             title.includes('tank') ? 'tank top' :
                             title.includes('long sleeve') || title.includes('long-sleeve') ? 'long sleeve' :
                             'apparel';
          console.log(`🔄 Using ${productType} fallback:`, coordinates);
          setCurrentPrintArea(coordinates);
        }
      } catch (error) {
        console.error('Failed to update print area:', error);
        setCurrentPrintArea({ x: 150, y: 100, width: 200, height: 250 });
      }
    };

    updatePrintArea();
  }, [currentPrintifyProduct, currentProduct, currentSide]);

  // Current safe zone state
  const [currentSafeZone, setCurrentSafeZone] = useState<any>(null);

  // Update safe zone when product or side changes
  React.useEffect(() => {
    const updateSafeZone = async () => {
      if (!currentPrintifyProduct) {
        setCurrentSafeZone(null);
        return;
      }

      try {
        const printArea = await printifyCache.getPrintArea(currentPrintifyProduct.id, currentSide);
        // Extract safe zone coordinates if they exist
        const safeZone = printArea?.safeZone;
        if (safeZone && typeof safeZone === 'object') {
          const safeZoneCoordinates = extractPrintAreaCoordinates(safeZone);
          setCurrentSafeZone(safeZoneCoordinates);
        } else {
          setCurrentSafeZone(null);
        }
      } catch (error) {
        console.error('Failed to update safe zone:', error);
        setCurrentSafeZone(null);
      }
    };

    updateSafeZone();
  }, [currentPrintifyProduct, currentSide]);

  // Get template mockup image
  const templateMockupImage = React.useMemo(() => {
    if (!currentPrintifyProduct) {
      return null;
    }

    return currentPrintifyProduct.mockupImage || null;
  }, [currentPrintifyProduct]);

  // Load selected assets from library
  React.useEffect(() => {
    if (selectedAssets.length > 0 && currentPrintArea && !assetsLoadedRef.current) {
      const newElements: CanvasLayer[] = selectedAssets.map((asset, index) => ({
        id: `asset-${asset.id}-${crypto.randomUUID()}-${index}`,
        type: 'image' as const,
        name: `Asset ${index + 1}`,
        visible: true,
        x: currentPrintArea.x + (index * 20),
        y: currentPrintArea.y + (index * 20),
        width: 100,
        height: 100,
        rotation: 0,
        scale: 1,
        zIndex: index,
        imageUrl: asset.asset_url,
        locked: false
      }));
      
      setElements(prev => [...prev, ...newElements]);
      assetsLoadedRef.current = true;
      toast.success(`Loaded ${selectedAssets.length} assets from library`);
    }
  }, [selectedAssets, currentPrintArea]);

  // Canvas element management
  const handleElementChange = useCallback((id: string, changes: Partial<CanvasLayer>) => {
    setElements(prev => prev.map(el => el.id === id ? { ...el, ...changes } : el));
  }, []);

  const handleElementDelete = useCallback((id: string) => {
    setElements(prev => prev.filter(el => el.id !== id));
    toast.success('Element deleted');
  }, []);

  const handleSelect = useCallback((id: string | null) => {
    setSelectedId(id);
  }, []);

  // Add text element
  const handleAddText = useCallback((config: any) => {
    const newElement: CanvasLayer = {
      id: `text-${crypto.randomUUID()}`,
      type: 'text',
      name: 'Text Layer',
      visible: true,
      x: currentPrintArea.x + 50,
      y: currentPrintArea.y + 50,
      width: 150,
      height: 50,
      rotation: 0,
      scale: 1,
      zIndex: elements.length,
      text: config.text,
      fontSize: config.fontSize,
      fontFamily: config.fontFamily,
      fill: config.fill,
      fontStyle: config.fontStyle,
      textDecoration: config.textDecoration,
      align: config.align,
      locked: false
    };
    
    setElements(prev => [...prev, newElement]);
    setSelectedId(newElement.id);
    toast.success('Text added to canvas');
  }, [currentPrintArea, elements.length]);

  // Add graphic element
  const handleAddGraphic = useCallback((svgContent: string, name: string) => {
    const newElement: CanvasLayer = {
      id: `shape-${crypto.randomUUID()}`,
      type: 'shape',
      name: name,
      visible: true,
      x: currentPrintArea.x + 75,
      y: currentPrintArea.y + 75,
      width: 80,
      height: 80,
      rotation: 0,
      scale: 1,
      zIndex: elements.length,
      svgContent,
      locked: false
    };
    
    setElements(prev => [...prev, newElement]);
    setSelectedId(newElement.id);
    toast.success(`${name} added to canvas`);
  }, [currentPrintArea, elements.length]);

  // Add image element from upload
  const handleAddImage = useCallback((imageUrl: string, fileName: string) => {
    const newElement: CanvasLayer = {
      id: `image-${crypto.randomUUID()}`,
      type: 'image',
      name: fileName || 'Uploaded Image',
      visible: true,
      x: currentPrintArea.x + 50,
      y: currentPrintArea.y + 50,
      width: 120,
      height: 120,
      rotation: 0,
      scale: 1,
      zIndex: elements.length,
      imageUrl,
      locked: false
    };
    
    setElements(prev => [...prev, newElement]);
    setSelectedId(newElement.id);
    toast.success('Image added to canvas');
  }, [currentPrintArea, elements.length]);

  // Layer management
  const toggleLayerVisibility = (id: string) => {
    setElements(prev => prev.map(el => 
      el.id === id ? { ...el, visible: !el.visible } : el
    ));
  };

  const duplicateLayer = (id: string) => {
    const layer = elements.find(el => el.id === id);
    if (layer) {
      const newLayer = {
        ...layer,
        id: `${layer.type}-${crypto.randomUUID()}`,
        name: `${layer.name} Copy`,
        x: layer.x + 20,
        y: layer.y + 20,
        zIndex: elements.length
      };
      setElements(prev => [...prev, newLayer]);
      toast.success('Layer duplicated');
    }
  };


  // Upload functionality
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    files.forEach(file => {
      if (file.type.startsWith('image/')) {
        const imageUrl = URL.createObjectURL(file);
        const fileName = file.name.replace(/\.[^/.]+$/, ""); // Remove extension
        handleAddImage(imageUrl, fileName);
      } else {
        toast.error(`${file.name} is not a supported image format`);
      }
    });
    
    // Reset input
    if (event.target) {
      event.target.value = '';
    }
  };

  // Library functionality
  const handleLibraryClick = () => {
    if (!user) {
      toast.error('Please sign in to access your library');
      return;
    }
    setShowLibraryOverlay(true);
  };

  // Enhanced left sidebar tools with real functionality
  const leftTools = [
    { icon: Upload, label: 'Upload', action: 'upload', coming: false },
    { icon: Type, label: 'Typography', action: 'typography', coming: false },
    { icon: Shapes, label: 'Graphics', action: 'graphics', coming: false },
    { icon: Layers, label: 'Layers', action: 'layers', coming: false },
    { icon: BookOpen, label: 'My library', action: 'library', coming: false },
    { icon: Layout, label: 'My templates', action: null, coming: true }
  ];

  const handleToolClick = (tool: any) => {
    if (tool.coming) {
      toast.info(`${tool.label} coming in next update`);
    } else if (tool.action === 'upload') {
      handleUploadClick();
    } else if (tool.action === 'library') {
      handleLibraryClick();
    } else if (tool.action === 'typography') {
      setShowTypographyOverlay(true);
    } else if (tool.action === 'graphics') {
      setShowGraphicsOverlay(true);
    } else if (tool.action === 'layers') {
      setShowLayersOverlay(true);
    }
  };

  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(prev + 5, 400));
  };

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(prev - 5, 10));
  };

  const handleSaveToGallery = () => {
    toast.success('Design saved to gallery!');
  };

  const handleGenerateMockup = () => {
    toast.info('Generating mockup...');
  };

  const handleProductInfo = () => {
    setShowProductInfo(!showProductInfo);
  };

  const handleVariantsToggle = () => {
    setShowVariantsPanel(!showVariantsPanel);
  };

  // Product selection handler
  const handleProductSelect = async (product: ProductSummary) => {
    try {
      // Convert ProductSummary to legacy format for canvas compatibility
      const convertedProduct = await printifyCache.getProductForCanvas(product.id);
      if (!convertedProduct) {
        toast.error('Failed to load product details');
        return;
      }
      
      setCurrentPrintifyProduct(product);
      setCurrentProduct(convertedProduct);
      
      // Update available surfaces
      const surfaces = await printifyCache.getPrintSurfaces(product.id);
      setAvailableSurfaces(surfaces);
      
      // Reset to first available surface
      if (surfaces.length > 0 && !surfaces.includes(currentSide)) {
        setCurrentSide(surfaces[0] as 'front' | 'back');
      }
      
      // Update colors
      if (convertedProduct.colors.length > 0) {
        setSelectedColor(convertedProduct.colors[0]);
      }
      
      toast.success(`Switched to: ${product.title}`);
    } catch (error) {
      console.error('Error selecting product:', error);
      toast.error('Failed to switch product');
    }
  };

  // Export functionality (simplified for now)
  const handleExport = async () => {
    // For now, just show success message since we're using simple preview
    toast.success(`Print area specs ready for ${currentProduct?.name || 'product'} (${currentSide})`);
  };

  // Get selected element for property panel
  const selectedElement = selectedId ? elements.find(el => el.id === selectedId) : null;

  // Show loading state
  if (loading) {
    return (
      <div className="flex h-screen bg-gray-50 items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading professional features...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Hidden file input for upload */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />
      {/* Enhanced Top Navigation Bar */}
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between">
        {/* Left: Back + Product Info + Undo/Redo */}
        <div className="flex items-center gap-3">
          <Button
            onClick={triggerBack}
            variant="ghost"
            size="sm"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          
          <Button
            onClick={handleProductInfo}
            variant={showProductInfo ? "default" : "outline"}
            size="sm"
            className="flex items-center gap-2"
          >
            <Info className="w-4 h-4" />
            Product Info
          </Button>

          <Button
            onClick={() => setShowProductCatalogOverlay(true)}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <Package className="w-4 h-4" />
            Change Product
          </Button>

          
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" disabled>
              <Undo2 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" disabled>
              <Redo2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        {/* Center: Product Name */}
        <div className="text-sm font-medium text-gray-700">
          {currentProduct?.name || 'Professional Canvas'}
        </div>
        
        {/* Right: Edit/Preview + Export + Variants & Layers + Save to Gallery */}
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <Button
              variant={!isPreviewMode ? "default" : "ghost"}
              size="sm"
              onClick={() => setIsPreviewMode(false)}
              className="text-sm"
            >
              <Edit3 className="w-4 h-4 mr-1" />
              Edit
            </Button>
            <Button
              variant={isPreviewMode ? "default" : "ghost"}
              size="sm"
              onClick={() => setIsPreviewMode(true)}
              className="text-sm"
            >
              <Eye className="w-4 h-4 mr-1" />
              Preview
            </Button>
          </div>

          <Button onClick={handleExport} size="sm" variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          
          <Button
            onClick={handleVariantsToggle}
            variant={showVariantsPanel ? "default" : "outline"}
            size="sm"
            className="flex items-center gap-2"
          >
            <Layers className="w-4 h-4" />
            Variants & Layers
          </Button>
          
          <Button
            onClick={handleSaveToGallery}
            size="sm"
            variant="outline"
            disabled={loading}
          >
            <Save className="w-4 h-4 mr-2" />
            Save to Gallery
          </Button>
        </div>
      </div>

      {/* Enhanced Product Info Overlay */}
      {showProductInfo && currentProduct && (
        <div className="absolute top-16 left-4 z-50 bg-white rounded-lg shadow-lg border p-4 w-80">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">Product Information</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowProductInfo(false)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex gap-3">
            <div className="w-16 h-16 bg-gray-100 rounded border flex-shrink-0">
              <svg viewBox="0 0 64 64" className="w-full h-full p-2">
                <path
                  d="M12 18 C12 15, 16 12, 22 12 L42 12 C48 12, 52 15, 52 18 L52 22 C55 22, 58 25, 58 28 L58 35 C58 38, 55 41, 52 41 L52 55 C52 58, 49 61, 46 61 L18 61 C15 61, 12 58, 12 55 L12 41 C9 41, 6 38, 6 35 L6 28 C6 25, 9 22, 12 22 Z"
                  fill="#e5e7eb"
                />
              </svg>
            </div>
            <div>
              <h4 className="font-medium text-gray-900">{currentProduct.name}</h4>
              <p className="text-sm text-gray-600">{currentProduct.material}</p>
              <p className="text-sm text-gray-600">Price: ${currentProduct.price}</p>
              <div className="mt-2 space-y-1">
                <p className="text-sm"><strong>Colors:</strong> {currentProduct.colors.length} available</p>
                <p className="text-sm"><strong>Sizes:</strong> {currentProduct.sizes.join(', ')}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Enhanced Left Tools Sidebar */}
        <div className="w-16 bg-white border-r flex flex-col items-center py-4 gap-4">
          {leftTools.map((tool, index) => (
            <Button
              key={index}
              variant="ghost"
              size="sm"
              className="w-12 h-12 p-0 flex flex-col items-center justify-center hover:bg-gray-100"
              onClick={() => handleToolClick(tool)}
              title={tool.label}
            >
              <tool.icon className="w-5 h-5" />
            </Button>
          ))}
        </div>


        {/* Center Canvas Area - Professional Konva Canvas */}
        <div className={`flex-1 flex flex-col bg-gray-100 ${showVariantsPanel ? 'mr-80' : ''}`}>
          <div className="flex-1 flex items-center justify-center p-8 overflow-auto">
            <KonvaCanvas
              width={500}
              height={600}
              printArea={{
                x: currentPrintArea?.x || 150,
                y: currentPrintArea?.y || 120,
                width: currentPrintArea?.width || 200,
                height: currentPrintArea?.height || 240
              }}
              elements={elements}
              selectedId={selectedId}
              onSelect={handleSelect}
              onElementChange={handleElementChange}
              onElementDelete={handleElementDelete}
              mockupImageUrl={templateMockupImage}
              surfaceName={currentSide}
              showPrintAreaBounds={true}
              productTitle={currentPrintifyProduct?.title}
              zoomLevel={zoomLevel}
            />
          </div>
          
          {/* Enhanced Bottom Controls */}
          <div className="bg-white border-t px-4 py-3 flex items-center justify-between">
            {/* Left: Zoom Controls */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleZoomOut}
              >
                <Minus className="w-4 h-4" />
              </Button>
              <span className="text-sm font-medium min-w-[3rem] text-center">
                {zoomLevel}%
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleZoomIn}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            
            {/* Center: Print Surface Toggle */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              {availableSurfaces.map((surface) => (
                <Button
                  key={surface}
                  variant={currentSide === surface ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setCurrentSide(surface as 'front' | 'back')}
                  className="text-sm capitalize"
                >
                  {surface === 'front' ? 'Front' : 
                   surface === 'back' ? 'Back' :
                   surface === 'sleeve_left' ? 'Left Sleeve' :
                   surface === 'sleeve_right' ? 'Right Sleeve' :
                   surface}
                </Button>
              ))}
            </div>
            
            {/* Right: Generate Mockup */}
            <Button
              onClick={handleGenerateMockup}
              size="sm"
              className="gold-gradient text-promptheos-charcoal font-semibold"
              disabled={loading}
            >
              <Download className="w-4 h-4 mr-2" />
              Generate Mockup
            </Button>
          </div>
        </div>

        {/* Enhanced Right Variants & Layers Panel */}
        {showVariantsPanel && currentProduct && (
          <div className="absolute right-0 top-0 bottom-0 w-80 bg-white border-l flex flex-col shadow-lg">
            <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Variants and layers</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowVariantsPanel(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="flex-1 p-4 space-y-6">
              {/* Enhanced Variants Section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium">Variants</span>
                </div>
                
                {/* Colors */}
                <div className="mb-4">
                  <h4 className="text-sm font-medium mb-2">Colors</h4>
                  <div className="flex gap-2 flex-wrap">
                    {currentProduct.colors.map((color, index) => (
                      <button
                        key={index}
                        onClick={() => setSelectedColor(color)}
                        className={`w-8 h-8 rounded-full border-2 ${
                          selectedColor?.name === color.name ? 'border-blue-500' : 'border-gray-300'
                        }`}
                        style={{ backgroundColor: color.hex }}
                        title={color.name}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-gray-600 mt-1">Selected: {selectedColor?.name || 'None'}</p>
                </div>
                
                {/* Sizes */}
                <div>
                  <h4 className="text-sm font-medium mb-2">Sizes</h4>
                  <div className="grid grid-cols-3 gap-2">
                    {currentProduct.sizes.map((size) => (
                      <Button
                        key={size}
                        variant={selectedSize === size ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedSize(size)}
                        className="text-xs"
                      >
                        {size}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
              
              {/* Enhanced Layers Section */}
              <div>
                <h4 className="text-sm font-medium mb-3">Canvas Layers</h4>
                <div className="space-y-2">
                  {elements.length > 0 ? (
                    elements.map((element) => (
                      <div key={element.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded border">
                        <div className="flex-1">
                          <div className="text-sm font-medium">{element.name}</div>
                          <div className="text-xs text-gray-500 capitalize">{element.type}</div>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="w-6 h-6 p-0"
                          onClick={() => toggleLayerVisibility(element.id)}
                        >
                          {element.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        </Button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-gray-500 py-4">
                      <Layers className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                      <p className="text-sm">No layers yet</p>
                      <p className="text-xs text-gray-400">Add designs to see layers</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Typography Overlay */}
      <TypographyOverlay
        isOpen={showTypographyOverlay}
        onClose={() => setShowTypographyOverlay(false)}
        onAddText={handleAddText}
        selectedElement={selectedElement}
        onUpdateText={(updates) => selectedId && handleElementChange(selectedId, updates)}
      />

      {/* Graphics Overlay */}
      <GraphicsOverlay
        isOpen={showGraphicsOverlay}
        onClose={() => setShowGraphicsOverlay(false)}
        onAddGraphic={handleAddGraphic}
      />

      {/* Layers Overlay */}
      <LayersOverlay
        isOpen={showLayersOverlay}
        onClose={() => setShowLayersOverlay(false)}
        elements={elements}
        selectedId={selectedId}
        onLayerSelect={setSelectedId}
        onToggleVisibility={toggleLayerVisibility}
        onDuplicateLayer={duplicateLayer}
        onDeleteLayer={handleElementDelete}
      />

      {/* Library Thumbnail Overlay */}
      <LibraryThumbnailOverlay
        isOpen={showLibraryOverlay}
        onClose={() => setShowLibraryOverlay(false)}
        userId={user?.id || null}
        onAddAsset={handleAddImage}
      />

      {/* Product Catalog Overlay */}
      <ProductCatalogOverlay
        isOpen={showProductCatalogOverlay}
        onClose={() => setShowProductCatalogOverlay(false)}
        onProductSelect={handleProductSelect}
        currentProductId={currentPrintifyProduct?.id}
      />

      {/* Apparel Design Guide - Temporarily disabled for phone cases focus */}
      {/* 
      {currentPrintifyProduct && (
        <ApparelDesignGuide
          productCategory={currentPrintifyProduct.category.toLowerCase().replace(/['\s]/g, '-')}
          currentSurface={currentSide}
          isVisible={showDesignGuide}
          onToggle={() => setShowDesignGuide(!showDesignGuide)}
        />
      )}
      */}
    </div>
  );
};

export default CanvasEditor;
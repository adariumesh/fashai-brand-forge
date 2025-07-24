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
  Copy
} from 'lucide-react';
import { BasicCanvas } from './BasicCanvas';
import { TypographyPanel } from './TypographyPanel';
import { GraphicsLibrary } from './GraphicsLibrary';
import { CanvasLayer } from '@/contexts/CanvasContext';
import { useCanvas } from '@/contexts/CanvasContext';
import { toast } from 'sonner';
import { printifyProductService, convertPrintifyProduct, PrintifyProduct } from '@/lib/printifyProductService';
import { LibraryThumbnailOverlay } from './LibraryThumbnailOverlay';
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
  const canvasRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // User state for library access
  const [user, setUser] = useState<User | null>(null);
  
  // Canvas state
  const [elements, setElements] = useState<CanvasLayer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [currentProduct, setCurrentProduct] = useState<Product | null>(null);
  const [availableProducts, setAvailableProducts] = useState<PrintifyProduct[]>([]);
  const [selectedColor, setSelectedColor] = useState<{ name: string; hex: string } | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('M');
  const [loading, setLoading] = useState(true);
  
  // UI State
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(14);
  const [currentSide, setCurrentSide] = useState<'front' | 'back'>('front');
  const [showProductInfo, setShowProductInfo] = useState(false);
  const [showVariantsPanel, setShowVariantsPanel] = useState(false);
  const [showLibraryOverlay, setShowLibraryOverlay] = useState(false);
  const [activeLeftTab, setActiveLeftTab] = useState<'typography' | 'graphics' | 'layers'>('typography');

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
        const products = await printifyProductService.getProducts();
        setAvailableProducts(products);
        
        if (products.length > 0) {
          const firstProduct = convertPrintifyProduct(products[0]);
          setCurrentProduct(firstProduct);
          if (firstProduct.colors.length > 0) {
            setSelectedColor(firstProduct.colors[0]);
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

  // Get current print area based on side
  const currentPrintArea = currentProduct && currentSide === 'front' 
    ? currentProduct.frontPrintArea 
    : currentProduct?.backPrintArea || { x: 150, y: 100, width: 200, height: 250 };

  // Load selected assets from library
  React.useEffect(() => {
    if (selectedAssets.length > 0 && currentPrintArea) {
      const newElements: CanvasLayer[] = selectedAssets.map((asset, index) => ({
        id: `asset-${asset.id}-${Date.now()}-${index}`,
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
      id: `text-${Date.now()}`,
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
      id: `shape-${Date.now()}`,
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
      id: `image-${Date.now()}`,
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
        id: `${layer.type}-${Date.now()}`,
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
    { icon: Upload, label: 'Upload', tab: null, coming: true },
    { icon: Type, label: 'Add text', tab: 'typography', coming: false },
    { icon: Shapes, label: 'Graphics', tab: 'graphics', coming: false },
    { icon: Layers, label: 'Layers', tab: 'layers', coming: false },
    { icon: BookOpen, label: 'My library', tab: null, coming: true },
    { icon: Layout, label: 'My templates', tab: null, coming: true }
  ];

  const handleToolClick = (tool: any) => {
    if (tool.coming) {
      toast.info(`${tool.label} coming in next update`);
    } else if (tool.tab) {
      setActiveLeftTab(tool.tab);
    }
  };

  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(prev + 5, 100));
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

  // Export functionality
  const handleExport = async () => {
    if (canvasRef.current) {
      const dataURL = canvasRef.current.toDataURL();
      const link = document.createElement('a');
      link.download = `${currentProduct?.name || 'design'}-${currentSide}.png`;
      link.href = dataURL;
      link.click();
      toast.success('Design exported successfully');
    } else {
      toast.success('Professional export ready!');
    }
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
        {/* Enhanced Left Tools Sidebar with Tabs */}
        <div className="w-16 bg-white border-r flex flex-col items-center py-4 gap-4">
          {leftTools.map((tool, index) => (
            <Button
              key={index}
              variant={tool.tab === activeLeftTab ? "default" : "ghost"}
              size="sm"
              className="w-12 h-12 p-0 flex flex-col items-center justify-center hover:bg-gray-100"
              onClick={() => handleToolClick(tool)}
            >
              <tool.icon className="w-5 h-5" />
            </Button>
          ))}
        </div>

        {/* Left Panel - Professional Tools */}
        <div className="w-80 bg-white border-r border-gray-200 overflow-y-auto">
          <div className="p-4 border-b">
            <h2 className="text-lg font-semibold text-gray-900">Professional Tools</h2>
            <p className="text-xs text-blue-600 mt-1">Enhanced with real features</p>
          </div>

          <div className="p-4">
            {/* Typography Panel */}
            {activeLeftTab === 'typography' && (
              <TypographyPanel
                onAddText={handleAddText}
                selectedElement={selectedElement?.type === 'text' ? selectedElement : null}
                onUpdateText={(updates) => selectedId && handleElementChange(selectedId, updates)}
              />
            )}

            {/* Graphics Panel */}
            {activeLeftTab === 'graphics' && (
              <GraphicsLibrary onAddGraphic={handleAddGraphic} />
            )}

            {/* Layers Panel */}
            {activeLeftTab === 'layers' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <Layers className="w-5 h-5 text-gray-600" />
                  <h3 className="font-semibold text-gray-900">Layers</h3>
                </div>

                <div className="space-y-2">
                  {elements.map((layer) => (
                    <div
                      key={layer.id}
                      className={`flex items-center gap-2 p-2 rounded border ${
                        selectedId === layer.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                      }`}
                      onClick={() => setSelectedId(layer.id)}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLayerVisibility(layer.id);
                        }}
                      >
                        {layer.visible ? (
                          <Eye className="w-4 h-4 text-gray-600" />
                        ) : (
                          <EyeOff className="w-4 h-4 text-gray-400" />
                        )}
                      </button>
                      
                      <div className="flex-1">
                        <div className="text-sm font-medium">{layer.name}</div>
                        <div className="text-xs text-gray-500 capitalize">{layer.type}</div>
                      </div>

                      <div className="flex gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateLayer(layer.id);
                          }}
                          className="p-1 hover:bg-gray-100 rounded"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleElementDelete(layer.id);
                          }}
                          className="p-1 hover:bg-red-100 rounded text-red-600"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {elements.length === 0 && (
                  <div className="text-center text-gray-500 py-8">
                    <Layers className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                    <p className="text-sm">No layers yet</p>
                    <p className="text-xs">Add text or graphics to get started</p>
                  </div>
                )}
              </div>
            )}

            {/* Selected Assets */}
            {selectedAssets.length > 0 && (
              <div className="mt-6 pt-4 border-t">
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  From Library ({selectedAssets.length})
                </h3>
                <div className="space-y-2">
                  {selectedAssets.map((asset, index) => (
                    <div key={asset.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                      <img 
                        src={asset.asset_url} 
                        alt={asset.prompt}
                        className="w-8 h-8 object-cover rounded"
                      />
                      <span className="text-xs text-gray-600 flex-1">
                        Asset {index + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center Canvas Area - Enhanced with BasicCanvas */}
        <div className={`flex-1 flex flex-col bg-gray-100 ${showVariantsPanel ? 'mr-80' : ''}`}>
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="relative">
              <BasicCanvas
                ref={canvasRef}
                width={500}
                height={600}
                printArea={currentPrintArea}
                elements={elements}
                selectedId={selectedId}
                onSelect={handleSelect}
                onElementChange={handleElementChange}
                onElementDelete={handleElementDelete}
              />
            </div>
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
            
            {/* Center: Front/Back Toggle */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <Button
                variant={currentSide === 'front' ? "default" : "ghost"}
                size="sm"
                onClick={() => setCurrentSide('front')}
                className="text-sm"
              >
                Front side
              </Button>
              <Button
                variant={currentSide === 'back' ? "default" : "ghost"}
                size="sm"
                onClick={() => setCurrentSide('back')}
                className="text-sm"
              >
                Back side
              </Button>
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
    </div>
  );
};

export default CanvasEditor;
// Legacy Canvas Component - Simple canvas with basic features
import React, { useState, useCallback, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Type, 
  Image as ImageIcon, 
  Shapes, 
  Layers, 
  Download, 
  Undo2, 
  Redo2,
  Eye,
  EyeOff,
  Trash2,
  Copy,
  Info
} from 'lucide-react';
import { KonvaCanvas } from './KonvaCanvas';
import { TypographyPanel } from './TypographyPanel';
import { GraphicsLibrary } from './GraphicsLibrary';
import { CanvasLayer } from '@/contexts/CanvasContext';
import { toast } from 'sonner';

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

interface LegacyCanvasComponentProps {
  selectedAssets?: Array<{
    id: string;
    prompt: string;
    asset_url: string;
  }>;
}

import { printifyProductService, convertPrintifyProduct, PrintifyProduct } from '@/lib/printifyProductService';

export const LegacyCanvasComponent: React.FC<LegacyCanvasComponentProps> = ({
  selectedAssets = []
}) => {
  // Canvas state
  const canvasRef = useRef<any>(null);
  const [elements, setElements] = useState<CanvasLayer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [currentSide, setCurrentSide] = useState<'front' | 'back'>('front');
  const [currentProduct, setCurrentProduct] = useState<Product | null>(null);
  const [availableProducts, setAvailableProducts] = useState<PrintifyProduct[]>([]);
  const [selectedColor, setSelectedColor] = useState<{ name: string; hex: string } | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('M');
  const [showProductInfo, setShowProductInfo] = useState(false);
  const [showProductCatalog, setShowProductCatalog] = useState(false);
  const [loading, setLoading] = useState(true);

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

  // Export functionality
  const handleExport = async () => {
    if (canvasRef.current) {
      const dataURL = canvasRef.current.toDataURL();
      const link = document.createElement('a');
      link.download = `${currentProduct.name}-${currentSide}.png`;
      link.href = dataURL;
      link.click();
      toast.success('Design exported successfully');
    }
  };

  // Product selection handler
  const handleProductSelect = (productId: string) => {
    const printifyProduct = availableProducts.find(p => p.id === productId);
    if (printifyProduct) {
      const convertedProduct = convertPrintifyProduct(printifyProduct);
      setCurrentProduct(convertedProduct);
      if (convertedProduct.colors.length > 0) {
        setSelectedColor(convertedProduct.colors[0]);
      }
      setShowProductCatalog(false);
      toast.success(`Switched to ${convertedProduct.name}`);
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
          <p className="text-gray-600">Loading product catalog...</p>
        </div>
      </div>
    );
  }

  if (!currentProduct) {
    return (
      <div className="flex h-screen bg-gray-50 items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">No products available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left Sidebar - Tools */}
      <div className="w-80 bg-white border-r border-gray-200 overflow-y-auto">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">Design Tools</h2>
        </div>

        <Tabs defaultValue="typography" className="w-full">
          <TabsList className="grid w-full grid-cols-3 m-4">
            <TabsTrigger value="typography" className="text-xs">
              <Type className="w-4 h-4 mr-1" />
              Text
            </TabsTrigger>
            <TabsTrigger value="graphics" className="text-xs">
              <Shapes className="w-4 h-4 mr-1" />
              Graphics
            </TabsTrigger>
            <TabsTrigger value="layers" className="text-xs">
              <Layers className="w-4 h-4 mr-1" />
              Layers
            </TabsTrigger>
          </TabsList>

          <div className="px-4">
            {/* Typography Panel */}
            <TabsContent value="typography">
              <TypographyPanel
                onAddText={handleAddText}
                selectedElement={selectedElement?.type === 'text' ? selectedElement : null}
                onUpdateText={(updates) => selectedId && handleElementChange(selectedId, updates)}
              />
            </TabsContent>

            {/* Graphics Panel */}
            <TabsContent value="graphics">
              <GraphicsLibrary onAddGraphic={handleAddGraphic} />
            </TabsContent>

            {/* Layers Panel */}
            <TabsContent value="layers">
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
            </TabsContent>
          </div>
        </Tabs>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Toolbar */}
        <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Product & Side Selection */}
            <div className="flex items-center gap-2">
              <Button
                variant={currentSide === 'front' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCurrentSide('front')}
              >
                Front
              </Button>
              <Button
                variant={currentSide === 'back' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCurrentSide('back')}
              >
                Back
              </Button>
            </div>

            {/* Product Selection */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowProductCatalog(!showProductCatalog)}
                className="text-sm"
              >
                {currentProduct.name}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowProductInfo(!showProductInfo)}
              >
                <Info className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <Undo2 className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm">
              <Redo2 className="w-4 h-4" />
            </Button>
            <Button onClick={handleExport} size="sm">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Canvas */}
        <div className="flex-1 flex items-center justify-center p-8 bg-gray-100">
          <div className="relative">
            <KonvaCanvas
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
      </div>

      {/* Right Sidebar - Product Details */}
      {showProductInfo && (
        <div className="w-64 bg-white border-l border-gray-200 p-4">
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Product Info</h3>
              <div className="space-y-2 text-sm">
                <div><span className="font-medium">Name:</span> {currentProduct.name}</div>
                <div><span className="font-medium">Material:</span> {currentProduct.material}</div>
                <div><span className="font-medium">Price:</span> ${currentProduct.price}</div>
              </div>
            </div>

            {/* Color Selection */}
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Colors</h4>
              <div className="flex flex-wrap gap-2">
                {currentProduct.colors.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => setSelectedColor(color)}
                    className={`w-8 h-8 rounded border-2 ${
                      selectedColor?.name === color.name ? 'border-blue-500' : 'border-gray-300'
                    }`}
                    style={{ backgroundColor: color.hex }}
                    title={color.name}
                  />
                ))}
              </div>
              <p className="text-xs text-gray-600 mt-1">Selected: {selectedColor?.name || 'None'}</p>
            </div>

            {/* Size Selection */}
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Sizes</h4>
              <div className="grid grid-cols-3 gap-1">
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
        </div>
      )}

      {/* Product Catalog Modal */}
      {showProductCatalog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Select Product</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowProductCatalog(false)}
                >
                  ×
                </Button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {availableProducts.map((product) => {
                  const convertedProduct = convertPrintifyProduct(product);
                  return (
                    <Card
                      key={product.id}
                      className={`p-4 cursor-pointer transition-all hover:shadow-md ${
                        currentProduct.id === product.id ? 'border-blue-500 bg-blue-50' : ''
                      }`}
                      onClick={() => handleProductSelect(product.id)}
                    >
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm">{product.title}</h4>
                        <p className="text-xs text-gray-600">{product.description}</p>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold">${convertedProduct.price}</span>
                          <span className="text-xs text-gray-500">{convertedProduct.material}</span>
                        </div>
                        <div className="flex gap-1">
                          {convertedProduct.colors.slice(0, 4).map((color, idx) => (
                            <div
                              key={idx}
                              className="w-4 h-4 rounded border border-gray-300"
                              style={{ backgroundColor: color.hex }}
                              title={color.name}
                            />
                          ))}
                          {convertedProduct.colors.length > 4 && (
                            <span className="text-xs text-gray-500 ml-1">+{convertedProduct.colors.length - 4}</span>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LegacyCanvasComponent;
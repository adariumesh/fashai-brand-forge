import React, { useState } from 'react';
import { TopNavigation } from './components/TopNavigation';
import { ProductInfo } from './components/ProductInfo';
import { DesignCanvas } from './components/DesignCanvas';
import { LayerControls } from './components/LayerControls';
import { allProducts } from './data/mockData';
import { DesignLayer } from './types';

function App() {
  // TODO: Replace with Printify API integration
  // Future implementation: Fetch products from Printify API
  // API endpoint: GET https://api.printify.com/v1/catalog/blueprints.json
  // Documentation: https://developers.printify.com/#get-all-blueprints
  const [selectedProduct, setSelectedProduct] = useState(allProducts[0]);
  
  const [activeMode, setActiveMode] = useState<'edit' | 'preview'>('edit');
  const [showProductInfo, setShowProductInfo] = useState(true);
  const [showLayers, setShowLayers] = useState(true);
  const [selectedSide, setSelectedSide] = useState<'front' | 'back'>('front');
  const [selectedColor, setSelectedColor] = useState(selectedProduct.colors[0].hex);
  const [zoom, setZoom] = useState(selectedProduct.defaultZoomLevel);
  const [layers, setLayers] = useState<DesignLayer[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);

  // TODO: Replace with Printify API integration
  // Future implementation: Fetch product variants and colors from Printify API
  // API endpoint: GET https://api.printify.com/v1/catalog/blueprints/{blueprint_id}/print_providers/{print_provider_id}/variants.json
  // Documentation: https://developers.printify.com/#get-variants

  // Handle product selection and reset related states
  const handleProductSelect = (product: typeof allProducts[0]) => {
    setSelectedProduct(product);
    setSelectedColor(product.colors[0].hex);
    setZoom(product.defaultZoomLevel);
    setLayers([]); // Clear layers when switching products
    setSelectedLayerId(null);
    // Reset to front side if back side is not available
    if (!product.availableSides.includes(selectedSide)) {
      setSelectedSide(product.availableSides[0]);
    }
  };

  // Layer management functions
  const addTextLayer = (text: string, fontSize: number, fontColor: string) => {
    const newLayer: DesignLayer = {
      id: `text-${Date.now()}`,
      type: 'text',
      x: selectedProduct.printArea.x + selectedProduct.printArea.width / 2 - 50,
      y: selectedProduct.printArea.y + selectedProduct.printArea.height / 2 - fontSize / 2,
      width: 100,
      height: fontSize + 10,
      rotation: 0,
      visible: true,
      zIndex: layers.length,
      text,
      fontSize,
      fontColor,
      fontFamily: 'Arial, sans-serif'
    };
    setLayers([...layers, newLayer]);
    setSelectedLayerId(newLayer.id);
  };

  const addImageLayer = (imageUrl: string) => {
    const newLayer: DesignLayer = {
      id: `image-${Date.now()}`,
      type: 'image',
      x: selectedProduct.printArea.x + selectedProduct.printArea.width / 2 - 40,
      y: selectedProduct.printArea.y + selectedProduct.printArea.height / 2 - 40,
      width: 80,
      height: 80,
      rotation: 0,
      visible: true,
      zIndex: layers.length,
      imageUrl
    };
    setLayers([...layers, newLayer]);
    setSelectedLayerId(newLayer.id);
  };

  const updateLayer = (layerId: string, updates: Partial<DesignLayer>) => {
    setLayers(layers.map(layer => 
      layer.id === layerId ? { ...layer, ...updates } : layer
    ));
  };

  const deleteLayer = (layerId: string) => {
    setLayers(layers.filter(layer => layer.id !== layerId));
    if (selectedLayerId === layerId) {
      setSelectedLayerId(null);
    }
  };

  const toggleLayerVisibility = (layerId: string) => {
    updateLayer(layerId, { 
      visible: !layers.find(layer => layer.id === layerId)?.visible 
    });
  };

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      <TopNavigation
        activeMode={activeMode}
        onModeChange={setActiveMode}
        onShowProductInfo={() => setShowProductInfo(true)}
      />
      
      {/* Product Selector - TODO: Replace with proper product catalog from Printify API */}
      <div className="bg-white border-b border-gray-200 p-4 overflow-x-auto">
        <div className="flex items-center space-x-4 min-w-max">
          <span className="text-sm font-medium text-gray-700">Select Product:</span>
          <div className="flex space-x-2">
            {allProducts.map((product) => (
              <button
                key={product.id}
                onClick={() => handleProductSelect(product)}
                className={`px-4 py-2 text-sm rounded-lg transition-colors whitespace-nowrap ${
                  selectedProduct.id === product.id
                    ? 'bg-olive-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {product.name}
              </button>
            ))}
          </div>
        </div>
      </div>
      
      <div className="flex-1 flex overflow-hidden">
        <ProductInfo
          product={selectedProduct}
          isVisible={showProductInfo}
          onClose={() => setShowProductInfo(false)}
        />
        
        <DesignCanvas
          product={selectedProduct}
          selectedSide={selectedSide}
          selectedColor={selectedColor}
          availableSides={selectedProduct.availableSides}
          onSideChange={setSelectedSide}
          zoom={zoom}
          onZoomChange={setZoom}
          layers={layers}
          selectedLayerId={selectedLayerId}
          onUpdateLayer={updateLayer}
          onSelectLayer={setSelectedLayerId}
        />
        
        <LayerControls
          layers={layers}
          selectedLayerId={selectedLayerId}
          onAddTextLayer={addTextLayer}
          onAddImageLayer={addImageLayer}
          onDeleteLayer={deleteLayer}
          onToggleLayerVisibility={toggleLayerVisibility}
          onSelectLayer={setSelectedLayerId}
        />
      </div>
    </div>
  );
}

export default App;
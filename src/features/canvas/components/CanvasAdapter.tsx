import React, { useState, useEffect, useRef, useCallback } from 'react';
import { UnifiedCanvasEditorProps, DesignLayer, Product } from '../types';
import { DesignCanvas } from './DesignCanvas';
import { CanvasSidebar } from '@/components/canvas/CanvasSidebar';
import { defaultProduct } from '../data/products';
import { useNavigate } from 'react-router-dom';

interface CanvasAdapterProps extends UnifiedCanvasEditorProps {
  user?: User | null;
}

export const CanvasAdapter: React.FC<CanvasAdapterProps> = ({
  initialDesignUrl,
  onDesignChange,
  onExport,
  designId,
  productId = 't-shirt-basic',
  user = null
}) => {
  const navigate = useNavigate();
  // Canvas state
  const [selectedProduct] = useState<Product>(defaultProduct);
  const [selectedSide, setSelectedSide] = useState<'front' | 'back'>('front');
  const [selectedColor, setSelectedColor] = useState(selectedProduct.colors[0].hex);
  const [zoom, setZoom] = useState(selectedProduct.defaultZoomLevel);
  const [layers, setLayers] = useState<DesignLayer[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const canvasRef = useRef<SVGSVGElement>(null);

  // Convert initialDesignUrl to image layer on mount
  useEffect(() => {
    if (initialDesignUrl && layers.length === 0) {
      const imageLayer: DesignLayer = {
        id: `initial-${Date.now()}`,
        type: 'image',
        imageUrl: initialDesignUrl,
        x: selectedProduct.printArea.x + 20,
        y: selectedProduct.printArea.y + 20,
        width: 60,
        height: 60,
        rotation: 0,
        visible: true,
        zIndex: 0
      };
      setLayers([imageLayer]);
      setSelectedLayerId(imageLayer.id);
    }
  }, [initialDesignUrl, selectedProduct.printArea, layers.length]);

  // Bridge layer changes to onDesignChange callback
  useEffect(() => {
    if (onDesignChange) {
      const designData = JSON.stringify({
        layers,
        selectedProduct: selectedProduct.id,
        selectedColor,
        selectedSide,
        designId,
        timestamp: Date.now()
      });
      onDesignChange(designData);
    }
  }, [layers, selectedColor, selectedSide, designId, onDesignChange, selectedProduct.id]);

  // Export functionality - convert SVG to image
  const handleExport = useCallback(() => {
    if (!onExport || !canvasRef.current) return;
    
    try {
      // Clone the SVG and prepare for export
      const svgElement = canvasRef.current.cloneNode(true) as SVGElement;
      
      // Hide print area guidelines for export
      const printAreaElements = svgElement.querySelectorAll('.print-area');
      printAreaElements.forEach(el => el.remove());
      
      // Convert SVG to data URL
      const svgData = new XMLSerializer().serializeToString(svgElement);
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      
      // Create canvas for rasterization
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        canvas.width = 800; // High resolution export
        canvas.height = 800;
        
        if (ctx) {
          // Fill with white background
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          
          // Draw the SVG
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          
          // Export as PNG
          const dataURL = canvas.toDataURL('image/png', 1.0);
          onExport(dataURL);
        }
        
        URL.revokeObjectURL(url);
      };
      
      img.onerror = () => {
        console.error('Failed to export canvas');
        URL.revokeObjectURL(url);
      };
      
      img.src = url;
    } catch (error) {
      console.error('Export failed:', error);
    }
  }, [onExport]);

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

  const duplicateLayer = (layerId: string) => {
    const layerToDuplicate = layers.find(layer => layer.id === layerId);
    if (layerToDuplicate) {
      const duplicatedLayer: DesignLayer = {
        ...layerToDuplicate,
        id: `${layerToDuplicate.type}-${Date.now()}`,
        x: layerToDuplicate.x + 10,
        y: layerToDuplicate.y + 10,
        zIndex: layers.length
      };
      setLayers([...layers, duplicatedLayer]);
      setSelectedLayerId(duplicatedLayer.id);
    }
  };

  // Sidebar handlers
  const handleGenerateNew = () => {
    navigate('/design');
  };

  const handleProductChange = (newProductId: string) => {
    // In real implementation, would load product data from Printify
    console.log('🏷️ Product changed to:', newProductId);
  };

  const handleVariantChange = (variant: { size: string; color: string }) => {
    setSelectedColor(variant.color);
    console.log('👕 Variant changed:', variant);
  };

  // Transform layers for sidebar display
  const sidebarLayers = layers.map(layer => ({
    id: layer.id,
    type: layer.type,
    name: layer.type === 'text' ? (layer.text || 'Text Layer') : 'Image Layer',
    visible: layer.visible
  }));

  return (
    <div className="h-full flex flex-col bg-gray-100">
      {/* Streamlined Top Bar */}
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Professional Canvas Editor</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
            >
              Export Design
            </button>
          </div>
        </div>
      </div>
      
      {/* Main Canvas Area with Sidebar */}
      <div className="flex-1 flex overflow-hidden">
        {/* Canvas */}
        <div className="flex-1">
          <DesignCanvas
            ref={canvasRef}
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
        </div>
        
        {/* Professional Sidebar */}
        <CanvasSidebar
          user={user}
          onAddAsset={addImageLayer}
          onGenerateNew={handleGenerateNew}
          onAddText={addTextLayer}
          onProductChange={handleProductChange}
          onVariantChange={handleVariantChange}
          layers={sidebarLayers}
          selectedLayerId={selectedLayerId}
          onLayerSelect={setSelectedLayerId}
          onLayerToggle={toggleLayerVisibility}
          onLayerDelete={deleteLayer}
          onLayerDuplicate={duplicateLayer}
          currentProduct={{
            id: selectedProduct.id,
            name: selectedProduct.name,
            colors: selectedProduct.colors.map(c => ({ name: c.name, hex: c.hex })),
            sizes: ['S', 'M', 'L', 'XL', '2XL']
          }}
          selectedColor={selectedColor}
          selectedSize="M"
        />
      </div>
    </div>
  );
};
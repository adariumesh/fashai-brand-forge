import React, { useState, useEffect, useRef, useCallback } from 'react';
import { UnifiedCanvasEditorProps, DesignLayer, Product } from '../types';
import { DesignCanvas } from './DesignCanvas';
import { LayerControls } from './LayerControls';
import { defaultProduct } from '../data/products';

interface CanvasAdapterProps extends UnifiedCanvasEditorProps {}

export const CanvasAdapter: React.FC<CanvasAdapterProps> = ({
  initialDesignUrl,
  onDesignChange,
  onExport,
  designId,
  productId = 't-shirt-basic'
}) => {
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

  return (
    <div className="h-full flex flex-col bg-gray-100">
      {/* Top Controls */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Design Editor</h2>
          <div className="flex items-center gap-4">
            {/* Color Selection */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Color:</span>
              <div className="flex gap-1">
                {selectedProduct.colors.slice(0, 6).map((color) => (
                  <button
                    key={color.id}
                    onClick={() => setSelectedColor(color.hex)}
                    className={`w-6 h-6 rounded-full border-2 transition-all ${
                      selectedColor === color.hex 
                        ? 'border-gray-800 scale-110' 
                        : 'border-gray-300 hover:border-gray-500'
                    }`}
                    style={{ backgroundColor: color.hex }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>
            
            {/* Export Button */}
            <button
              onClick={handleExport}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              Export Design
            </button>
          </div>
        </div>
      </div>
      
      {/* Main Canvas Area */}
      <div className="flex-1 flex overflow-hidden">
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
};
import React, { useState, forwardRef } from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { Product, DesignLayer } from '../types';

interface DesignCanvasProps {
  product: Product;
  selectedSide: 'front' | 'back';
  selectedColor: string;
  availableSides: ('front' | 'back')[];
  onSideChange: (side: 'front' | 'back') => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  layers: DesignLayer[];
  selectedLayerId: string | null;
  onUpdateLayer: (layerId: string, updates: Partial<DesignLayer>) => void;
  onSelectLayer: (layerId: string | null) => void;
}

export const DesignCanvas = forwardRef<SVGSVGElement, DesignCanvasProps>(({
  product,
  selectedSide,
  selectedColor,
  availableSides,
  onSideChange,
  zoom,
  onZoomChange,
  layers,
  selectedLayerId,
  onUpdateLayer,
  onSelectLayer
}, ref) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const handleZoomIn = () => onZoomChange(Math.min(zoom + 10, 200));
  const handleZoomOut = () => onZoomChange(Math.max(zoom - 10, 50));
  const handleResetZoom = () => onZoomChange(product.defaultZoomLevel);

  const handleLayerMouseDown = (e: React.MouseEvent, layerId: string) => {
    e.preventDefault();
    e.stopPropagation();
    onSelectLayer(layerId);
    setIsDragging(true);
    
    const rect = (e.currentTarget.closest('svg') as SVGElement).getBoundingClientRect();
    const scaleX = 400 / rect.width;
    const scaleY = 400 / rect.height;
    
    setDragStart({
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !selectedLayerId) return;
    
    const rect = (e.currentTarget as SVGElement).getBoundingClientRect();
    const scaleX = 400 / rect.width;
    const scaleY = 400 / rect.height;
    
    const currentX = (e.clientX - rect.left) * scaleX;
    const currentY = (e.clientY - rect.top) * scaleY;
    
    const deltaX = currentX - dragStart.x;
    const deltaY = currentY - dragStart.y;
    
    const layer = layers.find(l => l.id === selectedLayerId);
    if (layer) {
      onUpdateLayer(selectedLayerId, {
        x: layer.x + deltaX,
        y: layer.y + deltaY
      });
    }
    
    setDragStart({ x: currentX, y: currentY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onSelectLayer(null);
    }
  };

  const renderProduct = () => {
    if (product.displayType === 'svg') {
      return (
        <g transform={`translate(${product.canvasOffsetX}, ${product.canvasOffsetY}) scale(${product.canvasScale})`}>
          {/* T-shirt outline */}
          <path
            d={product.svgPathD}
            fill={selectedColor}
            stroke="#000"
            strokeWidth="2"
            className="transition-colors duration-300"
          />
          
          {/* Neck opening */}
          {product.svgNeckEllipse && (
            <ellipse
              cx={product.svgNeckEllipse.cx}
              cy={product.svgNeckEllipse.cy}
              rx={product.svgNeckEllipse.rx}
              ry={product.svgNeckEllipse.ry}
              fill="none"
              stroke="#000"
              strokeWidth="2"
            />
          )}
        </g>
      );
    } else if (product.displayType === 'image') {
      return (
        <g transform={`translate(${product.canvasOffsetX}, ${product.canvasOffsetY}) scale(${product.canvasScale})`}>
          <image
            href={product.image}
            x="100"
            y="100"
            width="200"
            height="200"
            className="transition-opacity duration-300"
          />
        </g>
      );
    }
    return null;
  };

  const renderLayers = () => {
    return layers
      .filter(layer => layer.visible)
      .sort((a, b) => a.zIndex - b.zIndex)
      .map(layer => {
        const isSelected = selectedLayerId === layer.id;
        
        if (layer.type === 'text') {
          return (
            <g key={layer.id}>
              <text
                x={layer.x}
                y={layer.y + (layer.fontSize || 24)}
                fontSize={layer.fontSize}
                fill={layer.fontColor}
                fontFamily={layer.fontFamily}
                transform={`rotate(${layer.rotation} ${layer.x} ${layer.y})`}
                className="cursor-move select-none"
                onMouseDown={(e) => handleLayerMouseDown(e, layer.id)}
              >
                {layer.text}
              </text>
              {isSelected && (
                <rect
                  x={layer.x - 5}
                  y={layer.y - 5}
                  width={layer.width + 10}
                  height={layer.height + 10}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2"
                  strokeDasharray="4,4"
                  className="pointer-events-none"
                />
              )}
            </g>
          );
        } else if (layer.type === 'image') {
          return (
            <g key={layer.id}>
              <image
                href={layer.imageUrl}
                x={layer.x}
                y={layer.y}
                width={layer.width}
                height={layer.height}
                transform={`rotate(${layer.rotation} ${layer.x + layer.width/2} ${layer.y + layer.height/2})`}
                className="cursor-move"
                onMouseDown={(e) => handleLayerMouseDown(e, layer.id)}
              />
              {isSelected && (
                <rect
                  x={layer.x - 5}
                  y={layer.y - 5}
                  width={layer.width + 10}
                  height={layer.height + 10}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2"
                  strokeDasharray="4,4"
                  className="pointer-events-none"
                />
              )}
            </g>
          );
        }
        return null;
      });
  };

  return (
    <div className="flex-1 bg-gray-50 flex flex-col">
      {/* Canvas Area */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="relative">
          {/* Product SVG */}
          <svg
            ref={ref}
            width="400"
            height="400"
            viewBox="0 0 400 400"
            className="transition-transform duration-200"
            style={{ transform: `scale(${zoom / 100})` }}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onClick={handleCanvasClick}
          >
            {/* Render product based on type */}
            {renderProduct()}

            {/* Render design layers */}
            {renderLayers()}

            {/* Print area guidelines */}
            <rect
              x={product.printArea.x}
              y={product.printArea.y}
              width={product.printArea.width}
              height={product.printArea.height}
              fill="none"
              stroke="#666"
              strokeWidth="1"
              strokeDasharray="4,4"
              className="print-area"
            />

            {/* Print area label */}
            <text
              x={product.printArea.x + product.printArea.width / 2}
              y={product.printArea.y - 8}
              textAnchor="middle"
              className="fill-gray-500 text-xs font-medium"
              fontSize="10"
            >
              Print Area
            </text>
          </svg>
        </div>
      </div>

      {/* Side Toggle Buttons */}
      {availableSides.length > 1 && (
        <div className="flex justify-center py-4">
          <div className="flex bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            {availableSides.map((side) => (
              <button
                key={side}
                onClick={() => onSideChange(side)}
                className={`px-6 py-2 text-sm font-medium transition-colors ${
                  selectedSide === side
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                {side.charAt(0).toUpperCase() + side.slice(1)} side
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Zoom Controls */}
      <div className="absolute bottom-6 left-6 flex items-center bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
        <button
          onClick={handleZoomOut}
          className="p-2 hover:bg-gray-50 transition-colors"
          disabled={zoom <= 50}
        >
          <ZoomOut className="w-4 h-4 text-gray-600" />
        </button>
        
        <div className="px-3 py-2 text-sm font-medium text-gray-700 border-x border-gray-200 min-w-[60px] text-center">
          {zoom}%
        </div>
        
        <button
          onClick={handleZoomIn}
          className="p-2 hover:bg-gray-50 transition-colors"
          disabled={zoom >= 200}
        >
          <ZoomIn className="w-4 h-4 text-gray-600" />
        </button>
        
        <button
          onClick={handleResetZoom}
          className="p-2 hover:bg-gray-50 transition-colors border-l border-gray-200"
        >
          <RotateCcw className="w-4 h-4 text-gray-600" />
        </button>
      </div>
    </div>
  );
});

DesignCanvas.displayName = 'DesignCanvas';
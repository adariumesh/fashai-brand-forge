// Simple Canvas - Basic working version
import React, { useState, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Type, 
  Image as ImageIcon, 
  Download,
  Info
} from 'lucide-react';
import { toast } from 'sonner';

interface SimpleCanvasProps {
  selectedAssets?: Array<{
    id: string;
    prompt: string;
    asset_url: string;
  }>;
}

export const SimpleCanvas: React.FC<SimpleCanvasProps> = ({
  selectedAssets = []
}) => {
  const [currentSide, setCurrentSide] = useState<'front' | 'back'>('front');
  const [showProductInfo, setShowProductInfo] = useState(false);

  // Mock product data for basic functionality
  const currentProduct = {
    name: 'Basic T-Shirt',
    material: '100% Cotton', 
    price: 19.99,
    colors: [
      { name: 'White', hex: '#FFFFFF' },
      { name: 'Black', hex: '#000000' },
      { name: 'Navy', hex: '#1F2937' }
    ],
    sizes: ['S', 'M', 'L', 'XL']
  };

  const handleExport = async () => {
    toast.success('Design export coming soon!');
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left Sidebar - Tools */}
      <div className="w-80 bg-white border-r border-gray-200 overflow-y-auto">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">Design Tools</h2>
        </div>

        <div className="p-4">
          <div className="space-y-4">
            <Button variant="outline" className="w-full justify-start">
              <Type className="w-4 h-4 mr-2" />
              Add Text
            </Button>
            <Button variant="outline" className="w-full justify-start">
              <ImageIcon className="w-4 h-4 mr-2" />
              Add Image
            </Button>
          </div>

          {/* Selected Assets */}
          {selectedAssets.length > 0 && (
            <div className="mt-6">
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

            {/* Product Info */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{currentProduct.name}</span>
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
            <Button onClick={handleExport} size="sm">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Canvas */}
        <div className="flex-1 flex items-center justify-center p-8 bg-gray-100">
          <div className="relative">
            <div className="bg-white border-2 border-dashed border-gray-300 rounded-lg w-96 h-96 flex items-center justify-center">
              <div className="text-center text-gray-500">
                <ImageIcon className="w-12 h-12 mx-auto mb-2" />
                <p className="font-medium">Simple Canvas</p>
                <p className="text-sm">Add your designs here</p>
                {selectedAssets.length > 0 && (
                  <p className="text-xs mt-2 text-blue-600">
                    {selectedAssets.length} assets from library
                  </p>
                )}
              </div>
            </div>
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
                  <div
                    key={color.name}
                    className="w-8 h-8 rounded border-2 border-gray-300"
                    style={{ backgroundColor: color.hex }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>

            {/* Size Selection */}
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Sizes</h4>
              <div className="grid grid-cols-2 gap-1">
                {currentProduct.sizes.map((size) => (
                  <Button
                    key={size}
                    variant="outline"
                    size="sm"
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
    </div>
  );
};

export default SimpleCanvas;
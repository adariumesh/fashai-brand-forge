// Canvas Demo - Shows how to use the new dynamic product canvas system
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Package, Palette } from 'lucide-react';
import { DynamicProductCanvas } from './DynamicProductCanvas';
import { ProductCatalogOverlay } from './ProductCatalogOverlay';

export const CanvasDemo = () => {
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [showCatalog, setShowCatalog] = useState(false);

  const handleProductSelect = (product: any) => {
    setSelectedProduct(product);
  };

  const handleExport = (dataUrl: string) => {
    console.log('Design exported:', dataUrl);
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Dynamic Product Canvas Demo
        </h1>
        <p className="text-gray-600">
          This demo shows the new product-aware canvas that automatically adapts to different products
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Canvas Section */}
        <div className="lg:col-span-2">
          <DynamicProductCanvas
            selectedProduct={selectedProduct}
            canvasWidth={400}
            canvasHeight={500}
            onExport={handleExport}
          />
        </div>

        {/* Controls Section */}
        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="font-medium text-gray-900 mb-4">Product Selection</h3>
            
            {selectedProduct ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedProduct.images?.[0]?.src || '/mockups/default-product.png'}
                    alt={selectedProduct.title}
                    className="w-12 h-12 rounded-lg object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/mockups/default-product.png';
                    }}
                  />
                  <div>
                    <p className="font-medium text-sm">{selectedProduct.title}</p>
                    <p className="text-xs text-gray-600">
                      {selectedProduct.print_areas?.length || 1} print surface(s)
                    </p>
                  </div>
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCatalog(true)}
                  className="w-full"
                >
                  Change Product
                </Button>
              </div>
            ) : (
              <div className="text-center">
                <Package className="w-8 h-8 mx-auto mb-3 text-gray-400" />
                <p className="text-sm text-gray-600 mb-3">
                  No product selected
                </p>
                <Button
                  onClick={() => setShowCatalog(true)}
                  className="w-full"
                >
                  Select Product
                </Button>
              </div>
            )}
          </Card>

          <Card className="p-4">
            <h3 className="font-medium text-gray-900 mb-4">Features</h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
                <div>
                  <p className="font-medium">Dynamic Print Areas</p>
                  <p className="text-gray-600 text-xs">Canvas automatically adapts to product-specific print boundaries</p>
                </div>
              </div>
              
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                <div>
                  <p className="font-medium">Multiple Surfaces</p>
                  <p className="text-gray-600 text-xs">Switch between front, back, sleeve, and other printable surfaces</p>
                </div>
              </div>
              
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 rounded-full bg-purple-500 mt-1.5 flex-shrink-0" />
                <div>
                  <p className="font-medium">Mockup Integration</p>
                  <p className="text-gray-600 text-xs">Real product mockups show accurate design placement</p>
                </div>
              </div>
              
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 rounded-full bg-orange-500 mt-1.5 flex-shrink-0" />
                <div>
                  <p className="font-medium">Smart Constraints</p>
                  <p className="text-gray-600 text-xs">Design elements stay within printable areas</p>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="font-medium text-gray-900 mb-4">How It Works</h3>
            <div className="space-y-2 text-sm text-gray-600">
              <p>1. <strong>Select Product:</strong> Choose from 1,152+ Printify products</p>
              <p>2. <strong>Canvas Updates:</strong> Print areas and mockups load automatically</p>
              <p>3. <strong>Switch Surfaces:</strong> Design different sides of the product</p>
              <p>4. <strong>Add Elements:</strong> Images and text constrained to print areas</p>
              <p>5. <strong>Export Design:</strong> Generate high-quality mockups</p>
            </div>
          </Card>
        </div>
      </div>

      {/* Product Catalog Overlay */}
      <ProductCatalogOverlay
        isOpen={showCatalog}
        onClose={() => setShowCatalog(false)}
        onProductSelect={handleProductSelect}
        currentProductId={selectedProduct?.id}
      />
    </div>
  );
};

export default CanvasDemo;
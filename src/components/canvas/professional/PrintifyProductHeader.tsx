import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { logger } from '@/utils/logger';
import { 
  RotateCcw, 
  RotateCw, 
  Download, 
  Smartphone, 
  Loader2,
  ShoppingCart,
  Eye,
  DollarSign
} from 'lucide-react';

interface PrintifyProductHeaderProps {
  productId: string;
  currentView: 'front' | 'back' | 'sleeve-left' | 'sleeve-right';
  onViewChange: (view: 'front' | 'back' | 'sleeve-left' | 'sleeve-right') => void;
  onExport: () => void;
  isLoading: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

interface ProductData {
  id: string;
  title: string;
  basePrice: number;
  variants: Array<{
    id: string;
    title: string;
    options: {
      color: string;
      size: string;
    };
    price: number;
    isEnabled: boolean;
  }>;
  printAreas: Array<{
    position: string;
    width: number;
    height: number;
    dpi: number;
  }>;
}

export const PrintifyProductHeader: React.FC<PrintifyProductHeaderProps> = ({
  productId,
  currentView,
  onViewChange,
  onExport,
  isLoading,
  canUndo,
  canRedo,
  onUndo,
  onRedo
}) => {
  const [productData, setProductData] = useState<ProductData | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [pricing, setPricing] = useState({ base: 0, printing: 5, total: 0 });

  // Load product data from Printify API
  useEffect(() => {
    const loadProductData = async () => {
      try {
        setLoading(true);
        
        // TODO: Replace with actual Printify API call
        // For now, using mock data structure matching real Printify response
        const mockProductData: ProductData = {
          id: productId,
          title: 'Unisex Heavy Cotton Tee',
          basePrice: 12.50,
          variants: [
            {
              id: 'white-s',
              title: 'White / S',
              options: { color: 'White', size: 'S' },
              price: 12.50,
              isEnabled: true
            },
            {
              id: 'white-m',
              title: 'White / M', 
              options: { color: 'White', size: 'M' },
              price: 12.50,
              isEnabled: true
            },
            {
              id: 'white-l',
              title: 'White / L',
              options: { color: 'White', size: 'L' },
              price: 12.50,
              isEnabled: true
            },
            {
              id: 'black-s',
              title: 'Black / S',
              options: { color: 'Black', size: 'S' },
              price: 13.50,
              isEnabled: true
            },
            {
              id: 'black-m',
              title: 'Black / M',
              options: { color: 'Black', size: 'M' },
              price: 13.50,
              isEnabled: true
            },
            {
              id: 'black-l',
              title: 'Black / L',
              options: { color: 'Black', size: 'L' },
              price: 13.50,
              isEnabled: true
            }
          ],
          printAreas: [
            {
              position: 'front',
              width: 3600, // 12" at 300 DPI
              height: 4320, // 14.4" at 300 DPI
              dpi: 300
            },
            {
              position: 'back',
              width: 3600,
              height: 4320,
              dpi: 300
            }
          ]
        };

        setProductData(mockProductData);
        setSelectedVariant(mockProductData.variants[0]?.id || '');
        
        // Calculate initial pricing
        const basePrice = mockProductData.variants[0]?.price || 0;
        const printingCost = 5.00; // Standard printing cost
        setPricing({
          base: basePrice,
          printing: printingCost,
          total: basePrice + printingCost
        });
        
      } catch (error) {
        console.error('Failed to load product data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadProductData();
  }, [productId]);

  // Update pricing when variant changes
  useEffect(() => {
    if (productData && selectedVariant) {
      const variant = productData.variants.find(v => v.id === selectedVariant);
      if (variant) {
        const printingCost = 5.00;
        setPricing({
          base: variant.price,
          printing: printingCost,
          total: variant.price + printingCost
        });
      }
    }
  }, [selectedVariant, productData]);

  if (loading) {
    return (
      <Card className="border-b border-gray-200 rounded-none">
        <CardContent className="p-4">
          <div className="flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="ml-2">Loading product data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-b border-gray-200 rounded-none bg-white">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          {/* Product Info */}
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-lg font-semibold text-gray-900">
                {productData?.title || 'Custom T-Shirt'}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="secondary" className="text-xs">
                  {currentView.charAt(0).toUpperCase() + currentView.slice(1)}
                </Badge>
                <span className="text-sm text-gray-500">
                  Print Area: 12" × 14.4" (300 DPI)
                </span>
              </div>
            </div>

            <Separator orientation="vertical" className="h-8" />

            {/* Variant Selector */}
            <div className="flex items-center gap-3">
              <Select value={selectedVariant} onValueChange={setSelectedVariant}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select variant" />
                </SelectTrigger>
                <SelectContent>
                  {productData?.variants.map((variant) => (
                    <SelectItem key={variant.id} value={variant.id}>
                      {variant.title} - ${variant.price.toFixed(2)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Separator orientation="vertical" className="h-8" />

            {/* View Selector */}
            <div className="flex items-center gap-1">
              {['front', 'back'].map((view) => (
                <Button
                  key={view}
                  variant={currentView === view ? "default" : "outline"}
                  size="sm"
                  onClick={() => onViewChange(view as any)}
                  className="text-xs"
                >
                  {view.charAt(0).toUpperCase() + view.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          {/* Actions & Pricing */}
          <div className="flex items-center gap-4">
            {/* Live Pricing */}
            <div className="text-right">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <DollarSign className="h-4 w-4" />
                <span>Base: ${pricing.base.toFixed(2)}</span>
                <span>+</span>
                <span>Print: ${pricing.printing.toFixed(2)}</span>
              </div>
              <div className="text-lg font-semibold text-green-600">
                Total: ${pricing.total.toFixed(2)}
              </div>
            </div>

            <Separator orientation="vertical" className="h-8" />

            {/* Canvas Actions */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={onUndo}
                disabled={!canUndo}
                title="Undo"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={onRedo}
                disabled={!canRedo}
                title="Redo"
              >
                <RotateCw className="h-4 w-4" />
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={onExport}
                disabled={isLoading}
                title="Export Design"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
              </Button>

              <Button
                variant="default"
                size="sm"
                className="ml-2"
                onClick={() => {
                  // TODO: Navigate to checkout with current design
                  logger.info('Navigate to checkout');
                }}
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Buy Now
              </Button>
            </div>
          </div>
        </div>

        {/* Mobile Indicator */}
        <div className="lg:hidden mt-3 p-2 bg-blue-50 rounded-lg flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-blue-600" />
          <span className="text-sm text-blue-800">
            Mobile editing mode - Switch to desktop for full features
          </span>
        </div>
      </CardContent>
    </Card>
  );
};
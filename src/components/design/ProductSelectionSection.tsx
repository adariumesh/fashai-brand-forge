
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shirt, Star, ShoppingCart } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  colors: string[];
  sizes: string[];
  rating: number;
  description: string;
}

const FEATURED_PRODUCTS: Product[] = [
  {
    id: 'classic-tee',
    name: 'Classic Cotton T-Shirt',
    price: 24.99,
    image: '/api/placeholder/300/300',
    colors: ['White', 'Black', 'Navy', 'Gray', 'Red'],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    rating: 4.8,
    description: 'Premium 100% cotton, perfect for everyday wear'
  },
  {
    id: 'premium-tee',
    name: 'Premium Organic T-Shirt',
    price: 29.99,
    image: '/api/placeholder/300/300',
    colors: ['White', 'Black', 'Heather Gray', 'Natural'],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    rating: 4.9,
    description: 'Eco-friendly organic cotton with superior comfort'
  },
  {
    id: 'tank-top',
    name: 'Athletic Tank Top',
    price: 22.99,
    image: '/api/placeholder/300/300',
    colors: ['White', 'Black', 'Navy', 'Red', 'Blue'],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    rating: 4.7,
    description: 'Moisture-wicking fabric perfect for active lifestyles'
  }
];

interface ProductSelectionSectionProps {
  designUrl?: string;
  onProductSelected?: (product: Product, selectedColor: string, selectedSize: string) => void;
}

export const ProductSelectionSection = ({ designUrl, onProductSelected }: ProductSelectionSectionProps) => {
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');

  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product.id);
    setSelectedColor(product.colors[0] || '');
    setSelectedSize('M');
  };

  const handlePurchase = (product: Product) => {
    if (!selectedColor || !selectedSize) {
      return;
    }
    
    if (onProductSelected) {
      onProductSelected(product, selectedColor, selectedSize);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-2xl font-bold text-promptheos-charcoal mb-2">
          Choose Your Product
        </h3>
        <p className="text-promptheos-muted-blue">
          Select the perfect item for your custom design
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {FEATURED_PRODUCTS.map((product) => (
          <Card 
            key={product.id}
            className={`cursor-pointer transition-all hover:shadow-lg ${
              selectedProduct === product.id 
                ? 'ring-2 ring-promptheos-gold bg-promptheos-gold/5' 
                : ''
            }`}
            onClick={() => handleProductSelect(product)}
          >
            <CardHeader className="pb-4">
              <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden mb-4">
                {designUrl ? (
                  <div className="relative w-full h-full flex items-center justify-center bg-gray-200">
                    <Shirt className="w-16 h-16 text-gray-400" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <img 
                        src={designUrl} 
                        alt="Your design"
                        className="w-24 h-24 object-contain"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-200">
                    <Shirt className="w-16 h-16 text-gray-400" />
                  </div>
                )}
              </div>
              
              <CardTitle className="text-lg">{product.name}</CardTitle>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm font-medium">{product.rating}</span>
                </div>
                <Badge variant="outline" className="text-xs">
                  ${product.price}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <p className="text-sm text-gray-600">{product.description}</p>

              {selectedProduct === product.id && (
                <div className="space-y-4">
                  {/* Color Selection */}
                  <div>
                    <label className="text-sm font-medium block mb-2">Color</label>
                    <div className="flex gap-2 flex-wrap">
                      {product.colors.map((color) => (
                        <Button
                          key={color}
                          variant={selectedColor === color ? "default" : "outline"}
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedColor(color);
                          }}
                          className="text-xs"
                        >
                          {color}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Size Selection */}
                  <div>
                    <label className="text-sm font-medium block mb-2">Size</label>
                    <div className="flex gap-2 flex-wrap">
                      {product.sizes.map((size) => (
                        <Button
                          key={size}
                          variant={selectedSize === size ? "default" : "outline"}
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSize(size);
                          }}
                          className="text-xs min-w-[3rem]"
                        >
                          {size}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Purchase Button */}
                  <Button
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePurchase(product);
                    }}
                    className="w-full gold-gradient text-promptheos-charcoal font-semibold"
                    disabled={!selectedColor || !selectedSize}
                  >
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    Add to Cart - ${product.price}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

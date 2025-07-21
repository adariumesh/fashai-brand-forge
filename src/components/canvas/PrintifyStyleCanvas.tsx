
import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { 
  Download, 
  Upload,
  Palette,
  Monitor,
  Smartphone,
  Tablet
} from 'lucide-react';
import { printifyService } from '@/lib/printifyService';
import { PrintifyProduct } from '@/types/printify';
import { toast } from 'sonner';

interface PrintifyStyleCanvasProps {
  designImageUrl: string;
  onSave?: (canvasData: string) => void;
}

export const PrintifyStyleCanvas = ({ designImageUrl, onSave }: PrintifyStyleCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedProduct, setSelectedProduct] = useState<PrintifyProduct | null>(null);
  const [products, setProducts] = useState<PrintifyProduct[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [selectedSide, setSelectedSide] = useState('front');
  const [designPosition, setDesignPosition] = useState({ x: 0, y: 0 });
  const [designSize, setDesignSize] = useState({ width: 200, height: 200 });
  const [designRotation, setDesignRotation] = useState(0);
  const [canvasSize, setCanvasSize] = useState({ width: 400, height: 500 });
  const [previewMode, setPreviewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isLoading, setIsLoading] = useState(true);

  // Load products on mount
  useEffect(() => {
    const loadProducts = async () => {
      try {
        const productList = await printifyService.getProducts();
        setProducts(productList);
        if (productList.length > 0) {
          const defaultProduct = productList.find(p => p.title.toLowerCase().includes('t-shirt')) || productList[0];
          setSelectedProduct(defaultProduct || null);
        }
      } catch (error) {
        console.error('Failed to load products:', error);
        toast.error('Failed to load products');
      } finally {
        setIsLoading(false);
      }
    };

    loadProducts();
  }, []);

  // Update canvas when product or variant changes
  useEffect(() => {
    if (selectedProduct && selectedProduct.variants && selectedProduct.variants.length > 0) {
      setSelectedVariant(selectedProduct.variants[0]);
    }
  }, [selectedProduct]);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvasSize.width;
    canvas.height = canvasSize.height;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw product mockup background
    if (selectedProduct && selectedVariant) {
      const productImage = new Image();
      productImage.crossOrigin = 'anonymous';
      productImage.onload = () => {
        // Draw product background
        const scale = Math.min(canvas.width / productImage.width, canvas.height / productImage.height);
        const scaledWidth = productImage.width * scale;
        const scaledHeight = productImage.height * scale;
        const x = (canvas.width - scaledWidth) / 2;
        const y = (canvas.height - scaledHeight) / 2;
        
        ctx.drawImage(productImage, x, y, scaledWidth, scaledHeight);
        
        // Draw design overlay
        drawDesign(ctx);
      };
      
      // Use placeholder if no product image available
      productImage.src = selectedVariant?.image || 'https://via.placeholder.com/400x500/f0f0f0/cccccc?text=Product';
    } else {
      drawDesign(ctx);
    }
  }, [selectedProduct, selectedVariant, designPosition, designSize, designRotation, canvasSize, designImageUrl]);

  const drawDesign = (ctx: CanvasRenderingContext2D) => {
    if (!designImageUrl) return;

    const designImage = new Image();
    designImage.crossOrigin = 'anonymous';
    designImage.onload = () => {
      ctx.save();
      
      // Translate to design position
      ctx.translate(
        designPosition.x + designSize.width / 2, 
        designPosition.y + designSize.height / 2
      );
      
      // Apply rotation
      ctx.rotate((designRotation * Math.PI) / 180);
      
      // Draw design
      ctx.drawImage(
        designImage,
        -designSize.width / 2,
        -designSize.height / 2,
        designSize.width,
        designSize.height
      );
      
      ctx.restore();
    };
    
    designImage.src = designImageUrl;
  };

  const handleProductChange = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (product) {
      setSelectedProduct(product);
    }
  };

  const handleVariantChange = (variantId: string) => {
    if (selectedProduct && selectedProduct.variants) {
      const variant = selectedProduct.variants.find(v => v.id === variantId);
      setSelectedVariant(variant || null);
    }
  };

  const handleSizeChange = (values: number[]) => {
    const scale = values[0] / 100;
    setDesignSize(prev => ({
      width: 200 * scale,
      height: 200 * scale
    }));
  };

  const handleRotationChange = (values: number[]) => {
    setDesignRotation(values[0]);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const link = document.createElement('a');
      link.download = `printify-mockup-${Date.now()}.png`;
      link.href = canvas.toDataURL();
      link.click();
      
      toast.success('Mockup downloaded successfully!');
    } catch (error) {
      toast.error('Failed to download mockup');
    }
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const dataURL = canvas.toDataURL();
      onSave?.(dataURL);
      toast.success('Mockup saved successfully!');
    } catch (error) {
      toast.error('Failed to save mockup');
    }
  };

  const getPreviewSize = () => {
    switch (previewMode) {
      case 'mobile':
        return { width: 300, height: 400 };
      case 'tablet':
        return { width: 350, height: 450 };
      default:
        return { width: 400, height: 500 };
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-gray-50">
      {/* Left Sidebar - Controls */}
      <div className="w-80 bg-white border-r border-gray-200 p-4 overflow-y-auto">
        <div className="space-y-6">
          {/* Product Selection */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Product Selection</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Product</label>
                <Select value={selectedProduct?.id || ''} onValueChange={handleProductChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map(product => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedProduct && selectedProduct.variants && selectedProduct.variants.length > 0 && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Variant</label>
                  <Select value={selectedVariant?.id || ''} onValueChange={handleVariantChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a variant" />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedProduct.variants.map(variant => (
                        <SelectItem key={variant.id} value={variant.id}>
                          {variant.title} - ${variant.price}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Design Controls */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Design Controls</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Size</label>
                <Slider
                  value={[(designSize.width / 200) * 100]}
                  onValueChange={handleSizeChange}
                  min={50}
                  max={200}
                  step={5}
                  className="w-full"
                />
                <span className="text-xs text-gray-500">
                  {Math.round((designSize.width / 200) * 100)}%
                </span>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Rotation</label>
                <Slider
                  value={[designRotation]}
                  onValueChange={handleRotationChange}
                  min={-180}
                  max={180}
                  step={1}
                  className="w-full"
                />
                <span className="text-xs text-gray-500">
                  {designRotation}°
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Preview Mode */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Preview Mode</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={previewMode === 'desktop' ? 'default' : 'outline'}
                  onClick={() => setPreviewMode('desktop')}
                  className="flex-1"
                >
                  <Monitor className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant={previewMode === 'tablet' ? 'default' : 'outline'}
                  onClick={() => setPreviewMode('tablet')}
                  className="flex-1"
                >
                  <Tablet className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant={previewMode === 'mobile' ? 'default' : 'outline'}
                  onClick={() => setPreviewMode('mobile')}
                  className="flex-1"
                >
                  <Smartphone className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Toolbar */}
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h2 className="font-semibold">Printify Canvas</h2>
              {selectedProduct && (
                <Badge variant="outline">{selectedProduct.title}</Badge>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={handleSave}>
                <Upload className="w-4 h-4 mr-2" />
                Save
              </Button>
              <Button size="sm" onClick={handleDownload}>
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            </div>
          </div>
        </div>

        {/* Canvas Container */}
        <div className="flex-1 bg-gray-100 overflow-auto flex items-center justify-center p-8">
          <div 
            className="bg-white shadow-lg rounded-lg overflow-hidden"
            style={getPreviewSize()}
          >
            <canvas
              ref={canvasRef}
              className="block w-full h-full"
              style={{ maxWidth: '100%', height: 'auto' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};


import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ProductCatalog } from '@/components/catalog/ProductCatalog';
import { EnhancedBackgroundRemoval } from '@/components/ai/EnhancedBackgroundRemoval';
import { MultiModalResponse } from '@/lib/multiModalAI';
import { Sparkles, Package } from 'lucide-react';

interface Product {
  id: string;
  printify_id: number;
  title: string;
  description: string;
  base_price: number;
  images: Array<{ src: string; alt: string }>;
  variants: Array<{
    id: number;
    title: string;
    price: number;
    options: { size?: string; color?: string };
  }>;
  tags: string[];
}

interface ProductSelectionSectionProps {
  designResult: MultiModalResponse;
  selectedProduct: Product | null;
  onProductSelect: (product: Product) => void;
  onNewBrief: () => void;
  onCreateMockup: () => void;
  onDesignUpdated?: (newDesignUrl: string) => void;
}

export const ProductSelectionSection = ({
  designResult,
  selectedProduct,
  onProductSelect,
  onNewBrief,
  onCreateMockup,
  onDesignUpdated
}: ProductSelectionSectionProps) => {
  const [activeTab, setActiveTab] = useState('optimize');
  const [optimizedDesignUrl, setOptimizedDesignUrl] = useState<string | null>(null);
  
  const handleDesignOptimized = (processedImageUrl: string, metadata?: import("../ai/EnhancedBackgroundRemoval").ProcessingResult['metadata']) => {
    setOptimizedDesignUrl(processedImageUrl);
    if (onDesignUpdated) {
      onDesignUpdated(processedImageUrl);
    }
  };
  
  const currentDesignUrl = optimizedDesignUrl || designResult.asset_url;
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="text-center">
        <h2 className="text-4xl font-bold text-promptheos-charcoal mb-6">
          Multi-Modal Design Created! 🎨
        </h2>
        <Card className="marble-texture border-promptheos-gold/20 p-8">
          <div className="relative">
            <img 
              src={currentDesignUrl} 
              alt="Generated design"
              className="max-w-md mx-auto rounded-xl shadow-lg ring-2 ring-promptheos-gold/20"
            />
            {optimizedDesignUrl && (
              <div className="absolute top-2 right-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs font-medium">
                Print Optimized
              </div>
            )}
          </div>
        </Card>
      </div>
      
      <Card className="marble-texture border-promptheos-gold/20">
        <CardHeader>
          <CardTitle className="text-promptheos-charcoal">Design Analysis</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-semibold text-promptheos-charcoal mb-2">Original Vision:</h4>
            <p className="text-promptheos-muted-blue italic">"{designResult.original_prompt}"</p>
          </div>
          
          <div>
            <h4 className="font-semibold text-promptheos-charcoal mb-2">AI Enhanced Prompt:</h4>
            <p className="text-promptheos-muted-blue text-sm">"{designResult.enhanced_prompt}"</p>
          </div>
          
          {designResult.analysis.applied_styles.length > 0 && (
            <div>
              <h4 className="font-semibold text-promptheos-charcoal mb-2">Applied Styles:</h4>
              <div className="flex flex-wrap gap-2">
                {designResult.analysis.applied_styles.map(style => (
                  <span key={style} className="px-2 py-1 bg-promptheos-gold/20 text-promptheos-charcoal rounded text-sm">
                    {style}
                  </span>
                ))}
              </div>
            </div>
          )}
          
          {designResult.analysis.color_palette.length > 0 && (
            <div>
              <h4 className="font-semibold text-promptheos-charcoal mb-2">Color Palette:</h4>
              <div className="flex gap-2">
                {designResult.analysis.color_palette.map((color, index) => (
                  <div 
                    key={index}
                    className="w-8 h-8 rounded border border-promptheos-gold/20"
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Design Optimization and Product Selection */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="optimize" className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Optimize Design
          </TabsTrigger>
          <TabsTrigger value="products" className="flex items-center gap-2">
            <Package className="w-4 h-4" />
            Choose Product
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="optimize" className="space-y-6">
          <div className="text-center">
            <h3 className="text-2xl font-bold text-promptheos-charcoal mb-2">Optimize for Print Quality</h3>
            <p className="text-promptheos-muted-blue mb-6">
              Enhance your design with professional background removal and print optimization
            </p>
          </div>
          
          <EnhancedBackgroundRemoval
            imageUrl={designResult.asset_url}
            onProcessed={handleDesignOptimized}
            showAdvancedOptions={true}
          />
          
          <div className="text-center">
            <Button
              onClick={() => setActiveTab('products')}
              className="gold-gradient hover:gold-glow text-promptheos-charcoal px-8 py-3 font-semibold"
              disabled={!optimizedDesignUrl}
            >
              Continue to Products
            </Button>
          </div>
        </TabsContent>
        
        <TabsContent value="products" className="space-y-6">
          <div className="text-center">
            <h3 className="text-2xl font-bold text-promptheos-charcoal mb-6">Choose Your Product</h3>
          </div>
          
          <ProductCatalog 
            onProductSelect={onProductSelect}
            selectedProduct={selectedProduct}
          />
          
          <div className="flex gap-6 justify-center">
            <Button 
              onClick={onNewBrief}
              variant="outline"
              size="lg"
              className="border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10 px-8 py-3"
            >
              New Creative Brief
            </Button>
            {selectedProduct && (
              <Button 
                onClick={onCreateMockup}
                size="lg"
                className="gold-gradient hover:gold-glow text-promptheos-charcoal px-8 py-3 font-semibold"
              >
                Create Mockup
              </Button>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
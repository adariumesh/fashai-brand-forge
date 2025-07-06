import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MockupGenerator } from '@/components/mockup/MockupGenerator';
import { MultiModalResponse } from '@/lib/multiModalAI';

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

interface MockupSectionProps {
  designResult: MultiModalResponse;
  selectedProduct: Product;
  mockupUrl: string;
  onMockupGenerated: (url: string) => void;
  onBackToDesign: () => void;
  onProceedToOrder: () => void;
}

export const MockupSection = ({
  designResult,
  selectedProduct,
  mockupUrl,
  onMockupGenerated,
  onBackToDesign,
  onProceedToOrder
}: MockupSectionProps) => {
  return (
    <div className="max-w-6xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-4xl font-bold text-promptheos-charcoal mb-4">Create Product Mockup</h2>
        <p className="text-xl text-promptheos-muted-blue">See your design on the selected product</p>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="marble-texture border-promptheos-gold/20">
          <CardHeader>
            <CardTitle className="text-promptheos-charcoal">Your Design</CardTitle>
          </CardHeader>
          <CardContent>
            <img 
              src={designResult.asset_url} 
              alt="Generated design"
              className="w-full max-w-sm mx-auto rounded-lg shadow-lg"
            />
            <div className="mt-4 text-center">
              <p className="text-sm text-promptheos-muted-blue italic">
                "{designResult.original_prompt}"
              </p>
            </div>
          </CardContent>
        </Card>

        <MockupGenerator
          designUrl={designResult.asset_url}
          productImage={selectedProduct.images[0]?.src || 'https://via.placeholder.com/400x400?text=Product'}
          productTitle={selectedProduct.title}
          onMockupGenerated={onMockupGenerated}
        />
      </div>

      <div className="mt-8 text-center">
        <div className="flex gap-4 justify-center">
          <Button 
            onClick={onBackToDesign}
            variant="outline"
            size="lg"
            className="border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10"
          >
            Back to Design
          </Button>
          {mockupUrl && (
            <Button 
              onClick={onProceedToOrder}
              size="lg"
              className="gold-gradient hover:gold-glow text-promptheos-charcoal px-8 py-3 font-semibold"
            >
              Proceed to Order
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
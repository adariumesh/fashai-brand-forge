
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

interface MockupResult {
  placement: string;
  mockupUrl: string;
  productView: string;
  printifyProductId: string;
  printifyPlacementId: string;
  variants: Array<{
    id: string;
    title: string;
    price: number;
    mockupUrl: string;
  }>;
  processing_info: {
    service_used: string;
    processing_time: number;
    cost: number;
  };
}

interface ProductPreviewProps {
  mockups: MockupResult[];
  loading: boolean;
  selectedPlacements: string[];
}

export const ProductPreview = ({ mockups, loading, selectedPlacements }: ProductPreviewProps) => {
  if (loading) {
    return (
      <Card className="bg-slate-800/50 border-purple-800/30 mb-8">
        <CardContent className="p-12 text-center">
          <div className="relative mb-8">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-full blur-3xl"></div>
            <div className="relative bg-slate-900/50 rounded-full p-6 w-24 h-24 mx-auto flex items-center justify-center">
              <Loader2 className="h-12 w-12 text-purple-400 animate-spin" />
            </div>
          </div>
          
          <h3 className="text-xl font-bold text-white mb-2">
            Generating Product Mockups
          </h3>
          <p className="text-gray-300">
            Creating realistic previews of your design...
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-slate-800/50 border-purple-800/30 mb-8">
      <CardHeader>
        <CardTitle className="text-white">Product Preview</CardTitle>
      </CardHeader>
      
      <CardContent>
        {mockups.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {mockups.map((mockup, index) => (
              <div key={index} className="text-center">
                <div className="bg-white rounded-lg p-6 mb-4">
                  <img
                    src={mockup.mockupUrl}
                    alt={`${mockup.placement} placement`}
                    className="w-full max-w-64 mx-auto object-contain"
                  />
                </div>
                <div className="space-y-2">
                  <h4 className="text-white font-semibold capitalize">
                    {mockup.placement} Placement
                  </h4>
                  <p className="text-gray-400 text-sm">
                    {mockup.productView} view
                  </p>
                  {mockup.processing_info.service_used === 'printify' && (
                    <div className="text-green-400 text-xs">
                      ✅ Printify Ready • {mockup.variants.length} variants
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-400">
              Select placement options above to see your design on products
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

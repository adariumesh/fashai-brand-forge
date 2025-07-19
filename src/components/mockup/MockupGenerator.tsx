import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Download, Share2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { logger } from '@/utils/logger';

interface MockupGeneratorProps {
  designUrl: string;
  productImage: string;
  productTitle: string;
  onMockupGenerated: (mockupUrl: string) => void;
}

export const MockupGenerator: React.FC<MockupGeneratorProps> = ({
  designUrl,
  productImage,
  productTitle,
  onMockupGenerated
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [mockupUrl, setMockupUrl] = useState<string | null>(null);
  const { toast } = useToast();

  const generateMockup = async () => {
    setIsGenerating(true);
    
    try {
      // Simulate mockup generation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // For now, use the product image as mockup
      const generatedMockupUrl = productImage;
      
      setMockupUrl(generatedMockupUrl);
      onMockupGenerated(generatedMockupUrl);
      
      toast({
        title: "Mockup Generated! 🎉",
        description: "Your product mockup is ready to share.",
      });
    } catch (error) {
      logger.error('Mockup generation failed', { error, designUrl, productImage });
      toast({
        title: "Generation Failed",
        description: "Could not generate mockup. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card className="marble-texture border-promptheos-gold/20">
      <CardHeader>
        <CardTitle className="text-promptheos-charcoal">Product Mockup</CardTitle>
      </CardHeader>
      <CardContent className="relative">
        {isGenerating ? (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-50/80 rounded-lg">
            <div className="text-center">
              <Loader2 className="animate-spin h-10 w-10 text-promptheos-gold mx-auto mb-4" />
              <p className="text-promptheos-muted-blue">Generating Mockup...</p>
            </div>
          </div>
        ) : mockupUrl ? (
          <img 
            src={mockupUrl} 
            alt="Product mockup"
            className="w-full max-w-sm mx-auto rounded-lg shadow-lg"
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-64 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
            <p className="text-promptheos-muted-blue">No mockup generated yet</p>
          </div>
        )}
        
        <div className="mt-4 text-center">
          <Button 
            onClick={generateMockup}
            disabled={isGenerating}
            className="gold-gradient hover:gold-glow text-promptheos-charcoal px-6 py-3 font-semibold"
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                Generate Mockup
                <Share2 className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

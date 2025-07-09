
import { useRef, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Download, RotateCw } from 'lucide-react';

interface MockupGeneratorProps {
  designUrl: string;
  productImage: string;
  productTitle: string;
  onMockupGenerated?: (mockupUrl: string) => void;
}

export const MockupGenerator = ({
  designUrl,
  productImage,
  productTitle,
  onMockupGenerated
}: MockupGeneratorProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mockupUrl, setMockupUrl] = useState<string>('');
  const [designScale, setDesignScale] = useState([70]);
  const [designRotation, setDesignRotation] = useState([0]);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    generateMockup();
  }, [designUrl, productImage, designScale, designRotation, generateMockup]);

  const generateMockup = async () => {
    if (!canvasRef.current || !designUrl || !productImage) return;
    
    setGenerating(true);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      // Set canvas size
      canvas.width = 600;
      canvas.height = 600;

      // Load product image
      const productImg = new Image();
      productImg.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        productImg.onload = resolve;
        productImg.onerror = reject;
        productImg.src = productImage;
      });

      // Draw product image
      ctx.drawImage(productImg, 0, 0, canvas.width, canvas.height);

      // Load design image
      const designImg = new Image();
      designImg.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        designImg.onload = resolve;
        designImg.onerror = reject;
        designImg.src = designUrl;
      });

      // Calculate design placement (center of t-shirt chest area)
      const designSize = Math.min(canvas.width, canvas.height) * (designScale[0] / 100);
      const designX = canvas.width * 0.5;
      const designY = canvas.height * 0.35; // Chest area

      // Save context for rotation
      ctx.save();
      ctx.translate(designX, designY);
      ctx.rotate((designRotation[0] * Math.PI) / 180);

      // Draw design with transparency blend
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.9;
      ctx.drawImage(
        designImg,
        -designSize / 2,
        -designSize / 2,
        designSize,
        designSize
      );

      // Restore context
      ctx.restore();

      // Generate mockup URL
      const mockupDataUrl = canvas.toDataURL('image/jpeg', 0.9);
      setMockupUrl(mockupDataUrl);
      onMockupGenerated?.(mockupDataUrl);

    } catch (error) {
      console.error('Error generating mockup:', error);
    } finally {
      setGenerating(false);
    }
  };

  const downloadMockup = () => {
    if (!mockupUrl) return;
    
    const link = document.createElement('a');
    link.download = `${productTitle}-mockup.jpg`;
    link.href = mockupUrl;
    link.click();
  };

  return (
    <Card className="marble-texture border-promptheos-gold/20">
      <CardHeader>
        <CardTitle className="text-promptheos-charcoal flex items-center gap-2">
          Product Mockup
          {generating && <div className="animate-spin h-4 w-4 border-2 border-promptheos-gold border-t-transparent rounded-full" />}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="aspect-square bg-white rounded-lg overflow-hidden shadow-lg">
          <canvas
            ref={canvasRef}
            className="w-full h-full object-contain"
            style={{ display: 'block' }}
          />
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-promptheos-charcoal">
                Design Size
              </label>
              <Badge variant="outline">{designScale[0]}%</Badge>
            </div>
            <Slider
              value={designScale}
              onValueChange={setDesignScale}
              min={30}
              max={100}
              step={5}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-promptheos-charcoal">
                Rotation
              </label>
              <Badge variant="outline">{designRotation[0]}°</Badge>
            </div>
            <Slider
              value={designRotation}
              onValueChange={setDesignRotation}
              min={-45}
              max={45}
              step={5}
              className="w-full"
            />
          </div>

          <div className="flex gap-2">
            <Button
              onClick={generateMockup}
              disabled={generating}
              size="sm"
              variant="outline"
              className="flex-1"
            >
              <RotateCw className="w-4 h-4 mr-2" />
              Regenerate
            </Button>
            <Button
              onClick={downloadMockup}
              disabled={!mockupUrl}
              size="sm"
              className="flex-1 gold-gradient text-promptheos-charcoal"
            >
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

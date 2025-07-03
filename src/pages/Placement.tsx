import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Eye, Move, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import { Slider } from '@/components/ui/slider';

interface PrintifyProduct {
  id: number;
  title: string;
  description: string;
  base_price: number;
  image_url: string;
  print_areas: string[];
  variants: Array<{
    id: number;
    title: string;
    price: number;
    options: {
      color?: string;
      size?: string;
      [key: string]: unknown;
    };
  }>;
}

interface PlacementConfig {
  print_area: string;
  position_x: number;
  position_y: number;
  scale: number;
  rotation: number;
}

const Placement = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPrintArea, setSelectedPrintArea] = useState<string>('front');
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [placementConfig, setPlacementConfig] = useState<PlacementConfig>({
    print_area: 'front',
    position_x: 50,
    position_y: 50,
    scale: 100,
    rotation: 0
  });

  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const { designId, assetUrl, prompt, selectedProduct } = location.state || {};

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
      if (!session?.user) {
        navigate('/auth');
      }
    });
  }, [navigate]);

  useEffect(() => {
    if (!designId || !assetUrl || !selectedProduct) {
      navigate('/catalog');
    } else {
      setSelectedVariant(selectedProduct.variants[0]);
      setSelectedPrintArea(selectedProduct.print_areas[0] || 'front');
    }
  }, [designId, assetUrl, selectedProduct, navigate]);

  const handlePlacementChange = (key: keyof PlacementConfig, value: number) => {
    setPlacementConfig(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handlePrintAreaChange = (printArea: string) => {
    setSelectedPrintArea(printArea);
    setPlacementConfig(prev => ({
      ...prev,
      print_area: printArea
    }));
  };

  const handleGenerateMockup = () => {
    if (!selectedVariant) return;

    navigate('/mockup', {
      state: {
        designId,
        assetUrl,
        prompt,
        selectedProduct,
        selectedVariant,
        placementConfig
      }
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen marble-gradient divine-pattern flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-4 border-b-4 border-yellow-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen marble-texture divine-pattern">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-4 mb-8">
            <Button
              variant="outline"
              onClick={() => navigate(-1)}
              className="border-promptheos-gold/30"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-4xl font-bold text-promptheos-charcoal">
                Configure Placement
              </h1>
              <p className="text-xl text-promptheos-muted-blue">
                Position and size your design on the product
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Product Preview */}
            <Card className="marble-texture border-promptheos-gold/20">
              <CardHeader>
                <CardTitle className="text-promptheos-charcoal">Product Preview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="aspect-square bg-white rounded-lg relative overflow-hidden divine-shadow">
                    {/* Product base image */}
                    <img 
                      src={selectedProduct?.image_url} 
                      alt={selectedProduct?.title}
                      className="w-full h-full object-contain"
                    />
                    
                    {/* Design overlay with positioning */}
                    <div 
                      className="absolute"
                      style={{
                        left: `${placementConfig.position_x}%`,
                        top: `${placementConfig.position_y}%`,
                        transform: `translate(-50%, -50%) scale(${placementConfig.scale / 100}) rotate(${placementConfig.rotation}deg)`,
                        width: '120px',
                        height: '120px',
                        border: '2px dashed #D4AF37',
                        borderRadius: '4px',
                        backgroundImage: `url(${assetUrl})`,
                        backgroundSize: 'contain',
                        backgroundRepeat: 'no-repeat',
                        backgroundPosition: 'center'
                      }}
                    />
                  </div>

                  <div className="text-center">
                    <h3 className="font-semibold text-promptheos-charcoal">
                      {selectedProduct?.title}
                    </h3>
                    <p className="text-sm text-promptheos-muted-blue">
                      Print Area: {selectedPrintArea}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Controls */}
            <div className="space-y-6">
              {/* Print Area Selection */}
              <Card className="marble-texture border-promptheos-gold/20">
                <CardHeader>
                  <CardTitle className="text-promptheos-charcoal">Print Location</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Select value={selectedPrintArea} onValueChange={handlePrintAreaChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedProduct?.print_areas.map((area: string) => (
                        <SelectItem key={area} value={area}>
                          {area.charAt(0).toUpperCase() + area.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className="grid grid-cols-2 gap-2">
                    {selectedProduct?.print_areas.map((area: string) => (
                      <Button
                        key={area}
                        variant={selectedPrintArea === area ? "default" : "outline"}
                        size="sm"
                        onClick={() => handlePrintAreaChange(area)}
                        className="capitalize"
                      >
                        {area}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Product Variant */}
              <Card className="marble-texture border-promptheos-gold/20">
                <CardHeader>
                  <CardTitle className="text-promptheos-charcoal">Product Variant</CardTitle>
                </CardHeader>
                <CardContent>
                  <Select 
                    value={selectedVariant?.id?.toString()} 
                    onValueChange={(value) => {
                      const variant = selectedProduct?.variants.find((v: any) => v.id.toString() === value);
                      setSelectedVariant(variant);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedProduct?.variants.map((variant: any) => (
                        <SelectItem key={variant.id} value={variant.id.toString()}>
                          {variant.title} - ${variant.price}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </CardContent>
              </Card>

              {/* Position Controls */}
              <Card className="marble-texture border-promptheos-gold/20">
                <CardHeader>
                  <CardTitle className="text-promptheos-charcoal flex items-center gap-2">
                    <Move className="w-5 h-5" />
                    Position & Size
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <label className="text-sm font-medium text-promptheos-charcoal mb-2 block">
                      Horizontal Position: {placementConfig.position_x}%
                    </label>
                    <Slider
                      value={[placementConfig.position_x]}
                      onValueChange={([value]) => handlePlacementChange('position_x', value)}
                      max={100}
                      step={1}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-promptheos-charcoal mb-2 block">
                      Vertical Position: {placementConfig.position_y}%
                    </label>
                    <Slider
                      value={[placementConfig.position_y]}
                      onValueChange={([value]) => handlePlacementChange('position_y', value)}
                      max={100}
                      step={1}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-promptheos-charcoal mb-2 block">
                      Size: {placementConfig.scale}%
                    </label>
                    <Slider
                      value={[placementConfig.scale]}
                      onValueChange={([value]) => handlePlacementChange('scale', value)}
                      min={25}
                      max={200}
                      step={5}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-promptheos-charcoal mb-2 block">
                      Rotation: {placementConfig.rotation}°
                    </label>
                    <Slider
                      value={[placementConfig.rotation]}
                      onValueChange={([value]) => handlePlacementChange('rotation', value)}
                      min={-45}
                      max={45}
                      step={1}
                      className="w-full"
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPlacementConfig({
                        print_area: selectedPrintArea,
                        position_x: 50,
                        position_y: 50,
                        scale: 100,
                        rotation: 0
                      })}
                      className="flex-1"
                    >
                      Reset
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Generate Mockup */}
              <Card className="marble-texture border-promptheos-gold/20">
                <CardContent className="pt-6">
                  <Button
                    onClick={handleGenerateMockup}
                    disabled={!selectedVariant}
                    size="lg"
                    className="w-full gold-gradient text-promptheos-charcoal font-semibold py-4"
                  >
                    <Eye className="w-5 h-5 mr-2" />
                    Generate Product Mockup
                  </Button>
                  
                  <p className="text-sm text-promptheos-muted-blue text-center mt-3">
                    Create a realistic preview of your design on the selected product
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Placement;
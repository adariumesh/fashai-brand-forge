
import React, { useState, useRef, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { 
  RotateCw, 
  ZoomIn, 
  ZoomOut,
  Download,
  Layers
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { PrintifyProduct, PrintifyVariant } from '@/types/printify';
import { useCanvas } from '@/contexts/CanvasContext';

interface PrintifyStyleCanvasProps {
  selectedProduct?: PrintifyProduct;
}

export const PrintifyStyleCanvas = ({ selectedProduct }: PrintifyStyleCanvasProps) => {
  // CRITICAL FIX: Get all data from context instead of props
  const { currentDesign, triggerDesignChange, triggerExport, triggerBack, isLoading, setIsLoading, setError } = useCanvas();
  
  // Provide fallback if no design is available
  const design = currentDesign || {
    imageUrl: '',
    prompt: 'No design available',
    enhancedPrompt: 'No design available'
  };
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [designPosition, setDesignPosition] = useState({ x: 0, y: 0 });
  const [designSize, setDesignSize] = useState(200);
  const [rotation, setRotation] = useState(0);
  const [canvasSize] = useState({ width: 400, height: 500 });
  const [selectedVariant, setSelectedVariant] = useState<PrintifyVariant | null>(null);
  
  // Enhanced state management
  const [designScale, setDesignScale] = useState(1);

  // Get product variants
  const productVariants = selectedProduct?.variants || [];

  // Canvas drawing effect
  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw product mockup background (simplified)
    ctx.fillStyle = selectedVariant?.title?.includes('Black') ? '#1a1a1a' : '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw design image
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.save();
      
      // Apply transformations
      const centerX = canvas.width / 2 + designPosition.x;
      const centerY = canvas.height / 2 + designPosition.y;
      
      ctx.translate(centerX, centerY);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(designScale, designScale);
      
      // Draw the design
      const scaledSize = designSize * designScale;
      ctx.drawImage(img, -scaledSize / 2, -scaledSize / 2, scaledSize, scaledSize);
      
      ctx.restore();
    };
    img.src = design.imageUrl;
  }, [design.imageUrl, designPosition, designSize, rotation, designScale, selectedVariant]);

  // Handle variant selection
  const handleVariantSelect = (variant: PrintifyVariant) => {
    setSelectedVariant(variant);
  };

  // Handle design property changes
  const handleSizeChange = (value: number[]) => {
    if (value[0] !== undefined) {
      setDesignSize(value[0]);
    }
  };

  const handleRotationChange = (value: number[]) => {
    if (value[0] !== undefined) {
      setRotation(value[0]);
    }
  };

  const handleScaleChange = (value: number[]) => {
    if (value[0] !== undefined) {
      setDesignScale(value[0]);
    }
  };

  // Export design function
  const handleExportDesign = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      setIsLoading(true);
      const exportedUrl = canvas.toDataURL();
      
      if (triggerExport) {
        triggerExport(exportedUrl);
        toast.success('Design exported successfully!');
      } else {
        toast.success('Design exported successfully!');
      }
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export design');
    } finally {
      setIsLoading(false);
    }
  };

  // Save design function
  const handleSaveDesign = async () => {
    if (!selectedProduct || !selectedVariant) {
      toast.error('Please select a product variant');
      return;
    }

    setIsLoading(true);
    
    try {
      // Get current user
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('User must be authenticated to save designs');
      }

      const designData = {
        product_id: selectedProduct.id,
        variant_id: selectedVariant.id,
        design_url: design.imageUrl,
        position: designPosition,
        size: designSize,
        rotation,
        scale: designScale,
        prompt: design.prompt,
        enhanced_prompt: design.enhancedPrompt
      };

      // Save via callback or direct save
      if (triggerDesignChange) {
        triggerDesignChange(JSON.stringify(designData));
      } else {
        // Direct save to Supabase
        const { error } = await supabase
          .from('designs')
          .insert({
            user_id: user.id,
            prompt: design.prompt,
            asset_url: design.imageUrl,
            design_metadata: {
              enhanced_prompt: design.enhancedPrompt,
              canvas_settings: designData
            }
          });

        if (error) throw error;
        toast.success('Design saved successfully!');
      }
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Failed to save design');
    } finally {
      setIsLoading(false);
    }
  };

  // Download canvas as image
  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const link = document.createElement('a');
    link.download = `design-${Date.now()}.png`;
    link.href = canvas.toDataURL();
    link.click();
  };

  // Use effect to draw canvas when dependencies change
  React.useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  return (
    <div className="grid md:grid-cols-2 gap-6">
      {/* Canvas Area */}
      <Card className="p-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Design Preview</h3>
            {onBack && (
              <Button onClick={onBack} variant="outline" size="sm">
                Back
              </Button>
            )}
          </div>
          
          <div className="flex justify-center">
            <div className="relative border rounded-lg overflow-hidden bg-gray-50">
              <canvas
                ref={canvasRef}
                width={canvasSize.width}
                height={canvasSize.height}
                className="max-w-full h-auto"
                style={{ 
                  backgroundColor: selectedVariant?.title?.includes('Black') ? '#1a1a1a' : '#ffffff'
                }}
              />
              
              {/* Design overlay for positioning */}
              <div 
                className="absolute border-2 border-blue-500 border-dashed pointer-events-none"
                style={{
                  left: `${50 + (designPosition.x / canvasSize.width) * 100}%`,
                  top: `${50 + (designPosition.y / canvasSize.height) * 100}%`,
                  width: `${(designSize / canvasSize.width) * 100}%`,
                  height: `${(designSize / canvasSize.height) * 100}%`,
                  transform: `translate(-50%, -50%) rotate(${rotation}deg) scale(${designScale})`,
                }}
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 justify-center">
            <Button
              onClick={handleDownload}
              variant="outline"
              size="sm"
            >
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
            
            <Button
              onClick={handleSaveDesign}
              disabled={isLoading}
              size="sm"
            >
              {isLoading ? 'Saving...' : 'Save Design'}
            </Button>

            {onExport && (
              <Button
                onClick={handleExportDesign}
                disabled={isLoading}
                size="sm"
                className="gold-gradient text-promptheos-charcoal"
              >
                {isLoading ? 'Exporting...' : 'Export'}
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Controls Panel */}
      <Card className="p-6">
        <div className="space-y-6">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Layers className="w-5 h-5" />
            Design Controls
          </h3>

          {/* Product Variant Selection */}
          {productVariants.length > 0 && (
            <div className="space-y-3">
              <label className="text-sm font-medium">Product Variant</label>
              <div className="grid grid-cols-2 gap-2">
                {productVariants.map((variant: PrintifyVariant) => (
                  <Button
                    key={variant.id}
                    variant={selectedVariant?.id === variant.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleVariantSelect(variant)}
                    className="text-xs"
                  >
                    {variant.title}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Size Control */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <ZoomIn className="w-4 h-4" />
              Size: {designSize}px
            </label>
            <Slider
              value={[designSize]}
              onValueChange={handleSizeChange}
              min={50}
              max={300}
              step={10}
              className="w-full"
            />
          </div>

          {/* Rotation Control */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <RotateCw className="w-4 h-4" />
              Rotation: {rotation}°
            </label>
            <Slider
              value={[rotation]}
              onValueChange={handleRotationChange}
              min={-180}
              max={180}
              step={5}
              className="w-full"
            />
          </div>

          {/* Scale Control */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <ZoomOut className="w-4 h-4" />
              Scale: {(designScale * 100).toFixed(0)}%
            </label>
            <Slider
              value={[designScale]}
              onValueChange={handleScaleChange}
              min={0.5}
              max={2}
              step={0.1}
              className="w-full"
            />
          </div>

          {/* Position Controls */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">X Position</label>
              <Slider
                value={[designPosition.x]}
                onValueChange={(value) => setDesignPosition(prev => ({ ...prev, x: value[0] || 0 }))}
                min={-100}
                max={100}
                step={5}
                className="w-full"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Y Position</label>
              <Slider
                value={[designPosition.y]}
                onValueChange={(value) => setDesignPosition(prev => ({ ...prev, y: value[0] || 0 }))}
                min={-100}
                max={100}
                step={5}
                className="w-full"
              />
            </div>
          </div>

          {/* Design Info */}
          <div className="bg-gray-50 p-3 rounded-lg">
            <h4 className="text-sm font-medium mb-2">Design Details</h4>
            <p className="text-xs text-gray-600 mb-1">
              <strong>Prompt:</strong> {design.prompt}
            </p>
            {design.enhancedPrompt && (
              <p className="text-xs text-gray-600">
                <strong>Enhanced:</strong> {design.enhancedPrompt.substring(0, 100)}...
              </p>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Image, 
  Download, 
  CheckCircle, 
  AlertCircle, 
  Settings, 
  Zap,
  Info,
  Sparkles
} from 'lucide-react';

interface EnhancedBackgroundRemovalProps {
  imageUrl: string;
  onProcessed?: (processedImageUrl: string, metadata?: ProcessingResult['metadata']) => void;
  showAdvancedOptions?: boolean;
}

interface ProcessingOptions {
  optimizeForPrint: boolean;
  enhanceEdges: boolean;
  cropToContent: boolean;
  minDPI: number;
  validateFirst: boolean;
}

interface ValidationResult { 
  isValid: boolean; 
  issues: string[]; 
  recommendations: string[]; 
}

interface ProcessingResult {
  processedImageUrl: string;
  service: string;
  processingTime: number;
  totalTime: number;
  cost: number;
  printQuality: {
    dpi: number;
    dimensions: { width: number; height: number };
    transparencyQuality: 'excellent' | 'good' | 'fair' | 'poor';
    edgeSharpness: 'excellent' | 'good' | 'fair' | 'poor';
    printReady: boolean;
  };
  metadata: {
    originalDimensions: { width: number; height: number };
    processedDimensions: { width: number; height: number };
    compressionRatio: number;
    alphaChannelIntegrity: number;
  };
}

interface SupabaseResponse {
  success: boolean;
  error?: string;
  result?: ProcessingResult;
  validation?: ValidationResult;
}

export const EnhancedBackgroundRemoval: React.FC<EnhancedBackgroundRemovalProps> = ({
  imageUrl,
  onProcessed,
  showAdvancedOptions = false
}) => {
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<ProcessingResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [options, setOptions] = useState<ProcessingOptions>({
    optimizeForPrint: true,
    enhanceEdges: true,
    cropToContent: false,
    minDPI: 300,
    validateFirst: true
  });

  const { toast } = useToast();

  const handleProcessing = async () => {
    if (!imageUrl) {
      toast({
        title: "Error",
        description: "No image URL provided",
        variant: "destructive"
      });
      return;
    }

    setProcessing(true);
    setProgress(0);
    setResult(null);
    setValidationResult(null);

    try {
      // Check if we're in a preview environment
      const isPreview = typeof window !== 'undefined' && (
        window.location.hostname.includes('lovable') || 
        window.location.hostname.includes('preview') ||
        window.location.hostname.includes('staging')
      );

      if (isPreview) {
        // Simulate processing in preview mode
        const progressInterval = setInterval(() => {
          setProgress(prev => Math.min(prev + 20, 90));
        }, 200);

        await new Promise(resolve => setTimeout(resolve, 2000));
        clearInterval(progressInterval);
        setProgress(100);

        // Mock successful result for preview
        const mockResult: ProcessingResult = {
          processedImageUrl: imageUrl, // Return original image in preview
          service: 'Preview Mode',
          processingTime: 1500,
          totalTime: 2000,
          cost: 0,
          printQuality: {
            dpi: 300,
            dimensions: { width: 1024, height: 1024 },
            transparencyQuality: 'excellent',
            edgeSharpness: 'excellent',
            printReady: true
          },
          metadata: {
            originalDimensions: { width: 1024, height: 1024 },
            processedDimensions: { width: 1024, height: 1024 },
            compressionRatio: 1.0,
            alphaChannelIntegrity: 100
          }
        };

        setResult(mockResult);
        setValidationResult({ isValid: true, issues: [], recommendations: [] });

        if (onProcessed) {
          onProcessed(mockResult.processedImageUrl, mockResult.metadata);
        }

        toast({
          title: "Preview Mode",
          description: "Background removal simulated for preview environment",
        });

        return;
      }

      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 90));
      }, 500);

      const { data, error } = await supabase.functions.invoke('enhanced-background-removal', {
        body: {
          imageUrl,
          ...options
        }
      });

      clearInterval(progressInterval);
      setProgress(100);

      if (error) {
        throw error;
      }

      // Type-safe response handling
      const response = data as SupabaseResponse;
      
      if (!response?.success) {
        throw new Error(response?.error || 'Background removal failed');
      }

      if (response.result) {
        setResult(response.result);
      }
      
      if (response.validation) {
        setValidationResult(response.validation);
      }

      // Call parent callback with type safety
      if (onProcessed && response.result) {
        onProcessed(response.result.processedImageUrl, response.result.metadata);
      }

      toast({
        title: "Success!",
        description: `Background removed using ${response.result?.service || 'AI service'} in ${response.result?.totalTime || 0}ms`,
      });

    } catch (error: unknown) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Background removal failed:', error);
      }
      
      let errorMessage = "Please try again or contact support";
      
      // Handle specific error types
      if (error instanceof Error) {
        if (error.message.includes('API key not configured')) {
          errorMessage = "Background removal service is not configured. Please check your API keys.";
        } else if (error.message.includes('Failed to download image')) {
          errorMessage = "Unable to process the image. Please check the image URL and try again.";
        } else if (error.message.includes('All background removal services failed')) {
          errorMessage = "All background removal services are currently unavailable. Please try again later.";
        } else if (error.message.includes('Invalid image URL')) {
          errorMessage = "Invalid image format. Please use a valid image file.";
        } else {
          errorMessage = error.message;
        }
      } else if (typeof error === 'object' && error !== null && 'message' in error) {
        errorMessage = String(error.message);
      }
      
      toast({
        title: "Background Removal Failed",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setProcessing(false);
    }
  };

  const getQualityColor = (quality: string) => {
    switch (quality) {
      case 'excellent': return 'bg-green-100 text-green-800';
      case 'good': return 'bg-blue-100 text-blue-800';
      case 'fair': return 'bg-yellow-100 text-yellow-800';
      case 'poor': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const downloadProcessedImage = () => {
    if (!result?.processedImageUrl) return;

    const link = document.createElement('a');
    link.href = result.processedImageUrl;
    link.download = `processed-design-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-600" />
          Enhanced Background Removal
        </CardTitle>
        <p className="text-sm text-gray-600">
          Professional background removal optimized for print quality
        </p>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Image Preview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="text-center">
            <Label className="text-sm font-medium">Original</Label>
            <div className="mt-2 border rounded-lg overflow-hidden bg-gray-50">
              <img 
                src={imageUrl} 
                alt="Original" 
                className="w-full h-48 object-contain"
              />
            </div>
          </div>

          <div className="text-center">
            <Label className="text-sm font-medium">Processed</Label>
            <div className="mt-2 border rounded-lg overflow-hidden bg-gray-50">
              {result?.processedImageUrl ? (
                <img 
                  src={result.processedImageUrl} 
                  alt="Processed" 
                  className="w-full h-48 object-contain"
                />
              ) : (
                <div className="w-full h-48 flex items-center justify-center text-gray-400">
                  <Image className="w-12 h-12" />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Advanced Options */}
        {showAdvancedOptions && (
          <Card className="border-dashed">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4" />
                <Label className="text-sm font-medium">Processing Options</Label>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="optimize-print" className="text-sm">Optimize for Print</Label>
                  <Switch
                    id="optimize-print"
                    checked={options.optimizeForPrint}
                    onCheckedChange={(checked) => setOptions(prev => ({...prev, optimizeForPrint: checked}))}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="enhance-edges" className="text-sm">Enhance Edges</Label>
                  <Switch
                    id="enhance-edges"
                    checked={options.enhanceEdges}
                    onCheckedChange={(checked) => setOptions(prev => ({...prev, enhanceEdges: checked}))}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="crop-content" className="text-sm">Crop to Content</Label>
                  <Switch
                    id="crop-content"
                    checked={options.cropToContent}
                    onCheckedChange={(checked) => setOptions(prev => ({...prev, cropToContent: checked}))}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="validate-first" className="text-sm">Validate Quality</Label>
                  <Switch
                    id="validate-first"
                    checked={options.validateFirst}
                    onCheckedChange={(checked) => setOptions(prev => ({...prev, validateFirst: checked}))}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Validation Warnings */}
        {validationResult && !validationResult.isValid && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-2">
                <p className="font-medium">Image Quality Issues:</p>
                <ul className="text-sm space-y-1">
                  {validationResult.issues.map((issue: string, index: number) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-red-500">•</span>
                      {issue}
                    </li>
                  ))}
                </ul>
                {validationResult.recommendations.length > 0 && (
                  <div className="mt-2">
                    <p className="font-medium">Recommendations:</p>
                    <ul className="text-sm space-y-1">
                      {validationResult.recommendations.map((rec: string, index: number) => (
                        <li key={index} className="flex items-start gap-2">
                          <span className="text-blue-500">•</span>
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Processing Progress */}
        {processing && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-blue-600 animate-pulse" />
              <Label className="text-sm">Processing background removal...</Label>
            </div>
            <Progress value={progress} className="w-full" />
            <p className="text-xs text-gray-500">
              Using professional AI to remove background and optimize for print
            </p>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <Label className="text-xs text-gray-500">Service</Label>
                <p className="text-sm font-medium capitalize">{result.service}</p>
              </div>
              <div className="text-center">
                <Label className="text-xs text-gray-500">Time</Label>
                <p className="text-sm font-medium">{result.totalTime}ms</p>
              </div>
              <div className="text-center">
                <Label className="text-xs text-gray-500">Cost</Label>
                <p className="text-sm font-medium">${result.cost}</p>
              </div>
              <div className="text-center">
                <Label className="text-xs text-gray-500">DPI</Label>
                <p className="text-sm font-medium">{result.printQuality.dpi}</p>
              </div>
            </div>

            {/* Print Quality Assessment */}
            <Card className="border-green-200 bg-green-50">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <Label className="text-sm font-medium">Print Quality Assessment</Label>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="text-center">
                    <Label className="text-xs text-gray-500">Transparency</Label>
                    <Badge className={`mt-1 ${getQualityColor(result.printQuality.transparencyQuality)}`}>
                      {result.printQuality.transparencyQuality}
                    </Badge>
                  </div>
                  <div className="text-center">
                    <Label className="text-xs text-gray-500">Edge Sharpness</Label>
                    <Badge className={`mt-1 ${getQualityColor(result.printQuality.edgeSharpness)}`}>
                      {result.printQuality.edgeSharpness}
                    </Badge>
                  </div>
                  <div className="text-center">
                    <Label className="text-xs text-gray-500">Print Ready</Label>
                    <Badge className={`mt-1 ${result.printQuality.printReady ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {result.printQuality.printReady ? 'Yes' : 'No'}
                    </Badge>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-green-200">
                  <div className="text-xs text-green-700">
                    <div className="flex justify-between">
                      <span>Dimensions:</span>
                      <span>{result.printQuality.dimensions.width} × {result.printQuality.dimensions.height}</span>
                    </div>
                    <div className="flex justify-between mt-1">
                      <span>Alpha Channel:</span>
                      <span>{Math.round(result.metadata.alphaChannelIntegrity * 100)}%</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button 
            onClick={handleProcessing}
            disabled={processing}
            className="flex-1"
          >
            {processing ? 'Processing...' : 'Remove Background'}
          </Button>
          
          {result && (
            <Button 
              onClick={downloadProcessedImage}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download
            </Button>
          )}
        </div>

        {/* Info */}
        <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-lg">
          <Info className="w-4 h-4 text-blue-600 mt-0.5" />
          <div className="text-xs text-blue-700">
            <p className="font-medium">Professional Background Removal</p>
            <p>Optimized for print-on-demand with edge enhancement, transparency optimization, and quality validation.</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { 
  Image, 
  Download, 
  AlertTriangle,
  Info,
  Settings
} from 'lucide-react';

interface SimpleBackgroundRemovalProps {
  imageUrl: string;
  onProcessed?: (processedImageUrl: string) => void;
  showAdvancedOptions?: boolean;
}

export const SimpleBackgroundRemoval: React.FC<SimpleBackgroundRemovalProps> = ({
  imageUrl,
  onProcessed,
  showAdvancedOptions = false
}) => {
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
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
    setResult(null);

    try {
      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // For now, just return the original image with a note
      // In a real implementation, this would call a working background removal service
      setResult(imageUrl);
      
      if (onProcessed) {
        onProcessed(imageUrl);
      }

      toast({
        title: "Notice",
        description: "Background removal is temporarily unavailable. Original image will be used.",
        variant: "default"
      });

    } catch (error) {
      console.error('Background removal failed:', error);
      
      toast({
        title: "Background Removal Failed",
        description: "Service is temporarily unavailable. Please try again later.",
        variant: "destructive"
      });
    } finally {
      setProcessing(false);
    }
  };

  const downloadProcessedImage = () => {
    if (!result) return;

    const link = document.createElement('a');
    link.href = result;
    link.download = `processed-design-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Image className="w-5 h-5 text-blue-600" />
          Background Removal
        </CardTitle>
        <p className="text-sm text-gray-600">
          Remove background from your images
        </p>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Original Image Preview */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Original Image</label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
            {imageUrl ? (
              <img 
                src={imageUrl} 
                alt="Original" 
                className="max-w-full max-h-48 mx-auto rounded-lg"
              />
            ) : (
              <div className="text-gray-500 py-8">
                <Image className="w-12 h-12 mx-auto mb-2" />
                <p>No image provided</p>
              </div>
            )}
          </div>
        </div>

        {/* Service Status Alert */}
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Service Notice:</strong> Background removal is temporarily unavailable. 
            We're working to restore this feature. Your original image will be used in the meantime.
          </AlertDescription>
        </Alert>

        {/* Processing Controls */}
        <div className="flex flex-col gap-4">
          <Button 
            onClick={handleProcessing}
            disabled={processing || !imageUrl}
            className="w-full"
          >
            {processing ? (
              <>
                <Settings className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Image className="w-4 h-4 mr-2" />
                Process Image
              </>
            )}
          </Button>

          {result && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Processed Image</label>
                <div className="border-2 border-gray-300 rounded-lg p-4 text-center">
                  <img 
                    src={result} 
                    alt="Processed" 
                    className="max-w-full max-h-48 mx-auto rounded-lg"
                  />
                </div>
              </div>

              <Button 
                onClick={downloadProcessedImage}
                variant="outline"
                className="w-full"
              >
                <Download className="w-4 h-4 mr-2" />
                Download Processed Image
              </Button>
            </div>
          )}
        </div>

        {/* Info Section */}
        <div className="bg-blue-50 p-4 rounded-lg">
          <div className="flex items-start gap-2">
            <Info className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm">
              <p className="font-medium text-blue-900 mb-1">Coming Soon</p>
              <p className="text-blue-800">
                Professional background removal with AI-powered edge detection and print optimization 
                will be available soon. In the meantime, you can still create amazing designs with your original images.
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
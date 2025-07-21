
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Upload, Download, Loader, Image as ImageIcon } from 'lucide-react';

interface SimpleBackgroundRemovalProps {
  onImageProcessed?: (processedImageUrl: string) => void;
}

export const SimpleBackgroundRemoval: React.FC<SimpleBackgroundRemovalProps> = ({
  onImageProcessed
}) => {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [processedUrl, setProcessedUrl] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setProcessedUrl(''); // Reset processed image
    }
  };

  const processImage = async () => {
    if (!selectedImage) return;

    setIsProcessing(true);
    setProgress(0);

    try {
      // Simulate processing progress
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      clearInterval(progressInterval);
      setProgress(100);

      // For demo purposes, we'll just use the original image
      // In a real implementation, this would call a background removal API
      const mockProcessedUrl = previewUrl;
      setProcessedUrl(mockProcessedUrl);
      
      if (onImageProcessed) {
        onImageProcessed(mockProcessedUrl);
      }

    } catch (error) {
      console.error('Error processing image:', error);
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  };

  const downloadImage = () => {
    if (processedUrl) {
      const link = document.createElement('a');
      link.href = processedUrl;
      link.download = 'processed-image.png';
      link.click();
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ImageIcon className="w-5 h-5" />
          Background Removal
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Input
            type="file"
            accept="image/*"
            onChange={handleImageSelect}
            className="mb-4"
          />
        </div>

        {previewUrl && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-medium mb-2">Original</h4>
              <img
                src={previewUrl}
                alt="Original"
                className="w-full h-48 object-cover rounded border"
              />
            </div>
            
            {processedUrl && (
              <div>
                <h4 className="text-sm font-medium mb-2">Processed</h4>
                <img
                  src={processedUrl}
                  alt="Processed"
                  className="w-full h-48 object-cover rounded border"
                />
              </div>
            )}
          </div>
        )}

        {isProcessing && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Loader className="w-4 h-4 animate-spin" />
              Processing image...
            </div>
            <Progress value={progress} className="w-full" />
          </div>
        )}

        <div className="flex gap-2">
          <Button
            onClick={processImage}
            disabled={!selectedImage || isProcessing}
            className="flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            {isProcessing ? 'Processing...' : 'Remove Background'}
          </Button>

          {processedUrl && (
            <Button
              onClick={downloadImage}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download
            </Button>
          )}
        </div>

        <div className="text-xs text-gray-500">
          Note: This is a demo implementation. In production, this would integrate with a real background removal service.
        </div>
      </CardContent>
    </Card>
  );
};

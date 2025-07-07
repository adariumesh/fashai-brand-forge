import React, { useState, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Upload,
  Image as ImageIcon,
  Wand2,
  Scissors,
  Sparkles,
  Download,
  Loader2,
  Trash2,
  Search,
  Palette,
  Crop,
  RotateCw,
  Contrast,
  Sun,
  Zap,
  Eye,
  Settings
} from 'lucide-react';
import { 
  ImageKitService, 
  ImageOptimizationOptions, 
  AIImageProcessingOptions,
  ImageUploadResponse,
  ImageTransformationResponse
} from '@/utils/imagekitService';
import * as fabric from 'fabric';

interface ImageKitUploaderProps {
  canvas: fabric.Canvas | null;
  className?: string;
  onImageUploaded?: (image: ImageUploadResponse) => void;
  onImageProcessed?: (result: ImageTransformationResponse) => void;
}

export const ImageKitUploader: React.FC<ImageKitUploaderProps> = ({
  canvas,
  className = '',
  onImageUploaded,
  onImageProcessed
}) => {
  const [imageKitService] = useState(() => new ImageKitService());
  const [uploadedImages, setUploadedImages] = useState<ImageUploadResponse[]>([]);
  const [selectedImage, setSelectedImage] = useState<ImageUploadResponse | null>(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Optimization options state
  const [optimizations, setOptimizations] = useState<ImageOptimizationOptions>({
    quality: 85,
    format: 'auto',
    crop: 'maintain_ratio'
  });

  // AI processing options state
  const [aiOptions, setAIOptions] = useState<AIImageProcessingOptions>({
    removeBackground: false,
    autoEnhance: false,
    autoContrast: false,
    unsharpMask: false,
    smartCrop: false
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle file upload
  const handleFileUpload = useCallback(async (file: File) => {
    if (!file) return;

    setUploading(true);
    try {
      const result = await imageKitService.uploadImage(file, file.name, {
        folder: '/designs',
        tags: ['design', 'upload'],
        useUniqueFileName: true,
        customMetadata: {
          uploadedAt: new Date().toISOString(),
          originalName: file.name,
          size: file.size
        }
      });

      setUploadedImages(prev => [result, ...prev]);
      setSelectedImage(result);
      onImageUploaded?.(result);

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setUploading(false);
    }
  }, [imageKitService, onImageUploaded]);

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  // Apply optimizations to selected image
  const applyOptimizations = useCallback(async () => {
    if (!selectedImage) return;

    setProcessing(true);
    try {
      const optimizedUrl = imageKitService.generateOptimizedUrl(
        selectedImage.filePath,
        optimizations
      );

      const result: ImageTransformationResponse = {
        url: optimizedUrl,
        thumbnailUrl: imageKitService.generateThumbnail(selectedImage.filePath),
        optimizedUrl,
        transformations: optimizations
      };

      onImageProcessed?.(result);

      // Add optimized image to canvas if canvas is available
      if (canvas) {
        addImageToCanvas(optimizedUrl);
      }
    } catch (error) {
      console.error('Optimization failed:', error);
    } finally {
      setProcessing(false);
    }
  }, [selectedImage, optimizations, imageKitService, onImageProcessed, canvas]);

  // Apply AI processing
  const applyAIProcessing = useCallback(async () => {
    if (!selectedImage) return;

    setProcessing(true);
    try {
      const result = await imageKitService.applyAIProcessing(
        selectedImage.filePath,
        aiOptions
      );

      onImageProcessed?.(result);

      // Add processed image to canvas if canvas is available
      if (canvas) {
        addImageToCanvas(result.url);
      }
    } catch (error) {
      console.error('AI processing failed:', error);
    } finally {
      setProcessing(false);
    }
  }, [selectedImage, aiOptions, imageKitService, onImageProcessed, canvas]);

  // Add image to canvas
  const addImageToCanvas = (imageUrl: string) => {
    if (!canvas) return;

    fabric.Image.fromURL(imageUrl, (img) => {
      // Scale image to fit canvas while maintaining aspect ratio
      const maxWidth = 300;
      const maxHeight = 300;
      const scale = Math.min(maxWidth / img.width!, maxHeight / img.height!);
      
      img.set({
        left: (canvas.width || 400) / 2,
        top: (canvas.height || 500) / 2,
        originX: 'center',
        originY: 'center',
        scaleX: scale,
        scaleY: scale
      });

      canvas.add(img);
      canvas.setActiveObject(img);
      canvas.renderAll();
    });
  };

  // Quick AI actions
  const quickAIActions = [
    {
      id: 'remove-bg',
      name: 'Remove Background',
      icon: Scissors,
      action: async () => {
        if (!selectedImage) return;
        setProcessing(true);
        try {
          const url = await imageKitService.removeBackground(selectedImage.filePath);
          if (canvas) addImageToCanvas(url);
        } catch (error) {
          console.error('Background removal failed:', error);
        } finally {
          setProcessing(false);
        }
      }
    },
    {
      id: 'auto-enhance',
      name: 'Auto Enhance',
      icon: Sparkles,
      action: async () => {
        if (!selectedImage) return;
        setProcessing(true);
        try {
          const url = await imageKitService.autoEnhance(selectedImage.filePath);
          if (canvas) addImageToCanvas(url);
        } catch (error) {
          console.error('Auto enhance failed:', error);
        } finally {
          setProcessing(false);
        }
      }
    }
  ];

  // Generate responsive image sizes
  const generateResponsiveImages = useCallback(() => {
    if (!selectedImage) return;

    const sizes = [
      { name: 'thumbnail', width: 150 },
      { name: 'small', width: 300 },
      { name: 'medium', width: 600 },
      { name: 'large', width: 1200 }
    ];

    const responsiveUrls = imageKitService.generateResponsiveImages(
      selectedImage.filePath,
      sizes
    );

    console.log('Responsive image URLs:', responsiveUrls);
  }, [selectedImage, imageKitService]);

  // Search uploaded images
  const filteredImages = uploadedImages.filter(image =>
    image.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    image.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className={`space-y-[var(--space-4)] ${className}`}>
      {/* ImageKit Uploader Header */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
            <ImageIcon className="w-5 h-5 text-[var(--color-accent-600)]" />
            Professional Image Processing
            <Badge className="bg-[var(--color-success-100)] text-[var(--color-success-700)]">
              AI Enhanced
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Upload Area */}
          <div className="space-y-[var(--space-4)]">
            <Button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full"
              size="lg"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Image
                </>
              )}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
        </CardContent>
      </Card>

      {/* Image Gallery */}
      {uploadedImages.length > 0 && (
        <Card className="border-[var(--color-accent-200)]">
          <CardHeader>
            <CardTitle className="text-body">Your Images</CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" />
              <Input
                placeholder="Search images..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-[var(--space-3)] max-h-64 overflow-y-auto">
              {filteredImages.map((image) => (
                <div
                  key={image.fileId}
                  className={`group relative bg-[var(--color-surface)] rounded-[var(--radius-lg)] p-[var(--space-2)] border cursor-pointer transition-smooth ${
                    selectedImage?.fileId === image.fileId
                      ? 'border-[var(--color-accent-500)] bg-[var(--color-accent-50)]'
                      : 'border-[var(--color-border)] hover:border-[var(--color-accent-300)]'
                  }`}
                  onClick={() => setSelectedImage(image)}
                >
                  <div className="aspect-square bg-[var(--color-background)] rounded-[var(--radius-md)] mb-[var(--space-2)] overflow-hidden">
                    <img
                      src={image.thumbnailUrl}
                      alt={image.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="text-xs font-medium text-[var(--color-text-primary)] truncate">
                    {image.name}
                  </div>
                  <div className="text-xs text-[var(--color-text-muted)]">
                    {image.width} × {image.height}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Selected Image Processing */}
      {selectedImage && (
        <Card className="border-[var(--color-accent-200)]">
          <CardHeader>
            <CardTitle className="text-body flex items-center gap-[var(--space-2)]">
              <Wand2 className="w-4 h-4 text-[var(--color-accent-600)]" />
              Process: {selectedImage.name}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="quick" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="quick">Quick AI</TabsTrigger>
                <TabsTrigger value="optimize">Optimize</TabsTrigger>
                <TabsTrigger value="advanced">Advanced</TabsTrigger>
              </TabsList>

              <TabsContent value="quick" className="space-y-[var(--space-4)]">
                <div className="grid grid-cols-2 gap-[var(--space-3)]">
                  {quickAIActions.map(({ id, name, icon: Icon, action }) => (
                    <Button
                      key={id}
                      onClick={action}
                      disabled={processing}
                      variant="outline"
                      className="h-auto py-[var(--space-4)] flex flex-col items-center gap-[var(--space-2)]"
                    >
                      {processing ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        <Icon className="w-6 h-6" />
                      )}
                      <span className="text-small">{name}</span>
                    </Button>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="optimize" className="space-y-[var(--space-4)]">
                {/* Image Quality */}
                <div className="space-y-2">
                  <label className="text-small font-medium">Quality</label>
                  <div className="flex items-center gap-[var(--space-2)]">
                    <Slider
                      value={[optimizations.quality || 85]}
                      onValueChange={([value]) => setOptimizations(prev => ({ ...prev, quality: value }))}
                      min={10}
                      max={100}
                      step={5}
                      className="flex-1"
                    />
                    <span className="text-small text-[var(--color-text-muted)] w-8">
                      {optimizations.quality}%
                    </span>
                  </div>
                </div>

                {/* Format Selection */}
                <div className="space-y-2">
                  <label className="text-small font-medium">Format</label>
                  <div className="flex gap-[var(--space-2)]">
                    {['auto', 'webp', 'jpg', 'png'].map(format => (
                      <Button
                        key={format}
                        variant={optimizations.format === format ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setOptimizations(prev => ({ ...prev, format: format as any }))}
                        className="capitalize"
                      >
                        {format}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Resize */}
                <div className="grid grid-cols-2 gap-[var(--space-3)]">
                  <div className="space-y-2">
                    <label className="text-small font-medium">Width</label>
                    <Input
                      type="number"
                      placeholder="Auto"
                      value={optimizations.width || ''}
                      onChange={(e) => setOptimizations(prev => ({ 
                        ...prev, 
                        width: e.target.value ? parseInt(e.target.value) : undefined 
                      }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-small font-medium">Height</label>
                    <Input
                      type="number"
                      placeholder="Auto"
                      value={optimizations.height || ''}
                      onChange={(e) => setOptimizations(prev => ({ 
                        ...prev, 
                        height: e.target.value ? parseInt(e.target.value) : undefined 
                      }))}
                    />
                  </div>
                </div>

                <Button
                  onClick={applyOptimizations}
                  disabled={processing}
                  className="w-full"
                >
                  {processing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 mr-2" />
                      Apply Optimizations
                    </>
                  )}
                </Button>
              </TabsContent>

              <TabsContent value="advanced" className="space-y-[var(--space-4)]">
                {/* AI Processing Options */}
                <div className="space-y-[var(--space-3)]">
                  <h3 className="text-small font-medium">AI Enhancements</h3>
                  
                  {[
                    { key: 'removeBackground', label: 'Remove Background', icon: Scissors },
                    { key: 'autoEnhance', label: 'Auto Enhance', icon: Sparkles },
                    { key: 'autoContrast', label: 'Auto Contrast', icon: Contrast },
                    { key: 'unsharpMask', label: 'Sharpen', icon: Eye },
                    { key: 'smartCrop', label: 'Smart Crop', icon: Crop }
                  ].map(({ key, label, icon: Icon }) => (
                    <div key={key} className="flex items-center justify-between">
                      <div className="flex items-center gap-[var(--space-2)]">
                        <Icon className="w-4 h-4 text-[var(--color-accent-600)]" />
                        <span className="text-small">{label}</span>
                      </div>
                      <Button
                        variant={aiOptions[key as keyof AIImageProcessingOptions] ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setAIOptions(prev => ({ 
                          ...prev, 
                          [key]: !prev[key as keyof AIImageProcessingOptions] 
                        }))}
                      >
                        {aiOptions[key as keyof AIImageProcessingOptions] ? 'On' : 'Off'}
                      </Button>
                    </div>
                  ))}
                </div>

                <Button
                  onClick={applyAIProcessing}
                  disabled={processing}
                  className="w-full"
                >
                  {processing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4 mr-2" />
                      Apply AI Processing
                    </>
                  )}
                </Button>

                {/* Responsive Images */}
                <Button
                  onClick={generateResponsiveImages}
                  variant="outline"
                  className="w-full"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Generate Responsive Sizes
                </Button>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Usage Tips */}
      <Card className="border-[var(--color-surface-hover)]">
        <CardContent className="p-[var(--space-4)]">
          <div className="text-xs text-[var(--color-text-muted)] space-y-1">
            <div className="font-medium text-[var(--color-text-secondary)]\">💡 ImageKit Pro Tips:</div>
            <div>• Auto format detects best image format for browsers</div>
            <div>• AI background removal works best with clear subjects</div>
            <div>• Quality 85% provides optimal size/quality balance</div>
            <div>• Smart crop focuses on important image areas</div>
            <div>• Responsive sizes optimize for different devices</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
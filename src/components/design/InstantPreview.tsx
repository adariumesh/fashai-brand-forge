
import { useState, useEffect } from 'react';
import { useDebouncedCallback } from 'use-debounce';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Eye, Zap } from 'lucide-react';
import { logger } from '@/utils/logger';

interface InstantPreviewProps {
  prompt: string;
  style: string;
  onPreviewReady?: (previewUrl: string) => void;
}

// Mock preview images for different styles
const STYLE_PREVIEWS: Record<string, string[]> = {
  'bold': [
    'https://images.unsplash.com/photo-1541963463532-d68292c34d19?w=300&h=300&fit=crop',
    'https://images.unsplash.com/photo-1579952363873-27d3bfad9c0d?w=300&h=300&fit=crop',
    'https://images.unsplash.com/photo-1558618666-fbd25c85cd64?w=300&h=300&fit=crop'
  ],
  'minimal': [
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=300&h=300&fit=crop',
    'https://images.unsplash.com/photo-1607274018878-4a7e9c4b2c8a?w=300&h=300&fit=crop',
    'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300&h=300&fit=crop'
  ],
  'vintage': [
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=300&fit=crop',
    'https://images.unsplash.com/photo-1572276596237-5db2c3e16c5d?w=300&h=300&fit=crop',
    'https://images.unsplash.com/photo-1577083552431-6e5fd01988b6?w=300&h=300&fit=crop'
  ],
  'neon': [
    'https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=300&h=300&fit=crop',
    'https://images.unsplash.com/photo-1582139329536-e7284fece509?w=300&h=300&fit=crop',
    'https://images.unsplash.com/photo-1547036967-23d11aacaee0?w=300&h=300&fit=crop'
  ],
  'artistic': [
    'https://images.unsplash.com/photo-1549490349-8643362247b5?w=300&h=300&fit=crop',
    'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300&h=300&fit=crop',
    'https://images.unsplash.com/photo-1572276596237-5db2c3e16c5d?w=300&h=300&fit=crop'
  ],
  'street': [
    'https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=300&h=300&fit=crop',
    'https://images.unsplash.com/photo-1574169208507-84376144848b?w=300&h=300&fit=crop',
    'https://images.unsplash.com/photo-1584464491033-06628f3a6b7b?w=300&h=300&fit=crop'
  ]
};

export const InstantPreview = ({ prompt, style, onPreviewReady }: InstantPreviewProps) => {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [confidence, setConfidence] = useState(0);

  const generatePreview = async () => {
    try {
      // Get preview images based on style
      const styleImages = STYLE_PREVIEWS[style] || STYLE_PREVIEWS['bold'];
      
      if (!styleImages || styleImages.length === 0) {
        setIsGenerating(false);
        return;
      }
      
      // Select image based on prompt hash for consistency
      const promptHash = prompt.split('').reduce((a, b) => {
        a = ((a << 5) - a) + b.charCodeAt(0);
        return a & a;
      }, 0);
      
      const imageIndex = Math.abs(promptHash) % styleImages.length;
      const selectedImage = styleImages[imageIndex];

      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 800));

      if (selectedImage) {
        setPreviewUrl(selectedImage);
        setIsGenerating(false);
        
        // Simulate confidence based on prompt length and complexity
        const words = prompt.split(' ').length;
        const complexity = Math.min(words / 5, 1); // Max at 5 words
        const styleMatch = style ? 0.2 : 0;
        const calculatedConfidence = Math.min((complexity + styleMatch + 0.4) * 100, 95);
        
        setConfidence(Math.round(calculatedConfidence));
        
        if (onPreviewReady) {
          onPreviewReady(selectedImage);
        }
      }
    } catch (error) {
      logger.error('Preview generation failed for instant preview', {
        error,
        prompt,
        style
      });
      setIsGenerating(false);
    }
  };

  const debouncedGeneratePreview = useDebouncedCallback(
    generatePreview,
    1000
  );

  useEffect(() => {
    if (!prompt.trim() || prompt.length < 3) {
      setPreviewUrl('');
      setConfidence(0);
      return;
    }

    setIsGenerating(true);
    setConfidence(0);

    // Simulate typing delay for better UX
    debouncedGeneratePreview();
  }, [prompt, style, debouncedGeneratePreview]);

  if (!prompt.trim() || prompt.length < 3) {
    return (
      <Card className="border-dashed border-2 border-promptheos-gold/20 bg-promptheos-gold/5">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <Eye className="w-12 h-12 text-promptheos-gold/40 mb-4" />
          <h3 className="text-lg font-medium text-promptheos-charcoal mb-2">
            Preview Coming Soon
          </h3>
          <p className="text-sm text-promptheos-muted-blue max-w-xs">
            Start typing your design idea to see an instant preview
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-promptheos-gold/20 overflow-hidden">
      <CardContent className="p-0">
        <div className="relative">
          {/* Preview Image */}
          <div className="aspect-square bg-gradient-to-br from-promptheos-gold/10 to-promptheos-gold/5 flex items-center justify-center">
            {isGenerating ? (
              <div className="text-center">
                <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-promptheos-gold mx-auto mb-4"></div>
                <p className="text-promptheos-charcoal font-medium">Generating Preview...</p>
                <p className="text-sm text-promptheos-muted-blue">Based on: "{prompt}"</p>
              </div>
            ) : previewUrl ? (
              <img
                src={previewUrl}
                alt="Design preview"
                className="w-full h-full object-cover rounded-lg"
                onError={() => setPreviewUrl('')}
              />
            ) : (
              <div className="text-center">
                <Sparkles className="w-16 h-16 text-promptheos-gold/40 mx-auto mb-4" />
                <p className="text-promptheos-charcoal font-medium">Ready to Generate</p>
              </div>
            )}
          </div>

          {/* Confidence Badge */}
          {confidence > 0 && !isGenerating && (
            <div className="absolute top-3 right-3">
              <Badge 
                variant="outline" 
                className="bg-green-50 text-green-700 border-green-200"
              >
                <Zap className="w-3 h-3 mr-1" />
                {confidence}% Match
              </Badge>
            </div>
          )}

          {/* Style Badge */}
          {style && (
            <div className="absolute top-3 left-3">
              <Badge 
                variant="outline" 
                className="bg-promptheos-gold/10 text-promptheos-charcoal border-promptheos-gold/30"
              >
                Style: {style}
              </Badge>
            </div>
          )}
        </div>

        {/* Preview Info */}
        <div className="p-4 bg-white">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-medium text-promptheos-charcoal">
              Preview: {prompt}
            </h4>
            {!isGenerating && previewUrl && (
              <Badge variant="outline" className="text-xs">
                Ready to Generate
              </Badge>
            )}
          </div>
          
          <p className="text-sm text-promptheos-muted-blue">
            {isGenerating 
              ? 'Analyzing your prompt and style preferences...'
              : previewUrl 
                ? 'This preview shows how your design might look. Click generate for the final AI creation!'
                : 'Unable to generate preview. Try a different prompt.'
            }
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

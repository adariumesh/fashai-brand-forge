// Design Showcase Component - Beautiful presentation of generated designs
import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Download, 
  Share2, 
  Heart, 
  ShoppingBag, 
  Palette, 
  Sparkles,
  Copy,
  Facebook,
  Twitter,
  Instagram,
  RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { designService } from '@/lib/designService';

interface DesignShowcaseProps {
  design: {
    prompt: string;
    enhancedPrompt: string;
    imageUrl: string;
    style: string;
    confidence: number;
    marketingTags: string[];
    id?: string; // Optional design ID if already saved
  };
  onRegenerate?: () => void;
  onSaveToLibrary?: () => void;
  onShopProducts?: () => void;
  onCreateVariation?: () => void;
}

export const DesignShowcase: React.FC<DesignShowcaseProps> = ({
  design,
  onRegenerate,
  onSaveToLibrary,
  onShopProducts,
  onCreateVariation
}) => {
  const [isLiked, setIsLiked] = useState(false);
  const [showShareOptions, setShowShareOptions] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { user } = useAuth();

  const handleShare = async (platform?: string) => {
    const shareData = {
      title: `Check out my AI-generated design: "${design.prompt}"`,
      text: `Created with Promptheos AI - Transform your ideas into beautiful designs!`,
      url: window.location.href
    };

    // Increment share count if design is saved
    if (design.id) {
      try {
        await designService.incrementShareCount(design.id);
      } catch (error) {
        console.warn('Failed to increment share count:', error);
      }
    }

    if (platform) {
      const urls = {
        facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareData.url)}&quote=${encodeURIComponent(shareData.text)}`,
        twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareData.text)}&url=${encodeURIComponent(shareData.url)}`,
        instagram: shareData.url // Instagram doesn't support direct URL sharing
      };
      
      if (urls[platform as keyof typeof urls]) {
        window.open(urls[platform as keyof typeof urls], '_blank', 'width=600,height=400');
      }
    } else {
      // Use Web Share API if available
      if (navigator.share) {
        try {
          await navigator.share(shareData);
          toast.success('Design shared successfully!');
        } catch (error) {
          if (error.name !== 'AbortError') {
            handleCopyLink();
          }
        }
      } else {
        handleCopyLink();
      }
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard!');
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  const handleDownload = async () => {
    try {
      const response = await fetch(design.imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `promptheos-design-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Design downloaded successfully!');
    } catch (error) {
      toast.error('Failed to download design');
    }
  };

  return (
    <div className="space-y-6">
      {/* Main Design Display */}
      <Card className="overflow-hidden bg-gradient-to-br from-white to-gray-50 border-2 border-promptheos-gold/20 divine-shadow">
        <CardContent className="p-0">
          <div className="relative">
            {/* Design Image */}
            <div className="aspect-square relative bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
              {!imageLoaded && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-promptheos-gold"></div>
                </div>
              )}
              <img
                src={design.imageUrl}
                alt={design.prompt}
                className={`w-full h-full object-cover transition-opacity duration-300 ${
                  imageLoaded ? 'opacity-100' : 'opacity-0'
                }`}
                onLoad={() => setImageLoaded(true)}
                onError={() => toast.error('Failed to load design image')}
              />
              
              {/* Confidence Score Overlay */}
              <div className="absolute top-4 right-4">
                <Badge className="bg-green-500/90 text-white backdrop-blur-sm">
                  <Sparkles className="w-3 h-3 mr-1" />
                  {Math.round(design.confidence * 100)}% Quality
                </Badge>
              </div>

              {/* Like Button */}
              <Button
                variant="ghost"
                size="sm"
                className={`absolute top-4 left-4 backdrop-blur-sm ${
                  isLiked ? 'bg-red-500/90 text-white' : 'bg-white/90'
                }`}
                onClick={async () => {
                  if (design.id) {
                    try {
                      const newFavoriteState = !isLiked;
                      await designService.toggleFavorite(design.id, newFavoriteState);
                      setIsLiked(newFavoriteState);
                      toast.success(newFavoriteState ? 'Added to favorites' : 'Removed from favorites');
                    } catch (error) {
                      toast.error('Failed to update favorites');
                    }
                  } else {
                    setIsLiked(!isLiked);
                    toast.success(isLiked ? 'Removed from favorites' : 'Added to favorites');
                  }
                }}
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
              </Button>
            </div>

            {/* Action Buttons */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleDownload}
                  className="bg-white/90 hover:bg-white text-gray-800"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
                
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowShareOptions(!showShareOptions)}
                  className="bg-white/90 hover:bg-white text-gray-800"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </Button>
                
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    if (!user) {
                      toast.error('Please sign in to save designs');
                      return;
                    }
                    
                    if (design.id) {
                      toast.success('Design already saved!');
                      return;
                    }
                    
                    setIsSaving(true);
                    try {
                      const savedDesign = await designService.saveDesign(user, {
                        prompt: design.prompt,
                        enhancedPrompt: design.enhancedPrompt,
                        imageUrl: design.imageUrl,
                        style: design.style,
                        confidence: design.confidence,
                        marketingTags: design.marketingTags
                      });
                      
                      if (savedDesign) {
                        // Update design ID
                        design.id = savedDesign.id;
                        toast.success('Design saved to your library!');
                        onSaveToLibrary?.();
                      } else {
                        toast.error('Failed to save design');
                      }
                    } catch (error) {
                      console.error('Save error:', error);
                      toast.error('Failed to save design');
                    } finally {
                      setIsSaving(false);
                    }
                  }}
                  disabled={isSaving}
                  className="bg-white/90 hover:bg-white text-gray-800"
                >
                  <Palette className="w-4 h-4 mr-2" />
                  {isSaving ? 'Saving...' : design.id ? 'Saved' : 'Save'}
                </Button>
                
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onShopProducts}
                  className="bg-promptheos-gold hover:bg-promptheos-gold/80 text-white"
                >
                  <ShoppingBag className="w-4 h-4 mr-2" />
                  Shop
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Share Options */}
      {showShareOptions && (
        <Card className="bg-white/95 backdrop-blur-sm border border-gray-200">
          <CardContent className="p-4">
            <h4 className="font-medium text-gray-800 mb-3">Share your design</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleShare('facebook')}
                className="text-blue-600 border-blue-200 hover:bg-blue-50"
              >
                <Facebook className="w-4 h-4 mr-2" />
                Facebook
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleShare('twitter')}
                className="text-sky-500 border-sky-200 hover:bg-sky-50"
              >
                <Twitter className="w-4 h-4 mr-2" />
                Twitter
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleShare('instagram')}
                className="text-pink-500 border-pink-200 hover:bg-pink-50"
              >
                <Instagram className="w-4 h-4 mr-2" />
                Instagram
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyLink}
                className="text-gray-600 border-gray-200 hover:bg-gray-50"
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy Link
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Design Details */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-promptheos-charcoal mb-2">
              Design Details
            </h3>
            <div className="space-y-3">
              <div>
                <span className="text-sm font-medium text-gray-600">Original Prompt:</span>
                <p className="text-gray-800 bg-gray-50 rounded p-2 mt-1">"{design.prompt}"</p>
              </div>
              
              <div>
                <span className="text-sm font-medium text-gray-600">AI Enhanced Prompt:</span>
                <p className="text-gray-800 bg-blue-50 rounded p-2 mt-1 text-sm leading-relaxed">
                  "{design.enhancedPrompt}"
                </p>
              </div>
              
              <div>
                <span className="text-sm font-medium text-gray-600">Style & Tags:</span>
                <div className="flex flex-wrap gap-1 mt-2">
                  <Badge variant="outline" className="bg-promptheos-gold/10 text-promptheos-gold border-promptheos-gold/30">
                    {design.style}
                  </Badge>
                  {design.marketingTags.slice(0, 6).map((tag, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-4 border-t">
            <Button
              variant="outline"
              onClick={onRegenerate}
              className="border-promptheos-gold/30 text-promptheos-gold hover:bg-promptheos-gold/10"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Regenerate
            </Button>
            
            <Button
              variant="outline"
              onClick={onCreateVariation}
              className="border-blue-300 text-blue-600 hover:bg-blue-50"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Create Variation
            </Button>
            
            <Button
              onClick={onShopProducts}
              className="bg-promptheos-gold hover:bg-promptheos-gold/90 text-white"
            >
              <ShoppingBag className="w-4 h-4 mr-2" />
              Shop This Design
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
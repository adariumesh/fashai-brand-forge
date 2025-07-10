import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { 
  Loader2, 
  Download, 
  Share2, 
  Eye, 
  ChevronLeft, 
  ChevronRight, 
  RotateCw, 
  ZoomIn, 
  Play, 
  Pause, 
  ExternalLink, 
  Copy, 
  Heart, 
  Bookmark,
  Grid,
  Maximize,
  ShoppingCart,
  Star,
  ThumbsUp
} from 'lucide-react';

interface MockupView {
  id: string;
  name: string;
  angle: string;
  imageUrl: string;
  isActive?: boolean;
  isPrimary?: boolean;
}

interface ProductVariant {
  id: string;
  name: string;
  color: string;
  colorHex: string;
  size: string;
  price: number;
  mockupViews: MockupView[];
}

interface EnhancedMockupCarouselProps {
  designUrl: string;
  productTitle: string;
  variants: ProductVariant[];
  onMockupGenerated?: (mockups: MockupView[]) => void;
  onVariantSelect?: (variant: ProductVariant) => void;
  onPurchase?: (variant: ProductVariant) => void;
  onShare?: (mockup: MockupView) => void;
  showSocialFeatures?: boolean;
  showPurchaseButton?: boolean;
}

export const EnhancedMockupCarousel: React.FC<EnhancedMockupCarouselProps> = ({
  designUrl,
  productTitle,
  variants,
  onMockupGenerated,
  onVariantSelect,
  onPurchase,
  onShare,
  showSocialFeatures = true,
  showPurchaseButton = true
}) => {
  const { toast } = useToast();

  // State management
  const [currentVariant, setCurrentVariant] = useState<ProductVariant>(variants[0] || null);
  const [currentMockupIndex, setCurrentMockupIndex] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [showFullscreen, setShowFullscreen] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [likeCount, setLikeCount] = useState(147);
  const [viewMode, setViewMode] = useState<'carousel' | 'grid'>('carousel');

  // Auto-play functionality
  useEffect(() => {
    if (!isAutoPlaying || !currentVariant?.mockupViews.length) return;

    const interval = setInterval(() => {
      setCurrentMockupIndex((prev) => 
        (prev + 1) % currentVariant.mockupViews.length
      );
    }, 3000);

    return () => clearInterval(interval);
  }, [isAutoPlaying, currentVariant?.mockupViews.length]);

  const handleVariantChange = (variant: ProductVariant) => {
    setCurrentVariant(variant);
    setCurrentMockupIndex(0);
    if (onVariantSelect) {
      onVariantSelect(variant);
    }
  };

  const handleMockupNavigation = (direction: 'prev' | 'next') => {
    if (!currentVariant?.mockupViews.length) return;

    setCurrentMockupIndex((prev) => {
      if (direction === 'next') {
        return (prev + 1) % currentVariant.mockupViews.length;
      } else {
        return prev === 0 ? currentVariant.mockupViews.length - 1 : prev - 1;
      }
    });
  };

  const handleDownload = async () => {
    if (!currentVariant?.mockupViews[currentMockupIndex]) return;

    const mockup = currentVariant.mockupViews[currentMockupIndex];
    
    try {
      const response = await fetch(mockup.imageUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `${productTitle}-${mockup.name}-mockup.jpg`;
      link.click();
      
      URL.revokeObjectURL(url);
      
      toast({
        title: "Download Started",
        description: `${mockup.name} mockup is downloading`,
        duration: 3000
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Unable to download mockup. Please try again.",
        variant: "destructive",
        duration: 3000
      });
    }
  };

  const handleShare = () => {
    if (!currentVariant?.mockupViews[currentMockupIndex]) return;

    const mockup = currentVariant.mockupViews[currentMockupIndex];
    
    if (navigator.share) {
      navigator.share({
        title: `${productTitle} - ${mockup.name}`,
        text: `Check out this awesome ${productTitle} design!`,
        url: window.location.href
      });
    } else {
      // Fallback: copy link to clipboard
      navigator.clipboard.writeText(window.location.href);
      toast({
        title: "Link Copied",
        description: "Mockup link copied to clipboard",
        duration: 3000
      });
    }

    if (onShare) {
      onShare(mockup);
    }
  };

  const handleLike = () => {
    setIsLiked(!isLiked);
    setLikeCount(prev => isLiked ? prev - 1 : prev + 1);
    
    toast({
      title: isLiked ? "Unliked" : "Liked!",
      description: isLiked ? "Removed from your likes" : "Added to your favorites",
      duration: 2000
    });
  };

  const handleSave = () => {
    setIsSaved(!isSaved);
    
    toast({
      title: isSaved ? "Unsaved" : "Saved!",
      description: isSaved ? "Removed from your collection" : "Added to your collection",
      duration: 2000
    });
  };

  const currentMockup = currentVariant?.mockupViews[currentMockupIndex];

  if (!currentVariant || !currentMockup) {
    return (
      <Card className="w-full">
        <CardContent className="p-6">
          <div className="text-center text-gray-500">
            No mockup data available
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Main Mockup Display */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5" />
              Product Mockup
              {isGenerating && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
            </CardTitle>
            
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode(viewMode === 'carousel' ? 'grid' : 'carousel')}
              >
                {viewMode === 'carousel' ? <Grid className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAutoPlaying(!isAutoPlaying)}
              >
                {isAutoPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="p-0">
          {viewMode === 'carousel' ? (
            <div className="relative">
              {/* Main Mockup Image */}
              <div 
                className="aspect-square bg-gray-100 cursor-pointer relative overflow-hidden"
                onClick={() => setShowFullscreen(true)}
              >
                <img
                  src={currentMockup.imageUrl}
                  alt={`${productTitle} - ${currentMockup.name}`}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                />
                
                {/* Overlay Icons */}
                <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-30 transition-all duration-300 flex items-center justify-center opacity-0 hover:opacity-100">
                  <Button variant="secondary" size="sm">
                    <ZoomIn className="w-4 h-4 mr-2" />
                    View Full Size
                  </Button>
                </div>
                
                {/* Navigation Arrows */}
                {currentVariant.mockupViews.length > 1 && (
                  <>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="absolute left-4 top-1/2 transform -translate-y-1/2 opacity-70 hover:opacity-100"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMockupNavigation('prev');
                      }}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    
                    <Button
                      variant="secondary"
                      size="icon"
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 opacity-70 hover:opacity-100"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMockupNavigation('next');
                      }}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </>
                )}
                
                {/* Angle Badge */}
                <Badge className="absolute top-4 left-4 bg-black bg-opacity-70 text-white">
                  {currentMockup.name}
                </Badge>
                
                {/* Auto-play indicator */}
                {isAutoPlaying && (
                  <div className="absolute top-4 right-4 flex items-center gap-1 bg-black bg-opacity-70 text-white px-2 py-1 rounded">
                    <Play className="w-3 h-3" />
                    <span className="text-xs">Auto</span>
                  </div>
                )}
              </div>
              
              {/* Mockup Thumbnails */}
              {currentVariant.mockupViews.length > 1 && (
                <div className="p-4 border-t bg-gray-50">
                  <div className="flex gap-2 overflow-x-auto">
                    {currentVariant.mockupViews.map((mockup, index) => (
                      <button
                        key={mockup.id}
                        onClick={() => setCurrentMockupIndex(index)}
                        className={`
                          flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all
                          ${index === currentMockupIndex 
                            ? 'border-blue-500 ring-2 ring-blue-200' 
                            : 'border-gray-200 hover:border-gray-300'
                          }
                        `}
                      >
                        <img
                          src={mockup.imageUrl}
                          alt={mockup.name}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Grid View */
            <div className="p-4 grid grid-cols-2 md:grid-cols-3 gap-4">
              {currentVariant.mockupViews.map((mockup, index) => (
                <div
                  key={mockup.id}
                  className="aspect-square rounded-lg overflow-hidden border cursor-pointer hover:shadow-md transition-all"
                  onClick={() => {
                    setCurrentMockupIndex(index);
                    setViewMode('carousel');
                  }}
                >
                  <img
                    src={mockup.imageUrl}
                    alt={mockup.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-2">
                    <p className="text-xs font-medium">{mockup.name}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Product Variants */}
      {variants.length > 1 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Available Variants</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {variants.map((variant) => (
                <button
                  key={variant.id}
                  onClick={() => handleVariantChange(variant)}
                  className={`
                    p-3 rounded-lg border text-left transition-all
                    ${currentVariant.id === variant.id 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }
                  `}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div 
                      className="w-4 h-4 rounded-full border border-gray-300"
                      style={{ backgroundColor: variant.colorHex }}
                    />
                    <span className="font-medium text-sm">{variant.color}</span>
                  </div>
                  <div className="text-xs text-gray-600">{variant.size}</div>
                  <div className="text-sm font-bold">${variant.price}</div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-3">
        <Button onClick={handleDownload} className="flex-1 min-w-[120px]">
          <Download className="w-4 h-4 mr-2" />
          Download
        </Button>
        
        <Button variant="outline" onClick={handleShare} className="flex-1 min-w-[120px]">
          <Share2 className="w-4 h-4 mr-2" />
          Share
        </Button>
        
        {showSocialFeatures && (
          <>
            <Button
              variant="outline"
              onClick={handleLike}
              className={`flex items-center gap-2 ${isLiked ? 'text-red-600 border-red-200' : ''}`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-red-600' : ''}`} />
              <span>{likeCount}</span>
            </Button>
            
            <Button
              variant="outline"
              onClick={handleSave}
              className={`${isSaved ? 'text-blue-600 border-blue-200' : ''}`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-blue-600' : ''}`} />
            </Button>
          </>
        )}
        
        {showPurchaseButton && (
          <Button 
            onClick={() => onPurchase && onPurchase(currentVariant)}
            className="bg-green-600 hover:bg-green-700 text-white min-w-[120px]"
          >
            <ShoppingCart className="w-4 h-4 mr-2" />
            Buy ${currentVariant.price}
          </Button>
        )}
      </div>

      {/* Fullscreen Modal */}
      <Dialog open={showFullscreen} onOpenChange={setShowFullscreen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>{productTitle} - {currentMockup.name}</span>
              <div className="flex items-center gap-2">
                <Badge variant="outline">{currentMockup.angle}</Badge>
                <Button variant="ghost" size="sm" onClick={() => setShowFullscreen(false)}>
                  <ExternalLink className="w-4 h-4" />
                </Button>
              </div>
            </DialogTitle>
          </DialogHeader>
          
          <div className="relative">
            <img
              src={currentMockup.imageUrl}
              alt={`${productTitle} - ${currentMockup.name}`}
              className="w-full h-auto max-h-[70vh] object-contain"
            />
            
            {/* Navigation in fullscreen */}
            {currentVariant.mockupViews.length > 1 && (
              <div className="absolute inset-y-0 left-0 right-0 flex items-center justify-between px-4">
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => handleMockupNavigation('prev')}
                  className="opacity-70 hover:opacity-100"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => handleMockupNavigation('next')}
                  className="opacity-70 hover:opacity-100"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={handleDownload}>
              <Download className="w-4 h-4 mr-2" />
              Download Full Size
            </Button>
            <Button variant="outline" onClick={handleShare}>
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
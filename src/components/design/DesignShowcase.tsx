
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Heart, 
  Share2, 
  Download, 
  Eye,
  Sparkles,
  Clock,
  User,
  ShoppingCart
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { designService } from '@/lib/designService';
import { toast } from 'sonner';

interface DesignData {
  id: string;
  prompt: string;
  enhancedPrompt?: string;
  imageUrl: string;
  style?: string;
  confidence?: number;
  marketingTags?: string[];
  createdAt?: string;
  userId?: string;
  likes?: number;
  views?: number;
  shares?: number;
}

interface DesignShowcaseProps {
  design: DesignData;
  showStats?: boolean;
  showActions?: boolean;
  onLike?: (designId: string) => void;
  onShare?: (design: DesignData) => void;
  onPurchase?: (design: DesignData) => void;
}

export const DesignShowcase = ({ 
  design, 
  showStats = true, 
  showActions = true,
  onLike,
  onShare,
  onPurchase 
}: DesignShowcaseProps) => {
  const [isLiked, setIsLiked] = useState(false);
  const [stats, setStats] = useState({
    likes: design.likes || 0,
    views: design.views || 0,
    shares: design.shares || 0
  });
  const [isLoading, setIsLoading] = useState(false);

  // Load user interaction state
  useEffect(() => {
    const loadUserInteractions = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user || !design.id) return;

        const { data: like } = await supabase
          .from('design_likes')
          .select('id')
          .eq('design_id', design.id)
          .eq('user_id', user.id)
          .single();

        setIsLiked(!!like);
      } catch (error) {
        console.error('Failed to load user interactions:', error);
      }
    };

    loadUserInteractions();
  }, [design.id]);

  // Handle like toggle
  const handleLike = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Please sign in to like designs');
        return;
      }

      setIsLoading(true);

      if (isLiked) {
        // Unlike
        await supabase
          .from('design_likes')
          .delete()
          .eq('design_id', design.id)
          .eq('user_id', user.id);

        setStats(prev => ({ ...prev, likes: prev.likes - 1 }));
        setIsLiked(false);
      } else {
        // Like
        await supabase
          .from('design_likes')
          .insert({
            design_id: design.id,
            user_id: user.id
          });

        setStats(prev => ({ ...prev, likes: prev.likes + 1 }));
        setIsLiked(true);
      }

      // Call parent callback
      if (onLike) {
        onLike(design.id);
      }

    } catch (error) {
      console.error('Like error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to update like';
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle share
  const handleShare = async () => {
    try {
      setIsLoading(true);

      // Increment share count
      await supabase
        .from('designs')
        .update({ 
          shares: (stats.shares || 0) + 1 
        })
        .eq('id', design.id);

      setStats(prev => ({ ...prev, shares: prev.shares + 1 }));

      // Share via Web Share API or fallback
      if (navigator.share) {
        await navigator.share({
          title: `Check out this design: ${design.prompt}`,
          text: `Amazing AI-generated design created with Promptheos`,
          url: window.location.href
        });
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Design link copied to clipboard!');
      }

      // Call parent callback
      if (onShare) {
        onShare(design);
      }

    } catch (error) {
      console.error('Share error:', error);
      toast.error('Failed to share design');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle download
  const handleDownload = async () => {
    try {
      setIsLoading(true);

      // Create download link
      const link = document.createElement('a');
      link.href = design.imageUrl;
      link.download = `promptheos-design-${design.id}.png`;
      link.target = '_blank';
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success('Design downloaded!');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download design');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle purchase
  const handlePurchase = () => {
    if (onPurchase) {
      onPurchase(design);
    } else {
      // Default behavior: navigate to product selection
      const params = new URLSearchParams({
        prompt: design.prompt,
        imageUrl: design.imageUrl
      });
      window.location.href = `/place?${params.toString()}`;
    }
  };

  // Format time ago
  const formatTimeAgo = (dateString?: string) => {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-gray-100">
        <img
          src={design.imageUrl}
          alt={design.prompt}
          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
        
        {/* Overlay badges */}
        <div className="absolute top-3 left-3 space-y-2">
          {design.confidence && design.confidence > 0.8 && (
            <Badge variant="secondary" className="bg-green-500/90 text-white">
              <Sparkles className="w-3 h-3 mr-1" />
              High Quality
            </Badge>
          )}
          
          {design.style && (
            <Badge variant="outline" className="bg-white/90">
              {design.style}
            </Badge>
          )}
        </div>

        {/* Stats overlay */}
        {showStats && (
          <div className="absolute top-3 right-3 space-y-1">
            {stats.views > 0 && (
              <div className="bg-black/70 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                <Eye className="w-3 h-3" />
                {stats.views}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        {/* Prompt */}
        <div>
          <h3 className="font-medium text-sm mb-1 line-clamp-2">
            {design.prompt}
          </h3>
          
          {design.enhancedPrompt && (
            <p className="text-xs text-gray-500 line-clamp-1">
              Enhanced: {design.enhancedPrompt}
            </p>
          )}
        </div>

        {/* Marketing tags */}
        {design.marketingTags && design.marketingTags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {design.marketingTags.slice(0, 3).map((tag, index) => (
              <Badge key={index} variant="outline" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        {/* Meta info */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-1">
            <User className="w-3 h-3" />
            <span>AI Generated</span>
          </div>
          
          {design.createdAt && (
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>{formatTimeAgo(design.createdAt)}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        {showActions && (
          <div className="flex items-center justify-between pt-2 border-t">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLike}
                disabled={isLoading}
                className={`p-2 ${isLiked ? 'text-red-500' : 'text-gray-500'}`}
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                <span className="ml-1 text-xs">{stats.likes}</span>
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleShare}
                disabled={isLoading}
                className="p-2 text-gray-500"
              >
                <Share2 className="w-4 h-4" />
                <span className="ml-1 text-xs">{stats.shares}</span>
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleDownload}
                disabled={isLoading}
                className="p-2 text-gray-500"
              >
                <Download className="w-4 h-4" />
              </Button>
            </div>

            <Button
              onClick={handlePurchase}
              size="sm"
              className="text-xs"
            >
              <ShoppingCart className="w-3 h-3 mr-1" />
              Buy Now
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
};

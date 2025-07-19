
import React, { useState, useEffect } from 'react';
import { FamousDesign as FamousDesignType } from '@/data/famousDesigns';
import { famousDesignsService } from '@/services/famousDesignsService';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heart, Share2, Download, Eye, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

export const FamousDesignsGallery = () => {
  const [designs, setDesigns] = useState<FamousDesignType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadDesigns = async () => {
      try {
        setLoading(true);
        const famousDesigns = await famousDesignsService.getFamousDesigns();
        setDesigns(famousDesigns);
        setError(null);
      } catch (err) {
        console.error('Failed to load famous designs:', err);
        setError('Failed to load designs. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    loadDesigns();
  }, []);

  const handleLike = async (designId: string) => {
    try {
      await famousDesignsService.likeDesign(designId);
      toast.success('Added to favorites!');
      
      // Update local state
      setDesigns(prevDesigns =>
        prevDesigns.map(design =>
          design.id === designId
            ? { ...design, likes: design.likes + 1 }
            : design
        )
      );
    } catch (error) {
      console.error('Failed to like design:', error);
      toast.error('Failed to add to favorites');
    }
  };

  const handleShare = async (design: FamousDesignType) => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: design.title,
          text: `Check out this amazing design: ${design.title} by ${design.artist}`,
          url: window.location.href
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Link copied to clipboard!');
      }
    } catch (error) {
      console.error('Failed to share:', error);
      toast.error('Failed to share design');
    }
  };

  const handleDownload = async (design: FamousDesignType) => {
    try {
      const response = await fetch(design.imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${design.title.replace(/\s+/g, '-').toLowerCase()}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Design downloaded!');
    } catch (error) {
      console.error('Failed to download:', error);
      toast.error('Failed to download design');
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <Card key={i} className="p-4 animate-pulse">
            <div className="aspect-square bg-gray-200 rounded-lg mb-4"></div>
            <div className="h-4 bg-gray-200 rounded mb-2"></div>
            <div className="h-3 bg-gray-200 rounded mb-4"></div>
            <div className="flex gap-2">
              <div className="h-8 bg-gray-200 rounded flex-1"></div>
              <div className="h-8 w-8 bg-gray-200 rounded"></div>
              <div className="h-8 w-8 bg-gray-200 rounded"></div>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600 mb-4">{error}</p>
        <Button onClick={() => setLoading(true)}>
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Famous Designs Gallery</h2>
        <p className="text-gray-600">Explore iconic designs that shaped culture and fashion</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {designs.map((design) => (
          <Card key={design.id} className="overflow-hidden hover:shadow-lg transition-shadow">
            <div className="aspect-square relative group">
              <img
                src={design.imageUrl}
                alt={design.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.src = '/placeholder.svg';
                }}
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleDownload(design)}
                  className="bg-white/90 hover:bg-white"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View Details
                </Button>
              </div>
            </div>
            
            <div className="p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-lg text-gray-900">{design.title}</h3>
                  <p className="text-sm text-gray-600">by {design.artist}</p>
                </div>
                <Badge variant="secondary" className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  {design.year}
                </Badge>
              </div>
              
              <p className="text-sm text-gray-700 mb-4 line-clamp-2">{design.description}</p>
              
              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleLike(design.id)}
                    className="flex items-center gap-1"
                  >
                    <Heart className="w-4 h-4" />
                    {design.likes}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleShare(design)}
                  >
                    <Share2 className="w-4 h-4" />
                  </Button>
                </div>
                
                <Button
                  size="sm"
                  onClick={() => handleDownload(design)}
                  className="flex items-center gap-1"
                >
                  <Download className="w-4 h-4" />
                  Download
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

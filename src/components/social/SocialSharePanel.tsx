import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { ShareData } from './QuickShare';
import { 
  Share2, 
  Instagram, 
  Twitter, 
  Facebook, 
  Copy, 
  Download,
  Sparkles,
  Eye,
  Heart,
  MessageCircle
} from 'lucide-react';

interface SocialSharePanelProps {
  designUrl: string;
  designTitle?: string;
  prompt?: string;
  onShare?: (platform: string, shareData: ShareData) => void;
  showAnalytics?: boolean;
}

interface ShareOptions {
  includeWatermark: boolean;
  includeBranding: boolean;
  includePrompt: boolean;
  customMessage: string;
  shareType: 'design' | 'mockup' | 'process';
}

export const SocialSharePanel: React.FC<SocialSharePanelProps> = ({
  designUrl,
  designTitle = 'My AI-Generated Design',
  prompt = '',
  onShare,
  showAnalytics = false
}) => {
  const [shareOptions, setShareOptions] = useState<ShareOptions>({
    includeWatermark: true,
    includeBranding: true,
    includePrompt: true,
    customMessage: '',
    shareType: 'design'
  });
  const [isGeneratingShareImage, setIsGeneratingShareImage] = useState(false);
  const [shareImageUrl, setShareImageUrl] = useState<string | null>(null);
  const [shareStats, setShareStats] = useState({
    views: 0,
    likes: 0,
    shares: 0,
    comments: 0
  });

  const { toast } = useToast();

  const generateShareImage = async () => {
    setIsGeneratingShareImage(true);
    
    try {
      // Create a canvas to generate the branded share image
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('Canvas context not available');
      }

      // Set canvas size for social media (1080x1080 for Instagram)
      canvas.width = 1080;
      canvas.height = 1080;

      // Background gradient
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, '#f8f9fa');
      gradient.addColorStop(1, '#e9ecef');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Load and draw the design image
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = designUrl;
      });

      // Calculate image dimensions to fit nicely
      const maxSize = 700;
      const aspectRatio = img.width / img.height;
      let drawWidth = maxSize;
      let drawHeight = maxSize;

      if (aspectRatio > 1) {
        drawHeight = maxSize / aspectRatio;
      } else {
        drawWidth = maxSize * aspectRatio;
      }

      // Center the image
      const x = (canvas.width - drawWidth) / 2;
      const y = (canvas.height - drawHeight) / 2 - 50;

      // Draw the design with shadow
      ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetX = 5;
      ctx.shadowOffsetY = 5;
      ctx.drawImage(img, x, y, drawWidth, drawHeight);

      // Reset shadow
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;

      // Add branding if enabled
      if (shareOptions.includeBranding) {
        // Fashai Brand Forge logo/text
        ctx.fillStyle = '#1a1a1a';
        ctx.font = 'bold 36px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Fashai Brand Forge', canvas.width / 2, y + drawHeight + 80);

        // Tagline
        ctx.fillStyle = '#666';
        ctx.font = '24px Arial';
        ctx.fillText('AI-Powered Creative Marketplace', canvas.width / 2, y + drawHeight + 120);
      }

      // Add watermark if enabled
      if (shareOptions.includeWatermark) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.font = '16px Arial';
        ctx.textAlign = 'right';
        ctx.fillText('Made with Fashai', canvas.width - 20, canvas.height - 20);
      }

      // Add prompt if enabled and provided
      if (shareOptions.includePrompt && prompt) {
        ctx.fillStyle = '#333';
        ctx.font = '20px Arial';
        ctx.textAlign = 'center';
        
        // Word wrap the prompt
        const words = prompt.split(' ');
        const lines = [];
        let currentLine = '';
        
        for (const word of words) {
          const testLine = currentLine + (currentLine ? ' ' : '') + word;
          const metrics = ctx.measureText(testLine);
          
          if (metrics.width > canvas.width - 100) {
            lines.push(currentLine);
            currentLine = word;
          } else {
            currentLine = testLine;
          }
        }
        if (currentLine) lines.push(currentLine);

        // Draw the prompt lines
        const startY = 80;
        lines.slice(0, 3).forEach((line, index) => {
          ctx.fillText(line, canvas.width / 2, startY + (index * 30));
        });
      }

      // Convert canvas to blob and create URL
      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((blob) => resolve(blob!), 'image/png');
      });
      
      const shareUrl = URL.createObjectURL(blob);
      setShareImageUrl(shareUrl);
      
      toast({
        title: "Share Image Generated!",
        description: "Your branded share image is ready for social media",
      });

    } catch (error) {
      console.error('Share image generation failed:', error);
      toast({
        title: "Generation Failed",
        description: "Could not generate share image. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsGeneratingShareImage(false);
    }
  };

  const shareToInstagram = () => {
    if (!shareImageUrl) {
      generateShareImage();
      return;
    }

    // Create Instagram share message
    const message = shareOptions.customMessage || 
      `Check out this amazing AI-generated design! ${shareOptions.includePrompt && prompt ? `\n\nPrompt: "${prompt}"` : ''}\n\n#AIArt #FashaiBrandForge #CreativeAI #PrintOnDemand #DesignInspiration`;

    // For mobile, try to open Instagram app
    if (navigator.userAgent.match(/Android|iPhone|iPad|iPod/i)) {
      window.open(`instagram://library?AssetPath=${encodeURIComponent(shareImageUrl)}`, '_blank');
    } else {
      // For desktop, copy message and open Instagram web
      navigator.clipboard.writeText(message);
      window.open('https://www.instagram.com/', '_blank');
      toast({
        title: "Instagram Ready!",
        description: "Caption copied to clipboard. Upload the image to Instagram.",
      });
    }

    if (onShare) {
      onShare('instagram', { message, imageUrl: shareImageUrl });
    }
  };

  const shareToTwitter = () => {
    const message = shareOptions.customMessage || 
      `Just created this amazing design with AI! ${shareOptions.includePrompt && prompt ? `\n\nPrompt: "${prompt}"` : ''}\n\n#AIArt #FashaiBrandForge #CreativeAI`;

    const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}&url=${encodeURIComponent(window.location.href)}`;
    window.open(tweetUrl, '_blank');

    if (onShare) {
      onShare('twitter', { message, url: tweetUrl });
    }
  };

  const shareToFacebook = () => {
    const message = shareOptions.customMessage || 
      `Check out this AI-generated design I created on Fashai Brand Forge!`;

    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}&quote=${encodeURIComponent(message)}`;
    window.open(fbUrl, '_blank');

    if (onShare) {
      onShare('facebook', { message, url: fbUrl });
    }
  };

  const copyShareLink = () => {
    const shareText = `Check out this amazing AI-generated design!\n\n${window.location.href}\n\n${shareOptions.includePrompt && prompt ? `Prompt: "${prompt}"\n\n` : ''}Made with Fashai Brand Forge - AI-Powered Creative Marketplace`;
    
    navigator.clipboard.writeText(shareText);
    toast({
      title: "Link Copied!",
      description: "Share link copied to clipboard",
    });

    if (onShare) {
      onShare('clipboard', { text: shareText });
    }
  };

  const downloadShareImage = () => {
    if (!shareImageUrl) return;

    const link = document.createElement('a');
    link.href = shareImageUrl;
    link.download = `fashai-design-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Share2 className="w-5 h-5 text-blue-600" />
          Share Your Design
        </CardTitle>
        <p className="text-sm text-gray-600">
          Share your AI-generated design with the world and drive viral growth
        </p>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Share Options */}
        <Card className="border-dashed">
          <CardHeader className="pb-3">
            <Label className="text-sm font-medium flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              Share Options
            </Label>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="watermark" className="text-sm">Include Watermark</Label>
                <Switch
                  id="watermark"
                  checked={shareOptions.includeWatermark}
                  onCheckedChange={(checked) => setShareOptions(prev => ({...prev, includeWatermark: checked}))}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="branding" className="text-sm">Include Branding</Label>
                <Switch
                  id="branding"
                  checked={shareOptions.includeBranding}
                  onCheckedChange={(checked) => setShareOptions(prev => ({...prev, includeBranding: checked}))}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="prompt" className="text-sm">Include Prompt</Label>
                <Switch
                  id="prompt"
                  checked={shareOptions.includePrompt}
                  onCheckedChange={(checked) => setShareOptions(prev => ({...prev, includePrompt: checked}))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="custom-message" className="text-sm">Custom Message</Label>
              <Textarea
                id="custom-message"
                placeholder="Add your own message to the share..."
                value={shareOptions.customMessage}
                onChange={(e) => setShareOptions(prev => ({...prev, customMessage: e.target.value}))}
                className="min-h-[80px]"
              />
            </div>
          </CardContent>
        </Card>

        {/* Share Image Preview */}
        {shareImageUrl && (
          <Card className="border-green-200 bg-green-50">
            <CardContent className="pt-4">
              <div className="text-center">
                <Label className="text-sm font-medium text-green-800 mb-2 block">
                  Share Image Preview
                </Label>
                <img 
                  src={shareImageUrl} 
                  alt="Share preview" 
                  className="max-w-full h-64 object-contain mx-auto rounded-lg border border-green-200"
                />
                <Button
                  onClick={downloadShareImage}
                  variant="outline"
                  size="sm"
                  className="mt-2 text-green-700 border-green-300"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Image
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Social Media Platforms */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button
            onClick={shareToInstagram}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
            disabled={isGeneratingShareImage}
          >
            <Instagram className="w-4 h-4" />
            Share to Instagram
          </Button>

          <Button
            onClick={shareToTwitter}
            className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white"
          >
            <Twitter className="w-4 h-4" />
            Share to Twitter
          </Button>

          <Button
            onClick={shareToFacebook}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Facebook className="w-4 h-4" />
            Share to Facebook
          </Button>

          <Button
            onClick={copyShareLink}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Copy className="w-4 h-4" />
            Copy Link
          </Button>
        </div>

        {/* Generate Share Image Button */}
        {!shareImageUrl && (
          <Button
            onClick={generateShareImage}
            disabled={isGeneratingShareImage}
            className="w-full gold-gradient hover:gold-glow text-promptheos-charcoal font-semibold"
          >
            {isGeneratingShareImage ? 'Generating...' : 'Generate Share Image'}
          </Button>
        )}

        {/* Share Analytics */}
        {showAnalytics && (
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="pt-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div className="space-y-1">
                  <div className="flex items-center justify-center gap-1">
                    <Eye className="w-4 h-4 text-blue-600" />
                    <span className="text-sm text-blue-600">Views</span>
                  </div>
                  <div className="text-2xl font-bold text-blue-800">{shareStats.views}</div>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-center gap-1">
                    <Heart className="w-4 h-4 text-red-600" />
                    <span className="text-sm text-red-600">Likes</span>
                  </div>
                  <div className="text-2xl font-bold text-red-800">{shareStats.likes}</div>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-center gap-1">
                    <Share2 className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-600">Shares</span>
                  </div>
                  <div className="text-2xl font-bold text-green-800">{shareStats.shares}</div>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-center gap-1">
                    <MessageCircle className="w-4 h-4 text-purple-600" />
                    <span className="text-sm text-purple-600">Comments</span>
                  </div>
                  <div className="text-2xl font-bold text-purple-800">{shareStats.comments}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Viral Growth Tips */}
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="pt-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-yellow-800">💡 Viral Growth Tips</Label>
              <ul className="text-xs text-yellow-700 space-y-1">
                <li>• Share your design process - people love behind-the-scenes content</li>
                <li>• Use trending hashtags relevant to your design style</li>
                <li>• Post at optimal times when your audience is most active</li>
                <li>• Engage with comments and share user-generated content</li>
                <li>• Create carousel posts showing design variations</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </CardContent>
    </Card>
  );
};
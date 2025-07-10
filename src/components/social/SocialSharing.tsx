import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { 
  Share2, 
  Copy, 
  Download, 
  Eye, 
  Heart, 
  MessageCircle, 
  Send, 
  Link, 
  Facebook, 
  Twitter, 
  Instagram, 
  Linkedin, 
  Mail,
  QrCode,
  ExternalLink,
  Users,
  Zap,
  Crown,
  Gift,
  Star,
  TrendingUp,
  Globe,
  Smartphone,
  Monitor,
  Camera,
  Video,
  Image as ImageIcon,
  FileText,
  Palette
} from 'lucide-react';

interface SocialSharingProps {
  designId: string;
  designTitle: string;
  designDescription?: string;
  designImageUrl: string;
  mockupImageUrl?: string;
  creatorName: string;
  creatorId: string;
  designTags?: string[];
  onShare?: (platform: string, data: Record<string, unknown>) => void;
  showReferralRewards?: boolean;
  shareUrl?: string;
}

interface ShareOption {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
  description: string;
  enabled: boolean;
}

interface ShareTemplate {
  id: string;
  platform: string;
  title: string;
  description: string;
  hashtags: string[];
  template: string;
}

export const SocialSharing: React.FC<SocialSharingProps> = ({
  designId,
  designTitle,
  designDescription = '',
  designImageUrl,
  mockupImageUrl,
  creatorName,
  creatorId,
  designTags = [],
  onShare,
  showReferralRewards = true,
  shareUrl
}) => {
  const { toast } = useToast();

  // State management
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [shareMessage, setShareMessage] = useState('');
  const [shareTemplate, setShareTemplate] = useState<string>('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [shareStats, setShareStats] = useState({
    views: 0,
    shares: 42,
    likes: 156,
    saves: 89
  });

  const baseUrl = shareUrl || window.location.origin;
  const fullShareUrl = `${baseUrl}/design/${designId}?ref=${creatorId}`;

  // Social platform configurations
  const shareOptions: ShareOption[] = [
    {
      id: 'twitter',
      name: 'Twitter',
      icon: <Twitter className="w-5 h-5" />,
      color: 'bg-blue-500',
      description: 'Share with your followers',
      enabled: true
    },
    {
      id: 'facebook',
      name: 'Facebook',
      icon: <Facebook className="w-5 h-5" />,
      color: 'bg-blue-600',
      description: 'Post to your timeline',
      enabled: true
    },
    {
      id: 'instagram',
      name: 'Instagram',
      icon: <Instagram className="w-5 h-5" />,
      color: 'bg-gradient-to-r from-purple-500 to-pink-500',
      description: 'Share to stories (copy link)',
      enabled: true
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      icon: <Linkedin className="w-5 h-5" />,
      color: 'bg-blue-700',
      description: 'Professional network',
      enabled: true
    },
    {
      id: 'email',
      name: 'Email',
      icon: <Mail className="w-5 h-5" />,
      color: 'bg-gray-600',
      description: 'Send via email',
      enabled: true
    },
    {
      id: 'link',
      name: 'Copy Link',
      icon: <Link className="w-5 h-5" />,
      color: 'bg-green-600',
      description: 'Copy shareable link',
      enabled: true
    }
  ];

  // Pre-built sharing templates
  const shareTemplates: ShareTemplate[] = [
    {
      id: 'creative',
      platform: 'general',
      title: 'Check out this amazing design!',
      description: 'Just discovered this incredible design on FashAI Brand Forge',
      hashtags: ['design', 'creative', 'ai', 'fashion'],
      template: `🎨 Check out this amazing design: "${designTitle}" by ${creatorName}!\n\nCreated with AI-powered tools ✨\n\n#design #creative #ai #fashion #print`
    },
    {
      id: 'artist-promo',
      platform: 'general', 
      title: 'Supporting amazing creators',
      description: 'Supporting talented creators on FashAI Brand Forge',
      hashtags: ['creator', 'support', 'art', 'community'],
      template: `🌟 Supporting amazing creator ${creatorName}!\n\nTheir design "${designTitle}" is absolutely stunning 🔥\n\nCheck it out and show some love! 💙\n\n#creator #support #art #community`
    },
    {
      id: 'product-focused',
      platform: 'general',
      title: 'Perfect for print-on-demand',
      description: 'Great design for custom products',
      hashtags: ['printing', 'merch', 'custom', 'products'],
      template: `📦 Found the perfect design for custom merch!\n\n"${designTitle}" would look amazing on:\n🎽 T-shirts\n👕 Hoodies\n☕ Mugs\n📱 Phone cases\n\nBy talented creator ${creatorName}\n\n#printing #merch #custom #products`
    },
    {
      id: 'viral-style',
      platform: 'general',
      title: 'This is trending!',
      description: 'Trending design everyone is talking about',
      hashtags: ['trending', 'viral', 'popular', 'hot'],
      template: `🔥 This design is TRENDING right now!\n\n"${designTitle}" by ${creatorName}\n\nEveryone's talking about it! Don't miss out 👀\n\n#trending #viral #popular #hot #design`
    }
  ];

  const generateShareUrl = (platform: string) => {
    const encodedUrl = encodeURIComponent(fullShareUrl);
    const encodedTitle = encodeURIComponent(designTitle);
    const encodedDescription = encodeURIComponent(shareMessage || `Check out this amazing design "${designTitle}" by ${creatorName}!`);
    
    switch (platform) {
      case 'twitter':
        return `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodeURIComponent(shareMessage)}&hashtags=${designTags.join(',')}`;
      case 'facebook':
        return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedDescription}`;
      case 'linkedin':
        return `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}&title=${encodedTitle}&summary=${encodedDescription}`;
      case 'email':
        return `mailto:?subject=${encodedTitle}&body=${encodedDescription}%0A%0A${encodedUrl}`;
      default:
        return fullShareUrl;
    }
  };

  const handleShare = async (platform: string) => {
    if (platform === 'link') {
      await handleCopyLink();
      return;
    }

    if (platform === 'instagram') {
      // Instagram doesn't support direct sharing, so copy link
      await handleCopyLink();
      toast({
        title: "Link Copied for Instagram",
        description: "Add this link to your Instagram story or bio",
        duration: 4000
      });
      return;
    }

    if (navigator.share && ['twitter', 'facebook', 'linkedin'].includes(platform)) {
      try {
        await navigator.share({
          title: designTitle,
          text: shareMessage || `Check out this amazing design "${designTitle}" by ${creatorName}!`,
          url: fullShareUrl
        });
        
        recordShare(platform);
        return;
      } catch (error) {
        // Fallback to URL-based sharing
      }
    }

    // URL-based sharing
    const shareUrlForPlatform = generateShareUrl(platform);
    window.open(shareUrlForPlatform, '_blank', 'width=600,height=400');
    recordShare(platform);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(fullShareUrl);
      toast({
        title: "Link Copied!",
        description: "Share link has been copied to your clipboard",
        duration: 3000
      });
      recordShare('link');
    } catch (error) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = fullShareUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      
      toast({
        title: "Link Copied!",
        description: "Share link has been copied to your clipboard",
        duration: 3000
      });
      recordShare('link');
    }
  };

  const recordShare = (platform: string) => {
    setShareStats(prev => ({
      ...prev,
      shares: prev.shares + 1
    }));

    if (onShare) {
      onShare(platform, {
        designId,
        platform,
        shareUrl: fullShareUrl,
        message: shareMessage,
        timestamp: new Date().toISOString()
      });
    }

    toast({
      title: "Shared Successfully!",
      description: `Design shared on ${platform.charAt(0).toUpperCase() + platform.slice(1)}`,
      duration: 3000
    });
  };

  const applyTemplate = (template: ShareTemplate) => {
    setShareMessage(template.template);
    setShareTemplate(template.id);
  };

  const downloadShareImage = async () => {
    const imageUrl = mockupImageUrl || designImageUrl;
    
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `${designTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_share.jpg`;
      link.click();
      
      URL.revokeObjectURL(url);
      
      toast({
        title: "Image Downloaded",
        description: "Share image downloaded successfully",
        duration: 3000
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Unable to download image. Please try again.",
        variant: "destructive",
        duration: 3000
      });
    }
  };

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2"
      >
        <Share2 className="w-4 h-4" />
        Share Design
        {shareStats.shares > 0 && (
          <Badge variant="secondary" className="ml-1">
            {shareStats.shares}
          </Badge>
        )}
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Share2 className="w-5 h-5" />
              Share "{designTitle}"
            </DialogTitle>
            <DialogDescription>
              Share this amazing design by {creatorName} with your network
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Design Preview */}
            <div className="flex gap-4 p-4 bg-gray-50 rounded-lg">
              <img
                src={mockupImageUrl || designImageUrl}
                alt={designTitle}
                className="w-20 h-20 object-cover rounded-lg"
              />
              <div className="flex-1">
                <h3 className="font-semibold">{designTitle}</h3>
                <p className="text-sm text-gray-600 mb-2">by {creatorName}</p>
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    {shareStats.views.toLocaleString()} views
                  </span>
                  <span className="flex items-center gap-1">
                    <Heart className="w-3 h-3" />
                    {shareStats.likes} likes
                  </span>
                  <span className="flex items-center gap-1">
                    <Share2 className="w-3 h-3" />
                    {shareStats.shares} shares
                  </span>
                </div>
              </div>
            </div>

            {/* Share Message */}
            <div>
              <label className="text-sm font-medium mb-2 block">
                Share Message
              </label>
              <Textarea
                placeholder="Add a personal message to your share..."
                value={shareMessage}
                onChange={(e) => setShareMessage(e.target.value)}
                className="min-h-[100px]"
              />
              
              {/* Message Templates */}
              <div className="mt-3">
                <label className="text-xs font-medium text-gray-600 mb-2 block">
                  Quick Templates
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {shareTemplates.map((template) => (
                    <Button
                      key={template.id}
                      variant="outline"
                      size="sm"
                      onClick={() => applyTemplate(template)}
                      className={`text-left justify-start ${
                        shareTemplate === template.id ? 'border-blue-500 bg-blue-50' : ''
                      }`}
                    >
                      <div>
                        <div className="font-medium text-xs">{template.title}</div>
                        <div className="text-xs text-gray-500">{template.description}</div>
                      </div>
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            {/* Share Platforms */}
            <div>
              <label className="text-sm font-medium mb-3 block">
                Choose Platform
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {shareOptions.map((option) => (
                  <Button
                    key={option.id}
                    variant="outline"
                    onClick={() => handleShare(option.id)}
                    disabled={!option.enabled}
                    className="h-auto p-4 flex flex-col items-center gap-2 hover:scale-105 transition-transform"
                  >
                    <div className={`w-10 h-10 rounded-full ${option.color} flex items-center justify-center text-white`}>
                      {option.icon}
                    </div>
                    <div className="text-center">
                      <div className="font-medium text-sm">{option.name}</div>
                      <div className="text-xs text-gray-500">{option.description}</div>
                    </div>
                  </Button>
                ))}
              </div>
            </div>

            {/* Referral Rewards */}
            {showReferralRewards && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Gift className="w-4 h-4" />
                    Earn Rewards for Sharing
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                      <div>
                        <div className="font-medium text-green-900">Creator Bonus</div>
                        <div className="text-sm text-green-700">Earn 5% when people buy through your shares</div>
                      </div>
                      <Crown className="w-5 h-5 text-green-600" />
                    </div>
                    
                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                      <div>
                        <div className="font-medium text-blue-900">Viral Bonus</div>
                        <div className="text-sm text-blue-700">+$1 for every 100 shares your content gets</div>
                      </div>
                      <TrendingUp className="w-5 h-5 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Advanced Options */}
            <div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="mb-3"
              >
                {showAdvanced ? 'Hide' : 'Show'} Advanced Options
              </Button>
              
              {showAdvanced && (
                <div className="space-y-4 p-4 border border-gray-200 rounded-lg">
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      variant="outline"
                      onClick={downloadShareImage}
                      className="flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Download Image
                    </Button>
                    
                    <Button
                      variant="outline"
                      onClick={() => {
                        const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(fullShareUrl)}`;
                        window.open(qrCodeUrl, '_blank');
                      }}
                      className="flex items-center gap-2"
                    >
                      <QrCode className="w-4 h-4" />
                      QR Code
                    </Button>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Direct Share URL
                    </label>
                    <div className="flex gap-2">
                      <Input
                        value={fullShareUrl}
                        readOnly
                        className="font-mono text-sm"
                      />
                      <Button
                        variant="outline"
                        onClick={handleCopyLink}
                        className="flex-shrink-0"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="text-xs text-gray-500">
                    <p>💡 Pro tip: Shares with personal messages get 3x more engagement!</p>
                    <p>🎯 Tag relevant communities and use trending hashtags for better reach</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Close
            </Button>
            <Button onClick={() => handleShare('link')}>
              <Share2 className="w-4 h-4 mr-2" />
              Quick Share
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
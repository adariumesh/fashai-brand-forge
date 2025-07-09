import React from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { 
  Twitter, 
  Facebook, 
  Instagram, 
  Copy, 
  Share2 
} from 'lucide-react';

interface ShareData { message?: string; url?: string; text?: string; }

interface QuickShareProps {
  designUrl: string;
  designTitle?: string;
  prompt?: string;
  onShare?: (platform: string, shareData: ShareData) => void;
}

export const QuickShare: React.FC<QuickShareProps> = ({
  designUrl,
  designTitle = 'Check out my AI design!',
  prompt = '',
  onShare
}) => {
  const { toast } = useToast();

  const shareToTwitter = () => {
    const message = `${designTitle} ${prompt ? `\n\nPrompt: "${prompt}"` : ''}\n\n#AIArt #FashaiBrandForge #CreativeAI`;
    const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}&url=${encodeURIComponent(window.location.href)}`;
    window.open(tweetUrl, '_blank');
    
    if (onShare) {
      onShare('twitter', { message, url: tweetUrl });
    }
  };

  const shareToFacebook = () => {
    const message = `${designTitle} - Made with Fashai Brand Forge`;
    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}&quote=${encodeURIComponent(message)}`;
    window.open(fbUrl, '_blank');
    
    if (onShare) {
      onShare('facebook', { message, url: fbUrl });
    }
  };

  const shareToInstagram = () => {
    const message = `${designTitle}${prompt ? `\n\nPrompt: "${prompt}"` : ''}\n\n#AIArt #FashaiBrandForge #CreativeAI #PrintOnDemand`;
    
    // Copy message to clipboard for Instagram
    navigator.clipboard.writeText(message);
    
    toast({
      title: "Instagram Ready!",
      description: "Caption copied to clipboard. Now upload your image to Instagram!",
    });
    
    // Open Instagram web
    window.open('https://www.instagram.com/', '_blank');
    
    if (onShare) {
      onShare('instagram', { message });
    }
  };

  const copyShareLink = () => {
    const shareText = `${designTitle}\n\n${window.location.href}\n\n${prompt ? `Prompt: "${prompt}"\n\n` : ''}Made with Fashai Brand Forge 🎨`;
    
    navigator.clipboard.writeText(shareText);
    toast({
      title: "Link Copied!",
      description: "Share link copied to clipboard",
    });

    if (onShare) {
      onShare('clipboard', { text: shareText });
    }
  };

  return (
    <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
      <div className="flex items-center gap-2 mr-2">
        <Share2 className="w-4 h-4 text-gray-600" />
        <span className="text-sm text-gray-600 font-medium">Share:</span>
      </div>
      
      <div className="flex items-center gap-2">
        <Button
          onClick={shareToTwitter}
          size="sm"
          variant="outline"
          className="h-8 px-3 text-blue-500 border-blue-200 hover:bg-blue-50"
        >
          <Twitter className="w-4 h-4" />
        </Button>
        
        <Button
          onClick={shareToFacebook}
          size="sm"
          variant="outline"
          className="h-8 px-3 text-blue-600 border-blue-200 hover:bg-blue-50"
        >
          <Facebook className="w-4 h-4" />
        </Button>
        
        <Button
          onClick={shareToInstagram}
          size="sm"
          variant="outline"
          className="h-8 px-3 text-pink-500 border-pink-200 hover:bg-pink-50"
        >
          <Instagram className="w-4 h-4" />
        </Button>
        
        <Button
          onClick={copyShareLink}
          size="sm"
          variant="outline"
          className="h-8 px-3 text-gray-500 border-gray-200 hover:bg-gray-50"
        >
          <Copy className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};
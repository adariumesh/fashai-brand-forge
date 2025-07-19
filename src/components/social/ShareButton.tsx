
import React from 'react';
import { Button } from '@/components/ui/button';

interface ShareButtonProps {
  designUrl?: string;
  title?: string;
  designTitle?: string;
  prompt?: string;
  platform?: 'twitter' | 'facebook' | 'instagram';
  variant?: string;
  onShare?: (platform: string, shareData: any) => void;
}

export const ShareButton: React.FC<ShareButtonProps> = ({ 
  designUrl, 
  title, 
  designTitle, 
  prompt, 
  platform,
  variant,
  onShare 
}) => {
  const handleShare = () => {
    if (onShare) {
      onShare(platform || 'social', { designUrl, title: designTitle || title, prompt });
    }
  };

  return (
    <Button 
      variant={variant as any || "outline"} 
      size="sm" 
      onClick={handleShare}
      disabled={!designUrl}
    >
      {designUrl ? `Share to ${platform || 'Social'}` : `Share to ${platform || 'Social'} (Coming Soon)`}
    </Button>
  );
};

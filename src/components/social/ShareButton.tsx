import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { SocialSharePanel } from './SocialSharePanel';
import { Share2 } from 'lucide-react';
import { ShareData } from './QuickShare';

interface ShareButtonProps {
  designUrl: string;
  designTitle?: string;
  prompt?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  onShare?: (platform: string, shareData: ShareData) => void;
}

export const ShareButton: React.FC<ShareButtonProps> = ({
  designUrl,
  designTitle,
  prompt,
  variant = 'default',
  size = 'md',
  showText = true,
  onShare
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleShare = (platform: string, shareData: ShareData) => {
    if (onShare) {
      onShare(platform, shareData);
    }
    
    // Track share event
    console.log(`Design shared to ${platform}:`, shareData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant={variant}
          size={size}
          className={`flex items-center gap-2 ${
            variant === 'default' 
              ? 'bg-blue-600 hover:bg-blue-700 text-white' 
              : ''
          }`}
        >
          <Share2 className="w-4 h-4" />
          {showText && 'Share'}
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Share Your Design</DialogTitle>
        </DialogHeader>
        
        <SocialSharePanel
          designUrl={designUrl}
          designTitle={designTitle}
          prompt={prompt}
          onShare={handleShare}
          showAnalytics={false}
        />
      </DialogContent>
    </Dialog>
  );
};
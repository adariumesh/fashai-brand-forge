
import React from 'react';
import { Button } from '@/components/ui/button';

interface QuickShareProps {
  designUrl?: string;
  title?: string;
  designTitle?: string;
  prompt?: string;
  onShare?: (platform: string, shareData: any) => void;
}

export const QuickShare: React.FC<QuickShareProps> = ({ 
  designUrl, 
  title, 
  designTitle, 
  prompt, 
  onShare 
}) => {
  const handleShare = () => {
    if (onShare) {
      onShare('quick', { designUrl, title: designTitle || title, prompt });
    }
  };

  return (
    <div className="flex gap-2">
      <Button 
        variant="outline" 
        size="sm" 
        onClick={handleShare}
        disabled={!designUrl}
      >
        {designUrl ? 'Quick Share' : 'Share (Coming Soon)'}
      </Button>
    </div>
  );
};

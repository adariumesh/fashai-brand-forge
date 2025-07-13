import React from 'react';
import { Button } from '@/components/ui/button';

interface ShareButtonProps {
  designUrl?: string;
  title?: string;
  platform?: 'twitter' | 'facebook' | 'instagram';
}

export const ShareButton: React.FC<ShareButtonProps> = ({ designUrl, title, platform }) => {
  return (
    <Button variant="outline" size="sm" disabled>
      Share to {platform || 'Social'} (Coming Soon)
    </Button>
  );
};
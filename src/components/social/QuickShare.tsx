import React from 'react';
import { Button } from '@/components/ui/button';

interface QuickShareProps {
  designUrl?: string;
  title?: string;
}

export const QuickShare: React.FC<QuickShareProps> = ({ designUrl, title }) => {
  return (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" disabled>
        Share (Coming Soon)
      </Button>
    </div>
  );
};
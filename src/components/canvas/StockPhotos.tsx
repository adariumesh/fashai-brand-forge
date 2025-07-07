
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Image } from 'lucide-react';

interface StockPhotosProps {
  onPhotoSelect: (url: string) => void;
}

export const StockPhotos: React.FC<StockPhotosProps> = ({ onPhotoSelect }) => {
  return (
    <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
      <CardHeader>
        <CardTitle className="text-[var(--color-text-primary)] text-title flex items-center gap-[var(--space-2)]">
          <Image className="h-5 w-5 text-[var(--color-accent-600)]" />
          Stock Photos (Coming Soon)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-[var(--color-text-muted)]">
          Integration with stock photo services will be available in a future update.
        </p>
      </CardContent>
    </Card>
  );
};

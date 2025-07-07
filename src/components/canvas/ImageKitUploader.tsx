
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload } from 'lucide-react';

interface ImageKitUploaderProps {
  onImageUpload: (url: string) => void;
}

export const ImageKitUploader: React.FC<ImageKitUploaderProps> = ({ onImageUpload }) => {
  return (
    <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
      <CardHeader>
        <CardTitle className="text-[var(--color-text-primary)] text-title flex items-center gap-[var(--space-2)]">
          <Upload className="h-5 w-5 text-[var(--color-accent-600)]" />
          Cloud Upload (Coming Soon)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-[var(--color-text-muted)]">
          Cloud-based image upload and optimization will be available in a future update.
        </p>
      </CardContent>
    </Card>
  );
};

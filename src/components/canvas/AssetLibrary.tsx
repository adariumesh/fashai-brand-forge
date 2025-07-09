
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FolderOpen } from 'lucide-react';

interface Asset {
  id: string;
  url: string;
  name: string;
}

interface AssetLibraryProps {
  onAssetSelect: (asset: Asset) => void;
}

export const AssetLibrary: React.FC<AssetLibraryProps> = ({ onAssetSelect }) => {
  return (
    <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
      <CardHeader>
        <CardTitle className="text-[var(--color-text-primary)] text-title flex items-center gap-[var(--space-2)]">
          <FolderOpen className="h-5 w-5 text-[var(--color-accent-600)]" />
          Asset Library (Coming Soon)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-[var(--color-text-muted)]">
          Pre-made graphics, icons, and design elements will be available in a future update.
        </p>
      </CardContent>
    </Card>
  );
};

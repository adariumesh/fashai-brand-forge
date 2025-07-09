
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Type } from 'lucide-react';
import { Text as FabricText } from 'fabric';

interface TypographyPanelProps {
  selectedText: FabricText | null;
  onFontChange: (font: string) => void;
}

export const TypographyPanel: React.FC<TypographyPanelProps> = ({ selectedText, onFontChange }) => {
  return (
    <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
      <CardHeader>
        <CardTitle className="text-[var(--color-text-primary)] text-title flex items-center gap-[var(--space-2)]">
          <Type className="h-5 w-5 text-[var(--color-accent-600)]" />
          Advanced Typography (Coming Soon)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-[var(--color-text-muted)]">
          Advanced typography controls and font pairing suggestions will be available in a future update.
        </p>
      </CardContent>
    </Card>
  );
};

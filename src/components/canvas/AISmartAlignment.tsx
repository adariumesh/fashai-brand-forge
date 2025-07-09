
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Grid } from 'lucide-react';
import { Canvas } from 'fabric';

interface AISmartAlignmentProps {
  canvas: Canvas | null;
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
}

export const AISmartAlignment: React.FC<AISmartAlignmentProps> = ({ canvas, enabled, onToggle }) => {
  return (
    <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
      <CardHeader>
        <CardTitle className="text-[var(--color-text-primary)] text-title flex items-center gap-[var(--space-2)]">
          <Grid className="h-5 w-5 text-[var(--color-accent-600)]" />
          Smart Alignment (Coming Soon)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-[var(--color-text-muted)]">
          AI-powered smart alignment and snap guides will be available in a future update.
        </p>
      </CardContent>
    </Card>
  );
};


import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PenTool } from 'lucide-react';
import { Canvas, Object as FabricObject } from 'fabric';

interface VectorToolsProps {
  canvas: Canvas | null;
  onShapeCreate: (shape: FabricObject) => void;
}

export const VectorTools: React.FC<VectorToolsProps> = ({ canvas, onShapeCreate }) => {
  return (
    <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
      <CardHeader>
        <CardTitle className="text-[var(--color-text-primary)] text-title flex items-center gap-[var(--space-2)]">
          <PenTool className="h-5 w-5 text-[var(--color-accent-600)]" />
          Vector Tools (Coming Soon)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-[var(--color-text-muted)]">
          Vector drawing and shape creation tools will be available in a future update.
        </p>
      </CardContent>
    </Card>
  );
};

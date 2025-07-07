
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Brain } from 'lucide-react';

interface MultiModelAIProps {
  canvas: any;
  onAIGenerate: (prompt: string) => void;
}

export const MultiModelAI: React.FC<MultiModelAIProps> = ({ canvas, onAIGenerate }) => {
  return (
    <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
      <CardHeader>
        <CardTitle className="text-[var(--color-text-primary)] text-title flex items-center gap-[var(--space-2)]">
          <Brain className="h-5 w-5 text-[var(--color-accent-600)]" />
          AI Generator (Coming Soon)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-[var(--color-text-muted)]">
          AI-powered design generation will be available in a future update.
        </p>
      </CardContent>
    </Card>
  );
};

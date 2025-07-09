
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';
import { Canvas } from 'fabric';

interface AIDesignCriticProps {
  canvas: Canvas | null;
  onSuggestionApply: (suggestion: number) => void;
}

export const AIDesignCritic: React.FC<AIDesignCriticProps> = ({ canvas, onSuggestionApply }) => {
  return (
    <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
      <CardHeader>
        <CardTitle className="text-[var(--color-text-primary)] text-title flex items-center gap-[var(--space-2)]">
          <AlertTriangle className="h-5 w-5 text-[var(--color-accent-600)]" />
          AI Design Critic (Coming Soon)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-[var(--color-text-muted)]">
          AI-powered design analysis and suggestions will be available in a future update.
        </p>
      </CardContent>
    </Card>
  );
};

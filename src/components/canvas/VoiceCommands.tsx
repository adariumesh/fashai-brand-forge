
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mic } from 'lucide-react';

interface VoiceCommandsProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
}

export const VoiceCommands: React.FC<VoiceCommandsProps> = ({ enabled, onToggle }) => {
  return (
    <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
      <CardHeader>
        <CardTitle className="text-[var(--color-text-primary)] text-title flex items-center gap-[var(--space-2)]">
          <Mic className="h-5 w-5 text-[var(--color-accent-600)]" />
          Voice Commands (Coming Soon)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-[var(--color-text-muted)]">
          Voice-controlled design commands will be available in a future update.
        </p>
      </CardContent>
    </Card>
  );
};


import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { 
  Save, 
  RotateCcw, 
  Trash2, 
  Clock, 
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface SavedState {
  index: number;
  timestamp: number;
  timeAgo: string;
  isCurrent: boolean;
}

interface CanvasSaveControlsProps {
  onSave: () => void;
  onLoad: (index?: number) => void;
  onClearHistory: () => void;
  hasSavedStates: boolean;
  savedStatesSummary: SavedState[];
  autoSaveEnabled: boolean;
}

export const CanvasSaveControls = ({
  onSave,
  onLoad,
  onClearHistory,
  hasSavedStates,
  savedStatesSummary,
  autoSaveEnabled
}: CanvasSaveControlsProps) => {
  const [showHistory, setShowHistory] = useState(false);

  return (
    <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
      <CardHeader>
        <CardTitle className="text-[var(--color-text-primary)] text-title flex items-center gap-[var(--space-2)]">
          <Save className="h-5 w-5 text-[var(--color-accent-600)]" />
          Save & Restore
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Auto-save status */}
        <div className="flex items-center gap-2 text-sm">
          {autoSaveEnabled ? (
            <>
              <CheckCircle2 className="h-3 w-3 text-green-600" />
              <span className="text-green-700">Auto-save every 30s</span>
            </>
          ) : (
            <>
              <AlertCircle className="h-3 w-3 text-amber-600" />
              <span className="text-amber-700">Auto-save disabled</span>
            </>
          )}
        </div>

        {/* Manual save button */}
        <Button 
          onClick={onSave}
          className="w-full"
          size="sm"
        >
          <Save className="h-4 w-4 mr-2" />
          Save Now
        </Button>

        <Separator />

        {/* Load saved work */}
        <Button 
          onClick={() => onLoad()}
          variant="outline"
          className="w-full"
          disabled={!hasSavedStates}
        >
          <RotateCcw className="h-4 w-4 mr-2" />
          Load Saved Work
        </Button>

        <Separator />

        {/* Clear all saves */}
        <Button
          onClick={onClearHistory}
          variant="destructive"
          size="sm"
          className="w-full"
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Clear All Saves
        </Button>

        {/* Info text */}
        <div className="text-xs text-[var(--color-text-muted)] bg-[var(--color-accent-50)] p-[var(--space-3)] rounded-[var(--radius-lg)]">
          <div className="font-medium mb-1 text-[var(--color-text-secondary)]">💡 Save Features:</div>
          <ul className="space-y-1 list-disc list-inside">
            <li>Auto-saves every 30 seconds</li>
            <li>Manual saves for key checkpoints</li>
            <li>Undo/Redo for quick changes</li>
            <li>Mobile-optimized interface</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

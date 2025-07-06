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
  onLoad: (index: number) => void;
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
              <span className="text-green-700">Auto-save enabled</span>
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

        {/* History controls */}
        <div className="space-y-2">
          <Button 
            onClick={() => setShowHistory(!showHistory)}
            variant="outline" 
            className="w-full justify-between"
            disabled={!hasSavedStates}
          >
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Restore Version
            </div>
            <div className="flex items-center gap-2">
              {hasSavedStates && (
                <span className="text-xs bg-[var(--color-accent-100)] text-[var(--color-accent-700)] px-2 py-1 rounded-[var(--radius-base)]">
                  {savedStatesSummary.length}
                </span>
              )}
              {showHistory ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </div>
          </Button>
          
          {showHistory && hasSavedStates && (
            <div className="border border-[var(--color-accent-200)] rounded-[var(--radius-lg)] p-[var(--space-2)] space-y-1 max-h-32 overflow-y-auto">
              {savedStatesSummary.map((state) => (
                <button
                  key={state.index}
                  onClick={() => {
                    onLoad(state.index);
                    setShowHistory(false);
                  }}
                  className="w-full text-left p-2 hover:bg-[var(--color-accent-50)] rounded-[var(--radius-md)] text-sm flex items-center justify-between transition-smooth"
                >
                  <div className="flex items-center gap-2">
                    <RotateCcw className="h-3 w-3" />
                    <span>
                      {state.isCurrent ? 'Latest' : `Version ${state.index + 1}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--color-text-muted)]">
                      {state.timeAgo}
                    </span>
                    {state.isCurrent && (
                      <CheckCircle2 className="h-3 w-3 text-green-600" />
                    )}
                  </div>
                </button>
              ))}
              
              <Separator />
              
              <button
                onClick={() => {
                  onClearHistory();
                  setShowHistory(false);
                }}
                className="w-full text-left p-2 hover:bg-[var(--color-danger-50)] rounded-[var(--radius-md)] text-sm text-[var(--color-danger-600)] flex items-center gap-2 transition-smooth"
              >
                <Trash2 className="h-3 w-3" />
                Clear All History
              </button>
            </div>
          )}
        </div>

        {/* Info text */}
        <div className="text-xs text-[var(--color-text-muted)] bg-[var(--color-accent-50)] p-[var(--space-3)] rounded-[var(--radius-lg)]">
          <div className="font-medium mb-1 text-[var(--color-text-secondary)]">💡 Pro Tips:</div>
          <ul className="space-y-1 list-disc list-inside">
            <li>Auto-saves every 30 seconds</li>
            <li>Manual saves preserve important checkpoints</li>
            <li>History kept for current session</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};
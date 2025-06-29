
import { Button } from '@/components/ui/button';
import { Save, Loader2 } from 'lucide-react';

interface SaveDesignButtonProps {
  onSave: () => void;
  loading: boolean;
  disabled: boolean;
}

export const SaveDesignButton = ({ onSave, loading, disabled }: SaveDesignButtonProps) => {
  return (
    <div className="text-center">
      <Button
        onClick={onSave}
        disabled={disabled || loading}
        className="gold-gradient text-slate-800 hover:gold-glow px-8 py-3 text-lg font-semibold"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Saving...
          </>
        ) : (
          <>
            <Save className="h-4 w-4 mr-2" />
            Save to Library
          </>
        )}
      </Button>
    </div>
  );
};

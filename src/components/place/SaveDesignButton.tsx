
import { Button } from '@/components/ui/button';
import { Send, Loader2, Crown } from 'lucide-react';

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
        className="gold-gradient text-promptheos-charcoal hover:gold-glow px-8 py-4 text-lg font-semibold transition-all duration-300"
      >
        {loading ? (
          <>
            <Loader2 className="h-5 w-5 mr-3 animate-spin" />
            Submitting for Review...
          </>
        ) : (
          <>
            <Crown className="h-5 w-5 mr-3" />
            Save & Submit for Review
            <Send className="h-4 w-4 ml-3" />
          </>
        )}
      </Button>
      <p className="text-sm text-promptheos-muted-blue mt-2">
        Your design will be reviewed within 24-48 hours
      </p>
    </div>
  );
};

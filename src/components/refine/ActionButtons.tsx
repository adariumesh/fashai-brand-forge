
import { Button } from '@/components/ui/button';
import { ArrowRight, RotateCcw } from 'lucide-react';

interface ActionButtonsProps {
  onProceed: () => void;
  onRegenerate: () => void;
}

export const ActionButtons = ({ onProceed, onRegenerate }: ActionButtonsProps) => {
  return (
    <div className="flex flex-col sm:flex-row gap-4 justify-center">
      <Button
        variant="outline"
        onClick={onRegenerate}
        className="border-yellow-600 text-yellow-600 hover:bg-yellow-600 hover:text-slate-800 px-8 py-3"
      >
        <RotateCcw className="h-4 w-4 mr-2" />
        Try Different Prompt
      </Button>
      
      <Button
        onClick={onProceed}
        className="gold-gradient text-slate-800 hover:gold-glow px-8 py-3"
      >
        Proceed to Placement
        <ArrowRight className="h-4 w-4 ml-2" />
      </Button>
    </div>
  );
};

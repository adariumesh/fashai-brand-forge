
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
        className="border-purple-600 text-purple-400 hover:bg-purple-600 hover:text-white px-8 py-3"
      >
        <RotateCcw className="h-4 w-4 mr-2" />
        Try Different Prompt
      </Button>
      
      <Button
        onClick={onProceed}
        className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-3"
      >
        Proceed to Placement
        <ArrowRight className="h-4 w-4 ml-2" />
      </Button>
    </div>
  );
};

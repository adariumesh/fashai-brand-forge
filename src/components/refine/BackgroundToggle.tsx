
import { Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BackgroundToggleProps {
  darkBackground: boolean;
  onToggle: (dark: boolean) => void;
}

export const BackgroundToggle = ({ darkBackground, onToggle }: BackgroundToggleProps) => {
  return (
    <div className="flex justify-center mb-8">
      <div className="bg-slate-800/50 rounded-lg p-1 border border-purple-800/30">
        <div className="flex">
          <Button
            variant={!darkBackground ? "default" : "ghost"}
            size="sm"
            onClick={() => onToggle(false)}
            className={`
              ${!darkBackground 
                ? "bg-purple-600 text-white" 
                : "text-gray-400 hover:text-white hover:bg-slate-700/50"
              }
            `}
          >
            <Sun className="h-4 w-4 mr-2" />
            Light
          </Button>
          <Button
            variant={darkBackground ? "default" : "ghost"}
            size="sm"
            onClick={() => onToggle(true)}
            className={`
              ${darkBackground 
                ? "bg-purple-600 text-white" 
                : "text-gray-400 hover:text-white hover:bg-slate-700/50"
              }
            `}
          >
            <Moon className="h-4 w-4 mr-2" />
            Dark
          </Button>
        </div>
      </div>
    </div>
  );
};

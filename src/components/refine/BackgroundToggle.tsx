
import { Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BackgroundToggleProps {
  darkBackground: boolean;
  onToggle: (dark: boolean) => void;
}

export const BackgroundToggle = ({ darkBackground, onToggle }: BackgroundToggleProps) => {
  return (
    <div className="flex justify-center mb-8">
      <div className="bg-white/60 backdrop-blur-sm rounded-lg p-1 border border-accent marble-shadow">
        <div className="flex">
          <Button
            variant={!darkBackground ? "default" : "ghost"}
            size="sm"
            onClick={() => onToggle(false)}
            className={`
              ${!darkBackground 
                ? "gold-gradient text-slate-800" 
                : "text-slate-600 hover:text-slate-800 hover:bg-accent/50"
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
                ? "gold-gradient text-slate-800" 
                : "text-slate-600 hover:text-slate-800 hover:bg-accent/50"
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

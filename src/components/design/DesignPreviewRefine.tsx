import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sun, Moon, ArrowRight, RotateCcw } from 'lucide-react';

interface DesignPreviewRefineProps {
  assetUrl: string;
  prompt: string;
  onContinue: () => void;
  onRegenerate: () => void;
}

export const DesignPreviewRefine = ({ 
  assetUrl, 
  prompt, 
  onContinue, 
  onRegenerate 
}: DesignPreviewRefineProps) => {
  const [darkBackground, setDarkBackground] = useState(true);

  return (
    <div className="space-y-6">
      {/* Background Toggle */}
      <div className="flex justify-center">
        <div className="bg-white/60 backdrop-blur-sm rounded-lg p-1 border border-promptheos-gold/20 marble-shadow">
          <div className="flex">
            <Button
              variant={!darkBackground ? "default" : "ghost"}
              size="sm"
              onClick={() => setDarkBackground(false)}
              className={`
                ${!darkBackground 
                  ? "gold-gradient text-promptheos-charcoal" 
                  : "text-promptheos-muted-blue hover:text-promptheos-charcoal hover:bg-promptheos-gold/10"
                }
              `}
            >
              <Sun className="h-4 w-4 mr-2" />
              Light
            </Button>
            <Button
              variant={darkBackground ? "default" : "ghost"}
              size="sm"
              onClick={() => setDarkBackground(true)}
              className={`
                ${darkBackground 
                  ? "gold-gradient text-promptheos-charcoal" 
                  : "text-promptheos-muted-blue hover:text-promptheos-charcoal hover:bg-promptheos-gold/10"
                }
              `}
            >
              <Moon className="h-4 w-4 mr-2" />
              Dark
            </Button>
          </div>
        </div>
      </div>

      {/* Design Preview */}
      <Card className="marble-texture border-promptheos-gold/20 marble-shadow">
        <CardContent className="p-8">
          <div 
            className={`
              rounded-xl p-8 min-h-96 flex items-center justify-center transition-all duration-300
              ${darkBackground 
                ? 'bg-slate-900 border-2 border-slate-700' 
                : 'bg-white border-2 border-gray-200'
              }
            `}
          >
            <img
              src={assetUrl}
              alt="Generated design"
              className="max-w-full max-h-80 object-contain"
            />
          </div>
          
          <div className="mt-6 text-center">
            <p className="text-promptheos-muted-blue text-sm">
              Your design with transparent background
            </p>
            <p className="text-promptheos-gold text-xs mt-1">
              Toggle between light and dark to verify transparency
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Quick Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Button
          variant="outline"
          onClick={onRegenerate}
          className="border-promptheos-gold text-promptheos-gold hover:bg-promptheos-gold hover:text-promptheos-charcoal px-6 py-3"
        >
          <RotateCcw className="h-4 w-4 mr-2" />
          Try Different Prompt
        </Button>
        
        <Button
          onClick={onContinue}
          className="gold-gradient text-promptheos-charcoal hover:shadow-lg px-8 py-3 font-semibold"
        >
          Continue to Products
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>

      {/* Optional: Show original prompt */}
      {prompt && (
        <div className="mt-4 bg-white/60 backdrop-blur-sm rounded-lg p-3 border border-promptheos-gold/20 marble-shadow text-center">
          <p className="text-promptheos-gold text-sm">
            <span className="font-semibold">Your prompt:</span> "{prompt}"
          </p>
        </div>
      )}
    </div>
  );
};
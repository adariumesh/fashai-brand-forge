import { useState } from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Sparkles, X, ArrowRight } from 'lucide-react';

interface SimpleTooltipProps {
  onDismiss: () => void;
  onSkip: () => void;
}

export const SimpleTooltip = ({ onDismiss, onSkip }: SimpleTooltipProps) => {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      target: '#simple-prompt-input',
      title: 'Describe Your Design',
      content: 'Start by typing what you want on your t-shirt. Be specific for better results!',
      placement: 'bottom' as const
    },
    {
      target: '.style-grid',
      title: 'Pick a Style',
      content: 'Choose a visual style to enhance your design. This is optional but recommended.',
      placement: 'top' as const
    },
    {
      target: '.generate-button',
      title: 'Generate & Buy',
      content: 'Click to create your design and purchase in under 60 seconds!',
      placement: 'top' as const
    }
  ];

  const currentStepData = steps[currentStep];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onDismiss();
    }
  };

  if (!currentStepData) return null;

  return (
    <TooltipProvider>
      <div className="fixed inset-0 z-50 bg-black/20 backdrop-blur-sm">
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <div className="bg-white rounded-xl p-6 max-w-sm mx-4 shadow-xl border-2 border-promptheos-gold/30">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-promptheos-gold" />
                <span className="font-semibold text-promptheos-charcoal">
                  Quick Tour
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={onSkip}
                className="h-8 w-8 p-0"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Content */}
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-promptheos-charcoal mb-2">
                  Step {currentStep + 1} of {steps.length}: {currentStepData.title}
                </h4>
                <p className="text-sm text-promptheos-muted-blue">
                  {currentStepData.content}
                </p>
              </div>

              {/* Progress */}
              <div className="flex gap-1">
                {steps.map((_, index) => (
                  <div
                    key={index}
                    className={`h-1 flex-1 rounded-full ${
                      index <= currentStep ? 'bg-promptheos-gold' : 'bg-gray-200'
                    }`}
                  />
                ))}
              </div>

              {/* Actions */}
              <div className="flex justify-between pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onSkip}
                  className="text-promptheos-muted-blue"
                >
                  Skip Tour
                </Button>
                <Button
                  onClick={handleNext}
                  size="sm"
                  className="bg-promptheos-gold/20 text-promptheos-charcoal hover:bg-promptheos-gold/30"
                >
                  {currentStep < steps.length - 1 ? (
                    <>
                      Next
                      <ArrowRight className="w-3 h-3 ml-1" />
                    </>
                  ) : (
                    'Got it!'
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Highlight target element */}
        <style>{`
          ${currentStepData.target} {
            position: relative;
            z-index: 51;
            box-shadow: 0 0 0 4px rgba(212, 175, 55, 0.3), 0 0 20px rgba(212, 175, 55, 0.2);
            border-radius: 8px;
          }
        `}</style>
      </div>
    </TooltipProvider>
  );
};
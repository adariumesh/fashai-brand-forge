import React from 'react';
import { Check, Clock, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useNavigationFlow, FLOW_STEPS, FlowStep } from '@/utils/navigationFlow';

interface FlowProgressIndicatorProps {
  variant?: 'compact' | 'detailed' | 'minimal';
  showEstimatedTime?: boolean;
  showStepActions?: boolean;
  className?: string;
}

export const FlowProgressIndicator: React.FC<FlowProgressIndicatorProps> = ({
  variant = 'detailed',
  showEstimatedTime = true,
  showStepActions = false,
  className = ''
}) => {
  const { state, navigateToStep, getProgress } = useNavigationFlow();
  const progress = getProgress();

  if (variant === 'minimal') {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <div className="flex-1 bg-gray-200 rounded-full h-2">
          <div 
            className="bg-promptheos-gold h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress.progressPercentage}%` }}
          />
        </div>
        <span className="text-sm text-promptheos-muted-blue font-medium">
          {progress.progressPercentage}%
        </span>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <Card className={`marble-texture border-promptheos-gold/20 ${className}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-promptheos-charcoal">
              {progress.currentStep}
            </h3>
            <Badge variant="secondary">
              {state.completedSteps.length + 1} of {progress.totalSteps}
            </Badge>
          </div>
          <div className="flex-1 bg-gray-200 rounded-full h-2 mb-2">
            <div 
              className="bg-promptheos-gold h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress.progressPercentage}%` }}
            />
          </div>
          {showEstimatedTime && progress.estimatedTimeRemaining > 0 && (
            <div className="flex items-center gap-1 text-xs text-promptheos-muted-blue">
              <Clock className="w-3 h-3" />
              <span>{formatTime(progress.estimatedTimeRemaining)} remaining</span>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  // Detailed variant
  const stepOrder: FlowStep[] = [
    'landing', 'design-brief', 'design-refine', 'catalog', 'placement', 'checkout', 'confirmation'
  ];

  return (
    <Card className={`marble-texture border-promptheos-gold/20 ${className}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-promptheos-charcoal">
            Design Journey
          </h2>
          <Badge variant="outline" className="text-promptheos-gold border-promptheos-gold">
            {progress.progressPercentage}% Complete
          </Badge>
        </div>

        {/* Progress Bar */}
        <div className="mb-6">
          <div className="flex-1 bg-gray-200 rounded-full h-3">
            <div 
              className="bg-gradient-to-r from-promptheos-gold to-yellow-500 h-3 rounded-full transition-all duration-500"
              style={{ width: `${progress.progressPercentage}%` }}
            />
          </div>
        </div>

        {/* Step List */}
        <div className="space-y-3">
          {stepOrder.map((stepId, index) => {
            const stepConfig = FLOW_STEPS[stepId];
            const isCompleted = state.completedSteps.includes(stepId);
            const isCurrent = state.currentStep === stepId;
            const isAccessible = isCompleted || isCurrent || state.completedSteps.length >= index;

            return (
              <div key={stepId} className="flex items-center gap-3">
                {/* Step Indicator */}
                <div className={`
                  w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200
                  ${isCompleted 
                    ? 'bg-green-500 text-white' 
                    : isCurrent 
                    ? 'bg-promptheos-gold text-promptheos-charcoal' 
                    : isAccessible
                    ? 'bg-gray-300 text-gray-600'
                    : 'bg-gray-100 text-gray-400'
                  }
                `}>
                  {isCompleted ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <span className="text-xs font-semibold">{index + 1}</span>
                  )}
                </div>

                {/* Step Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className={`
                      font-medium truncate
                      ${isCurrent 
                        ? 'text-promptheos-charcoal' 
                        : isCompleted 
                        ? 'text-green-700' 
                        : 'text-gray-600'
                      }
                    `}>
                      {stepConfig.title}
                    </h3>
                    {isCurrent && (
                      <Badge size="sm" className="bg-promptheos-gold text-promptheos-charcoal">
                        Current
                      </Badge>
                    )}
                  </div>
                  <p className={`
                    text-sm truncate
                    ${isCurrent 
                      ? 'text-promptheos-muted-blue' 
                      : isCompleted 
                      ? 'text-green-600' 
                      : 'text-gray-500'
                    }
                  `}>
                    {stepConfig.description}
                  </p>
                </div>

                {/* Step Actions */}
                {showStepActions && isAccessible && !isCompleted && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigateToStep(stepId)}
                    disabled={isCurrent}
                    className="text-promptheos-gold hover:text-promptheos-charcoal hover:bg-promptheos-gold"
                  >
                    {isCurrent ? 'Current' : 'Go to'}
                    <ChevronRight className="w-3 h-3 ml-1" />
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        {/* Time Estimate */}
        {showEstimatedTime && progress.estimatedTimeRemaining > 0 && (
          <div className="mt-6 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center gap-2 text-blue-700">
              <Clock className="w-4 h-4" />
              <span className="text-sm font-medium">
                Estimated time to complete: {formatTime(progress.estimatedTimeRemaining)}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Helper function to format time
function formatTime(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  } else if (seconds < 3600) {
    const minutes = Math.round(seconds / 60);
    return `${minutes}m`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.round((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
}

// Quick Step Navigation Component
export const QuickStepNavigation: React.FC<{
  className?: string;
}> = ({ className = '' }) => {
  const { state, getSuggestions, navigateToStep, navigateBack } = useNavigationFlow();
  const suggestions = getSuggestions();

  return (
    <Card className={`marble-texture border-promptheos-gold/20 ${className}`}>
      <CardContent className="p-4">
        <h3 className="font-semibold text-promptheos-charcoal mb-3">Quick Navigation</h3>
        
        <div className="flex flex-wrap gap-2">
          {/* Back Button */}
          {state.canGoBack && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateBack()}
              className="border-gray-300 text-gray-600 hover:bg-gray-50"
            >
              ← Back
            </Button>
          )}

          {/* Next Step Suggestions */}
          {suggestions
            .filter(s => s.canNavigate)
            .slice(0, 3) // Limit to 3 suggestions
            .map(suggestion => (
              <Button
                key={suggestion.step}
                variant="outline"
                size="sm"
                onClick={() => navigateToStep(suggestion.step)}
                className="border-promptheos-gold text-promptheos-gold hover:bg-promptheos-gold hover:text-promptheos-charcoal"
              >
                {suggestion.title}
                <ChevronRight className="w-3 h-3 ml-1" />
              </Button>
            ))}
        </div>

        {/* Blocked Suggestions with Reasons */}
        {suggestions
          .filter(s => !s.canNavigate)
          .slice(0, 2)
          .map(suggestion => (
            <div key={suggestion.step} className="mt-2 p-2 bg-gray-50 rounded border">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">{suggestion.title}</span>
                <Badge variant="secondary" size="sm">
                  Blocked
                </Badge>
              </div>
              {suggestion.reason && (
                <p className="text-xs text-gray-500 mt-1">{suggestion.reason}</p>
              )}
            </div>
          ))}
      </CardContent>
    </Card>
  );
};
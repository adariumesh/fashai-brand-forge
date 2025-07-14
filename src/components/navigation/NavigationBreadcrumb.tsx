import React from 'react';
import { ChevronRight, Home, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigationFlow, FLOW_STEPS, FlowStep } from '@/utils/navigationFlow';

interface NavigationBreadcrumbProps {
  showBackButton?: boolean;
  showHomeButton?: boolean;
  maxItems?: number;
  className?: string;
}

export const NavigationBreadcrumb: React.FC<NavigationBreadcrumbProps> = ({
  showBackButton = true,
  showHomeButton = true,
  maxItems = 5,
  className = ''
}) => {
  const { state, navigateToStep, navigateBack } = useNavigationFlow();

  // Build breadcrumb trail from completed steps + current step
  const buildBreadcrumbTrail = (): Array<{ step: FlowStep; title: string; isCurrent: boolean }> => {
    const trail = [];
    
    // Add completed steps in order
    const orderedSteps: FlowStep[] = ['landing', 'design-brief', 'design-refine', 'catalog', 'placement', 'checkout', 'confirmation'];
    
    for (const step of orderedSteps) {
      if (state.completedSteps.includes(step)) {
        trail.push({
          step,
          title: FLOW_STEPS[step].title,
          isCurrent: false
        });
      }
    }

    // Add current step
    trail.push({
      step: state.currentStep,
      title: FLOW_STEPS[state.currentStep].title,
      isCurrent: true
    });

    // Limit items if needed
    if (trail.length > maxItems) {
      return [
        trail[0], // Always keep first item
        { step: 'landing' as FlowStep, title: '...', isCurrent: false }, // Ellipsis
        ...trail.slice(-maxItems + 2) // Keep last items
      ];
    }

    return trail;
  };

  const breadcrumbTrail = buildBreadcrumbTrail();

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Home Button */}
      {showHomeButton && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigateToStep('landing')}
          className="text-promptheos-muted-blue hover:text-promptheos-charcoal hover:bg-promptheos-gold/10"
        >
          <Home className="w-4 h-4" />
        </Button>
      )}

      {/* Back Button */}
      {showBackButton && state.canGoBack && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigateBack()}
          className="text-promptheos-muted-blue hover:text-promptheos-charcoal hover:bg-promptheos-gold/10"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
      )}

      {/* Separator */}
      {(showHomeButton || (showBackButton && state.canGoBack)) && (
        <ChevronRight className="w-4 h-4 text-gray-400" />
      )}

      {/* Breadcrumb Trail */}
      <nav className="flex items-center gap-1">
        {breadcrumbTrail.map((item, index) => (
          <React.Fragment key={`${item.step}-${index}`}>
            {index > 0 && (
              <ChevronRight className="w-3 h-3 text-gray-400 mx-1" />
            )}
            
            {item.title === '...' ? (
              <span className="text-gray-400 px-2 py-1 text-sm">...</span>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => !item.isCurrent && navigateToStep(item.step)}
                disabled={item.isCurrent}
                className={`
                  px-2 py-1 h-auto text-sm transition-colors
                  ${item.isCurrent 
                    ? 'text-promptheos-charcoal font-semibold bg-promptheos-gold/20 cursor-default' 
                    : 'text-promptheos-muted-blue hover:text-promptheos-charcoal hover:bg-promptheos-gold/10'
                  }
                `}
              >
                {item.title}
              </Button>
            )}
          </React.Fragment>
        ))}
      </nav>
    </div>
  );
};

// Compact version for mobile
export const MobileBreadcrumb: React.FC<{
  className?: string;
}> = ({ className = '' }) => {
  const { state, navigateBack } = useNavigationFlow();
  const currentStep = FLOW_STEPS[state.currentStep];

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {state.canGoBack && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigateBack()}
          className="text-promptheos-muted-blue hover:text-promptheos-charcoal"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
      )}
      
      <div className="flex-1 min-w-0">
        <h1 className="text-lg font-semibold text-promptheos-charcoal truncate">
          {currentStep.title}
        </h1>
        <p className="text-sm text-promptheos-muted-blue truncate">
          {currentStep.description}
        </p>
      </div>
    </div>
  );
};

// Step indicator for current page
export const CurrentStepHeader: React.FC<{
  showProgress?: boolean;
  showDescription?: boolean;
  className?: string;
}> = ({ 
  showProgress = true, 
  showDescription = true,
  className = '' 
}) => {
  const { state, getProgress } = useNavigationFlow();
  const currentStep = FLOW_STEPS[state.currentStep];
  const progress = getProgress();

  return (
    <div className={`${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-3xl font-bold text-promptheos-charcoal mb-2">
            {currentStep.title}
          </h1>
          {showDescription && (
            <p className="text-lg text-promptheos-muted-blue">
              {currentStep.description}
            </p>
          )}
        </div>
        
        {showProgress && (
          <div className="text-right">
            <div className="text-sm text-promptheos-muted-blue mb-1">
              Step {state.completedSteps.length + 1} of {progress.totalSteps}
            </div>
            <div className="flex items-center gap-2">
              <div className="w-20 bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-promptheos-gold h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress.progressPercentage}%` }}
                />
              </div>
              <span className="text-sm font-medium text-promptheos-charcoal">
                {progress.progressPercentage}%
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { 
  CheckCircle, 
  Circle, 
  ArrowRight, 
  Lightbulb, 
  Palette, 
  ShoppingBag, 
  CreditCard,
  Truck,
  Clock,
  AlertCircle
} from 'lucide-react';

export type FlowStep = 'brief' | 'design' | 'product' | 'mockup' | 'checkout' | 'payment' | 'shipping' | 'complete';

interface FlowProgressIndicatorProps {
  currentStep: FlowStep;
  completedSteps: FlowStep[];
  onStepClick?: (step: FlowStep) => void;
  className?: string;
  variant?: 'horizontal' | 'vertical' | 'compact';
  showLabels?: boolean;
  showEstimatedTime?: boolean;
}

const FLOW_STEPS: Array<{
  id: FlowStep;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  estimatedTime: string;
  description: string;
}> = [
  {
    id: 'brief',
    label: 'Creative Brief',
    shortLabel: 'Brief',
    icon: Lightbulb,
    estimatedTime: '2 min',
    description: 'Define your design vision'
  },
  {
    id: 'design',
    label: 'AI Design',
    shortLabel: 'Design',
    icon: Palette,
    estimatedTime: '1 min',
    description: 'Generate your unique design'
  },
  {
    id: 'product',
    label: 'Choose Product',
    shortLabel: 'Product',
    icon: ShoppingBag,
    estimatedTime: '2 min',
    description: 'Select the perfect product'
  },
  {
    id: 'mockup',
    label: 'Create Mockup',
    shortLabel: 'Mockup',
    icon: Palette,
    estimatedTime: '1 min',
    description: 'See your design on the product'
  },
  {
    id: 'checkout',
    label: 'Review Order',
    shortLabel: 'Review',
    icon: CheckCircle,
    estimatedTime: '2 min',
    description: 'Review your order details'
  },
  {
    id: 'payment',
    label: 'Payment',
    shortLabel: 'Pay',
    icon: CreditCard,
    estimatedTime: '1 min',
    description: 'Secure payment processing'
  },
  {
    id: 'shipping',
    label: 'Production',
    shortLabel: 'Ship',
    icon: Truck,
    estimatedTime: '3-5 days',
    description: 'Your order is being produced'
  },
  {
    id: 'complete',
    label: 'Complete',
    shortLabel: 'Done',
    icon: CheckCircle,
    estimatedTime: '',
    description: 'Order complete!'
  }
];

export const FlowProgressIndicator: React.FC<FlowProgressIndicatorProps> = ({
  currentStep,
  completedSteps = [],
  onStepClick,
  className = '',
  variant = 'horizontal',
  showLabels = true,
  showEstimatedTime = false
}) => {
  const currentStepIndex = FLOW_STEPS.findIndex(step => step.id === currentStep);
  const progressPercentage = ((currentStepIndex + 1) / FLOW_STEPS.length) * 100;

  const getStepStatus = (stepId: FlowStep): 'completed' | 'current' | 'upcoming' => {
    if (completedSteps.includes(stepId)) return 'completed';
    if (stepId === currentStep) return 'current';
    return 'upcoming';
  };

  const getStepColor = (status: 'completed' | 'current' | 'upcoming'): string => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-100 border-green-300';
      case 'current':
        return 'text-blue-600 bg-blue-100 border-blue-300';
      case 'upcoming':
        return 'text-gray-400 bg-gray-50 border-gray-200';
    }
  };

  const getIconColor = (status: 'completed' | 'current' | 'upcoming'): string => {
    switch (status) {
      case 'completed':
        return 'text-green-600';
      case 'current':
        return 'text-blue-600';
      case 'upcoming':
        return 'text-gray-400';
    }
  };

  if (variant === 'compact') {
    return (
      <div className={`flex items-center gap-4 ${className}`}>
        <div className="flex items-center gap-2">
          <Badge className="bg-blue-100 text-blue-800">
            Step {currentStepIndex + 1}/{FLOW_STEPS.length}
          </Badge>
          <span className="text-sm font-medium text-gray-700">
            {FLOW_STEPS[currentStepIndex]?.label}
          </span>
        </div>
        
        <Progress value={progressPercentage} className="flex-1 max-w-48" />
        
        {showEstimatedTime && FLOW_STEPS[currentStepIndex]?.estimatedTime && (
          <div className="flex items-center gap-1 text-sm text-gray-500">
            <Clock className="w-4 h-4" />
            <span>{FLOW_STEPS[currentStepIndex].estimatedTime}</span>
          </div>
        )}
      </div>
    );
  }

  if (variant === 'vertical') {
    return (
      <Card className={`${className}`}>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Order Progress</h3>
              <Badge className="bg-blue-100 text-blue-800">
                {currentStepIndex + 1}/{FLOW_STEPS.length}
              </Badge>
            </div>
            
            <Progress value={progressPercentage} className="mb-6" />
            
            <div className="space-y-3">
              {FLOW_STEPS.map((step, index) => {
                const status = getStepStatus(step.id);
                const IconComponent = step.icon;
                
                return (
                  <div
                    key={step.id}
                    className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${
                      onStepClick && status !== 'upcoming' 
                        ? 'cursor-pointer hover:bg-gray-50' 
                        : ''
                    }`}
                    onClick={() => onStepClick && status !== 'upcoming' && onStepClick(step.id)}
                  >
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${getStepColor(status)}`}>
                      {status === 'completed' ? (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      ) : (
                        <IconComponent className={`w-4 h-4 ${getIconColor(status)}`} />
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className={`font-medium ${
                          status === 'upcoming' ? 'text-gray-400' : 'text-gray-900'
                        }`}>
                          {step.label}
                        </span>
                        {showEstimatedTime && step.estimatedTime && (
                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {step.estimatedTime}
                          </span>
                        )}
                      </div>
                      {showLabels && (
                        <p className={`text-sm ${
                          status === 'upcoming' ? 'text-gray-300' : 'text-gray-500'
                        }`}>
                          {step.description}
                        </p>
                      )}
                    </div>
                    
                    {status === 'current' && (
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Horizontal variant (default)
  return (
    <div className={`w-full ${className}`}>
      {/* Progress bar */}
      <div className="relative mb-8">
        <Progress value={progressPercentage} className="h-2" />
        <div className="flex justify-between items-center mt-4">
          {FLOW_STEPS.map((step, index) => {
            const status = getStepStatus(step.id);
            const IconComponent = step.icon;
            
            return (
              <div key={step.id} className="flex flex-col items-center">
                <button
                  className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all ${
                    getStepColor(status)
                  } ${
                    onStepClick && status !== 'upcoming' 
                      ? 'hover:scale-105 cursor-pointer' 
                      : status === 'upcoming' ? 'cursor-not-allowed' : ''
                  }`}
                  onClick={() => onStepClick && status !== 'upcoming' && onStepClick(step.id)}
                  disabled={status === 'upcoming'}
                >
                  {status === 'completed' ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : (
                    <IconComponent className={`w-5 h-5 ${getIconColor(status)}`} />
                  )}
                </button>
                
                {showLabels && (
                  <div className="text-center mt-2">
                    <div className={`text-sm font-medium ${
                      status === 'upcoming' ? 'text-gray-400' : 'text-gray-700'
                    }`}>
                      {step.shortLabel}
                    </div>
                    {showEstimatedTime && step.estimatedTime && (
                      <div className="text-xs text-gray-500 flex items-center justify-center gap-1 mt-1">
                        <Clock className="w-3 h-3" />
                        {step.estimatedTime}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Current step info */}
      <div className="text-center">
        <Badge className="bg-blue-100 text-blue-800 mb-2">
          Step {currentStepIndex + 1} of {FLOW_STEPS.length}
        </Badge>
        <h3 className="text-lg font-semibold text-gray-900 mb-1">
          {FLOW_STEPS[currentStepIndex]?.label}
        </h3>
        <p className="text-sm text-gray-600">
          {FLOW_STEPS[currentStepIndex]?.description}
        </p>
        
        {showEstimatedTime && FLOW_STEPS[currentStepIndex]?.estimatedTime && (
          <div className="flex items-center justify-center gap-1 mt-2 text-sm text-gray-500">
            <Clock className="w-4 h-4" />
            <span>Estimated time: {FLOW_STEPS[currentStepIndex].estimatedTime}</span>
          </div>
        )}
      </div>
    </div>
  );
};

// Helper component for step navigation
interface StepNavigationProps {
  currentStep: FlowStep;
  completedSteps: FlowStep[];
  onNext?: () => void;
  onPrevious?: () => void;
  onStepSelect?: (step: FlowStep) => void;
  nextLabel?: string;
  previousLabel?: string;
  canProceed?: boolean;
  isLoading?: boolean;
}

export const StepNavigation: React.FC<StepNavigationProps> = ({
  currentStep,
  completedSteps,
  onNext,
  onPrevious,
  nextLabel = 'Continue',
  previousLabel = 'Back',
  canProceed = true,
  isLoading = false
}) => {
  const currentStepIndex = FLOW_STEPS.findIndex(step => step.id === currentStep);
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === FLOW_STEPS.length - 1;

  return (
    <div className="flex items-center justify-between pt-6 border-t border-gray-200">
      <div>
        {!isFirstStep && onPrevious && (
          <Button 
            variant="outline" 
            onClick={onPrevious}
            disabled={isLoading}
          >
            {previousLabel}
          </Button>
        )}
      </div>
      
      <div className="flex items-center gap-4">
        {!canProceed && (
          <div className="flex items-center gap-2 text-amber-600">
            <AlertCircle className="w-4 h-4" />
            <span className="text-sm">Please complete all required fields</span>
          </div>
        )}
        
        {!isLastStep && onNext && (
          <Button 
            onClick={onNext}
            disabled={!canProceed || isLoading}
            className="flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Processing...
              </>
            ) : (
              <>
                {nextLabel}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
};

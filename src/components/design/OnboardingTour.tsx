
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Crown, Sparkles, ArrowRight, X, CheckCircle } from 'lucide-react';

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  action?: string;
  highlight?: string;
}

interface OnboardingTourProps {
  onComplete: () => void;
  onSkip: () => void;
}

export const OnboardingTour = ({ onComplete, onSkip }: OnboardingTourProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState<string[]>([]);

  const steps: OnboardingStep[] = [
    {
      id: 'welcome',
      title: 'Welcome to Promptheos',
      description: 'Transform your creative ideas into professional t-shirt designs using the power of AI. Let\'s take a quick tour!',
      icon: <Crown className="h-8 w-8 text-promptheos-gold" />,
      action: 'Start Tour'
    },
    {
      id: 'prompt-builder',
      title: 'Prompt Builder Pro',
      description: 'Describe your design idea in the main subject field, then select styles and modifiers to perfect your vision.',
      icon: <Sparkles className="h-8 w-8 text-promptheos-gold" />,
      highlight: 'Main Subject Field'
    },
    {
      id: 'style-selection',
      title: 'Style Modifiers',
      description: 'Choose from 16+ pre-defined styles or add your own. Mix and match to create unique combinations.',
      icon: <Sparkles className="h-8 w-8 text-promptheos-gold" />,
      highlight: 'Style Buttons'
    },
    {
      id: 'inspiration',
      title: 'Divine Inspiration',
      description: 'Stuck for ideas? Browse our curated examples featuring mythic-tech aesthetics and professional prompts.',
      icon: <Sparkles className="h-8 w-8 text-promptheos-gold" />,
      highlight: 'Inspiration Carousel'
    },
    {
      id: 'generation',
      title: 'AI Generation',
      description: 'Our AI creates high-quality designs optimized for t-shirt printing with transparent backgrounds.',
      icon: <Sparkles className="h-8 w-8 text-promptheos-gold" />,
      action: 'Generate Design'
    },
    {
      id: 'placement',
      title: 'Product Placement',
      description: 'Choose where to place your design on the shirt. See realistic mockups powered by Printify.',
      icon: <Sparkles className="h-8 w-8 text-promptheos-gold" />,
      highlight: 'Placement Options'
    },
    {
      id: 'review',
      title: 'Publication Review',
      description: 'Submit your design for review to sell in our marketplace. Approved designs earn you royalties!',
      icon: <Crown className="h-8 w-8 text-promptheos-gold" />,
      action: 'Submit for Review'
    }
  ];

  const handleNext = () => {
    const currentStepData = steps[currentStep];
    if (!currentStepData) return;
    
    if (currentStep < steps.length - 1) {
      setCompleted([...completed, currentStepData.id]);
      setCurrentStep(currentStep + 1);
    } else {
      setCompleted([...completed, currentStepData.id]);
      onComplete();
    }
  };

  const handleSkip = () => {
    onSkip();
  };

  const currentStepData = steps[currentStep];
  if (!currentStepData) return null;
  
  const isLastStep = currentStep === steps.length - 1;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl marble-texture border-promptheos-gold/20 divine-shadow">
        <CardHeader className="text-center">
          <div className="flex items-center justify-between mb-4">
            <Badge variant="outline" className="text-promptheos-gold border-promptheos-gold/30">
              Step {currentStep + 1} of {steps.length}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSkip}
              className="text-promptheos-muted-blue hover:text-promptheos-charcoal"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex items-center justify-center mb-4">
            {currentStepData.icon}
          </div>
          
          <CardTitle className="text-2xl text-promptheos-charcoal mb-2">
            {currentStepData.title}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-6">
          <p className="text-lg text-promptheos-muted-blue text-center leading-relaxed">
            {currentStepData.description}
          </p>

          {currentStepData.highlight && (
            <div className="bg-promptheos-gold/10 border border-promptheos-gold/20 rounded-lg p-4 text-center">
              <p className="text-promptheos-charcoal font-medium">
                💡 Look for: <span className="text-promptheos-gold">{currentStepData.highlight}</span>
              </p>
            </div>
          )}

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-promptheos-muted-blue">
              <span>Progress</span>
              <span>{Math.round(((currentStep + 1) / steps.length) * 100)}%</span>
            </div>
            <div className="w-full bg-promptheos-cloud-grey rounded-full h-2">
              <div 
                className="gold-gradient h-2 rounded-full transition-all duration-300"
                style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Step Navigation */}
          <div className="flex justify-center space-x-2 py-2">
            {steps.map((step, index) => (
              <div
                key={step.id}
                className={`w-2 h-2 rounded-full transition-all ${
                  index <= currentStep 
                    ? 'bg-promptheos-gold' 
                    : 'bg-promptheos-cloud-grey'
                }`}
              />
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 justify-center pt-4">
            <Button
              variant="outline"
              onClick={handleSkip}
              className="border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10"
            >
              Skip Tour
            </Button>
            
            <Button
              onClick={handleNext}
              className="gold-gradient text-promptheos-charcoal hover:gold-glow px-8"
            >
              {isLastStep ? (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Get Started
                </>
              ) : (
                <>
                  {currentStepData.action || 'Next'}
                  <ArrowRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </div>

          {/* Quick Tips */}
          <div className="bg-promptheos-cloud-grey/30 rounded-lg p-4 text-center">
            <p className="text-sm text-promptheos-muted-blue">
              <span className="font-semibold">💡 Pro Tip:</span> You can always access this tour again from your profile menu
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { QuickStartSuggestions } from './QuickStartSuggestions';
import { ContextualHelp } from '../help/ContextualHelp';
import { 
  Play,
  ArrowRight,
  ArrowLeft,
  Check,
  X,
  Target,
  Lightbulb,
  Palette,
  Download,
  Share,
  Star,
  Crown,
  Zap,
  Heart,
  Users,
  Award,
  Sparkles,
  MousePointer,
  Hand,
  Eye,
  Move,
  Type,
  Image,
  Layers,
  Settings,
  HelpCircle,
  BookOpen,
  Video,
  Gift,
  Coffee,
  Rocket,
  Magic,
  Paintbrush,
  Wand2
} from 'lucide-react';

interface OnboardingFlowProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (userPreferences: UserPreferences) => void;
  skipOnboarding?: () => void;
}

interface UserPreferences {
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  primaryUseCase: 'business' | 'social' | 'marketing' | 'personal' | 'education';
  designStyles: string[];
  interestedFeatures: string[];
  goals: string[];
}

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  component: React.ReactNode;
  optional?: boolean;
}

interface FeatureHighlight {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  position: { x: number; y: number };
  element?: string;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  isOpen,
  onClose,
  onComplete,
  skipOnboarding
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [currentStep, setCurrentStep] = useState(0);
  const [userPreferences, setUserPreferences] = useState<UserPreferences>({
    experienceLevel: 'beginner',
    primaryUseCase: 'business',
    designStyles: [],
    interestedFeatures: [],
    goals: []
  });
  const [showGuidedTour, setShowGuidedTour] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [isCompleting, setIsCompleting] = useState(false);

  const onboardingSteps: OnboardingStep[] = [
    {
      id: 'welcome',
      title: 'Welcome to FashAI Brand Forge',
      description: 'Let\'s get you started on your creative journey',
      icon: <Rocket className="w-8 h-8" />,
      component: <WelcomeStep onNext={() => setCurrentStep(1)} onSkip={skipOnboarding} />
    },
    {
      id: 'experience',
      title: 'Your Design Experience',
      description: 'Help us tailor the experience to your skill level',
      icon: <Target className="w-8 h-8" />,
      component: (
        <ExperienceStep 
          value={userPreferences.experienceLevel}
          onChange={(level) => setUserPreferences(prev => ({ ...prev, experienceLevel: level }))}
          onNext={() => setCurrentStep(2)}
          onBack={() => setCurrentStep(0)}
        />
      )
    },
    {
      id: 'usecase',
      title: 'What Will You Create?',
      description: 'Tell us about your primary design needs',
      icon: <Lightbulb className="w-8 h-8" />,
      component: (
        <UseCaseStep 
          value={userPreferences.primaryUseCase}
          onChange={(useCase) => setUserPreferences(prev => ({ ...prev, primaryUseCase: useCase }))}
          onNext={() => setCurrentStep(3)}
          onBack={() => setCurrentStep(1)}
        />
      )
    },
    {
      id: 'styles',
      title: 'Design Styles You Love',
      description: 'Choose styles that inspire you',
      icon: <Palette className="w-8 h-8" />,
      component: (
        <StylePreferencesStep 
          values={userPreferences.designStyles}
          onChange={(styles) => setUserPreferences(prev => ({ ...prev, designStyles: styles }))}
          onNext={() => setCurrentStep(4)}
          onBack={() => setCurrentStep(2)}
        />
      )
    },
    {
      id: 'features',
      title: 'Features You\'re Excited About',
      description: 'Select the features you want to explore first',
      icon: <Star className="w-8 h-8" />,
      component: (
        <FeaturesStep 
          values={userPreferences.interestedFeatures}
          onChange={(features) => setUserPreferences(prev => ({ ...prev, interestedFeatures: features }))}
          onNext={() => setCurrentStep(5)}
          onBack={() => setCurrentStep(3)}
        />
      )
    },
    {
      id: 'complete',
      title: 'You\'re All Set!',
      description: 'Ready to start creating amazing designs',
      icon: <Award className="w-8 h-8" />,
      component: (
        <CompletionStep 
          preferences={userPreferences}
          onStartTour={() => {
            setIsCompleting(true);
            setTimeout(() => {
              onComplete(userPreferences);
              setShowGuidedTour(true);
            }, 1000);
          }}
          onFinish={() => {
            setIsCompleting(true);
            setTimeout(() => {
              onComplete(userPreferences);
              onClose();
            }, 1000);
          }}
          isCompleting={isCompleting}
        />
      )
    }
  ];

  const progress = ((currentStep + 1) / onboardingSteps.length) * 100;

  return (
    <>
      {/* Main Onboarding Dialog */}
      <Dialog open={isOpen && !showGuidedTour} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                  {onboardingSteps[currentStep]?.icon}
                </div>
                <div>
                  <DialogTitle className="text-xl">
                    {onboardingSteps[currentStep]?.title}
                  </DialogTitle>
                  <DialogDescription className="text-base">
                    {onboardingSteps[currentStep]?.description}
                  </DialogDescription>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Step {currentStep + 1} of {onboardingSteps.length}</span>
                <span>{Math.round(progress)}% Complete</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          </DialogHeader>
          
          <div className="py-4">
            {onboardingSteps[currentStep]?.component}
          </div>
        </DialogContent>
      </Dialog>

      {/* Guided Tour */}
      {showGuidedTour && (
        <GuidedTour 
          onComplete={() => {
            setShowGuidedTour(false);
            onClose();
          }}
          userPreferences={userPreferences}
        />
      )}
    </>
  );
};

// Welcome Step Component
const WelcomeStep: React.FC<{
  onNext: () => void;
  onSkip?: () => void;
}> = ({ onNext, onSkip }) => {
  return (
    <div className="text-center space-y-6">
      <div className="relative">
        <div className="w-32 h-32 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full mx-auto flex items-center justify-center">
          <Magic className="w-16 h-16 text-white" />
        </div>
        <div className="absolute -top-2 -right-2 w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-yellow-800" />
        </div>
      </div>
      
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">
          Welcome to FashAI Brand Forge! 🚀
        </h2>
        <p className="text-lg text-gray-600 max-w-lg mx-auto">
          Create stunning designs with AI-powered tools, professional templates, and intuitive editing features.
        </p>
      </div>
      
      <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
        <div className="text-center p-3 bg-blue-50 rounded-lg">
          <Wand2 className="w-6 h-6 text-blue-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-blue-900">AI-Powered</p>
        </div>
        <div className="text-center p-3 bg-green-50 rounded-lg">
          <Paintbrush className="w-6 h-6 text-green-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-green-900">Easy to Use</p>
        </div>
        <div className="text-center p-3 bg-purple-50 rounded-lg">
          <Crown className="w-6 h-6 text-purple-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-purple-900">Professional</p>
        </div>
      </div>
      
      <div className="flex gap-3 justify-center">
        {onSkip && (
          <Button variant="outline" onClick={onSkip}>
            Skip Setup
          </Button>
        )}
        <Button onClick={onNext} className="px-8">
          Let's Get Started
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
};

// Experience Level Step
const ExperienceStep: React.FC<{
  value: UserPreferences['experienceLevel'];
  onChange: (level: UserPreferences['experienceLevel']) => void;
  onNext: () => void;
  onBack: () => void;
}> = ({ value, onChange, onNext, onBack }) => {
  const levels = [
    {
      id: 'beginner' as const,
      title: 'Beginner',
      description: 'New to design, looking for easy-to-use tools',
      icon: <Target className="w-8 h-8" />,
      features: ['Simple templates', 'Guided tutorials', 'One-click effects']
    },
    {
      id: 'intermediate' as const,
      title: 'Intermediate',
      description: 'Some design experience, want more control',
      icon: <Settings className="w-8 h-8" />,
      features: ['Advanced tools', 'Custom templates', 'Layer management']
    },
    {
      id: 'advanced' as const,
      title: 'Advanced',
      description: 'Experienced designer, need professional features',
      icon: <Crown className="w-8 h-8" />,
      features: ['Vector editing', 'Custom assets', 'Export options']
    }
  ];

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          What's your design experience level?
        </h3>
        <p className="text-gray-600">
          We'll customize the interface and suggestions based on your experience.
        </p>
      </div>
      
      <div className="grid gap-4">
        {levels.map((level) => (
          <Card 
            key={level.id}
            className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
              value === level.id ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:bg-gray-50'
            }`}
            onClick={() => onChange(level.id)}
          >
            <CardContent className="p-4">
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  value === level.id ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
                }`}>
                  {level.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold text-gray-900">{level.title}</h4>
                    {value === level.id && <Check className="w-4 h-4 text-blue-600" />}
                  </div>
                  <p className="text-gray-600 mb-2">{level.description}</p>
                  <div className="flex flex-wrap gap-1">
                    {level.features.map((feature, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {feature}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Button onClick={onNext} disabled={!value}>
          Continue
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
};

// Use Case Step
const UseCaseStep: React.FC<{
  value: UserPreferences['primaryUseCase'];
  onChange: (useCase: UserPreferences['primaryUseCase']) => void;
  onNext: () => void;
  onBack: () => void;
}> = ({ value, onChange, onNext, onBack }) => {
  const useCases = [
    {
      id: 'business' as const,
      title: 'Business & Professional',
      description: 'Business cards, presentations, marketing materials',
      icon: <Users className="w-6 h-6" />,
      examples: ['Business cards', 'Letterheads', 'Presentations']
    },
    {
      id: 'social' as const,
      title: 'Social Media',
      description: 'Instagram posts, Facebook covers, social graphics',
      icon: <Share className="w-6 h-6" />,
      examples: ['Instagram posts', 'Story templates', 'Profile banners']
    },
    {
      id: 'marketing' as const,
      title: 'Marketing & Advertising',
      description: 'Flyers, posters, promotional materials',
      icon: <Target className="w-6 h-6" />,
      examples: ['Flyers', 'Banners', 'Email headers']
    },
    {
      id: 'personal' as const,
      title: 'Personal Projects',
      description: 'Invitations, greeting cards, personal branding',
      icon: <Heart className="w-6 h-6" />,
      examples: ['Invitations', 'Greeting cards', 'Photo collages']
    },
    {
      id: 'education' as const,
      title: 'Education & Learning',
      description: 'Course materials, presentations, infographics',
      icon: <BookOpen className="w-6 h-6" />,
      examples: ['Course slides', 'Infographics', 'Worksheets']
    }
  ];

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          What will you primarily use FashAI for?
        </h3>
        <p className="text-gray-600">
          This helps us recommend the best templates and features for your needs.
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {useCases.map((useCase) => (
          <Card 
            key={useCase.id}
            className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
              value === useCase.id ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:bg-gray-50'
            }`}
            onClick={() => onChange(useCase.id)}
          >
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  value === useCase.id ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
                }`}>
                  {useCase.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold text-gray-900">{useCase.title}</h4>
                    {value === useCase.id && <Check className="w-4 h-4 text-blue-600" />}
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{useCase.description}</p>
                  <div className="text-xs text-gray-500">
                    {useCase.examples.join(' • ')}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Button onClick={onNext} disabled={!value}>
          Continue
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
};

// Style Preferences Step
const StylePreferencesStep: React.FC<{
  values: string[];
  onChange: (styles: string[]) => void;
  onNext: () => void;
  onBack: () => void;
}> = ({ values, onChange, onNext, onBack }) => {
  const styles = [
    { id: 'minimal', label: 'Minimal', color: 'bg-gray-100', icon: '🎯' },
    { id: 'modern', label: 'Modern', color: 'bg-blue-100', icon: '✨' },
    { id: 'classic', label: 'Classic', color: 'bg-amber-100', icon: '👑' },
    { id: 'bold', label: 'Bold', color: 'bg-red-100', icon: '⚡' },
    { id: 'elegant', label: 'Elegant', color: 'bg-purple-100', icon: '💎' },
    { id: 'playful', label: 'Playful', color: 'bg-pink-100', icon: '🎨' },
    { id: 'vintage', label: 'Vintage', color: 'bg-orange-100', icon: '📸' },
    { id: 'futuristic', label: 'Futuristic', color: 'bg-cyan-100', icon: '🚀' }
  ];

  const toggleStyle = (styleId: string) => {
    if (values.includes(styleId)) {
      onChange(values.filter(id => id !== styleId));
    } else {
      onChange([...values, styleId]);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Which design styles appeal to you?
        </h3>
        <p className="text-gray-600">
          Select all that apply. We'll suggest templates that match your preferences.
        </p>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {styles.map((style) => {
          const isSelected = values.includes(style.id);
          return (
            <Button
              key={style.id}
              variant={isSelected ? 'default' : 'outline'}
              className={`h-20 flex flex-col items-center gap-2 ${!isSelected ? style.color : ''}`}
              onClick={() => toggleStyle(style.id)}
            >
              <span className="text-2xl">{style.icon}</span>
              <span className="text-sm font-medium">{style.label}</span>
              {isSelected && <Check className="w-4 h-4" />}
            </Button>
          );
        })}
      </div>
      
      <div className="text-center">
        <Badge variant="outline">
          {values.length} style{values.length !== 1 ? 's' : ''} selected
        </Badge>
      </div>
      
      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Button onClick={onNext}>
          Continue
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
};

// Features Step
const FeaturesStep: React.FC<{
  values: string[];
  onChange: (features: string[]) => void;
  onNext: () => void;
  onBack: () => void;
}> = ({ values, onChange, onNext, onBack }) => {
  const features = [
    {
      id: 'ai-generation',
      title: 'AI Image Generation',
      description: 'Create custom images with AI prompts',
      icon: <Magic className="w-5 h-5" />
    },
    {
      id: 'templates',
      title: 'Professional Templates',
      description: 'Ready-made designs for quick starts',
      icon: <Layers className="w-5 h-5" />
    },
    {
      id: 'typography',
      title: 'Advanced Typography',
      description: 'Font pairing and text effects',
      icon: <Type className="w-5 h-5" />
    },
    {
      id: 'vector-tools',
      title: 'Vector Editing',
      description: 'Professional vector drawing tools',
      icon: <Move className="w-5 h-5" />
    },
    {
      id: 'photo-editing',
      title: 'Photo Editing',
      description: 'Image filters and adjustments',
      icon: <Image className="w-5 h-5" />
    },
    {
      id: 'collaboration',
      title: 'Team Collaboration',
      description: 'Share and work together on designs',
      icon: <Users className="w-5 h-5" />
    }
  ];

  const toggleFeature = (featureId: string) => {
    if (values.includes(featureId)) {
      onChange(values.filter(id => id !== featureId));
    } else {
      onChange([...values, featureId]);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Which features are you most excited about?
        </h3>
        <p className="text-gray-600">
          We'll prioritize these in your guided tour and recommendations.
        </p>
      </div>
      
      <div className="grid gap-3">
        {features.map((feature) => {
          const isSelected = values.includes(feature.id);
          return (
            <Card 
              key={feature.id}
              className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
                isSelected ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:bg-gray-50'
              }`}
              onClick={() => toggleFeature(feature.id)}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    isSelected ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {feature.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-gray-900">{feature.title}</h4>
                      {isSelected && <Check className="w-4 h-4 text-blue-600" />}
                    </div>
                    <p className="text-sm text-gray-600">{feature.description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      
      <div className="text-center">
        <Badge variant="outline">
          {values.length} feature{values.length !== 1 ? 's' : ''} selected
        </Badge>
      </div>
      
      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Button onClick={onNext}>
          Continue
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
};

// Completion Step
const CompletionStep: React.FC<{
  preferences: UserPreferences;
  onStartTour: () => void;
  onFinish: () => void;
  isCompleting: boolean;
}> = ({ preferences, onStartTour, onFinish, isCompleting }) => {
  return (
    <div className="text-center space-y-6">
      <div className="relative">
        <div className="w-24 h-24 bg-gradient-to-br from-green-500 to-blue-600 rounded-full mx-auto flex items-center justify-center">
          <Check className="w-12 h-12 text-white" />
        </div>
        <div className="absolute -top-2 -right-2 w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center animate-pulse">
          <Star className="w-4 h-4 text-yellow-800" />
        </div>
      </div>
      
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">
          Perfect! You're all set up! 🎉
        </h2>
        <p className="text-gray-600 max-w-md mx-auto">
          Based on your preferences, we've customized FashAI Brand Forge just for you.
        </p>
      </div>
      
      {/* Preferences Summary */}
      <div className="bg-gray-50 rounded-lg p-4 max-w-md mx-auto">
        <h3 className="font-semibold text-gray-900 mb-3">Your Preferences</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Experience:</span>
            <Badge variant="outline">{preferences.experienceLevel}</Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Primary use:</span>
            <Badge variant="outline">{preferences.primaryUseCase}</Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Styles:</span>
            <span className="text-gray-900">{preferences.designStyles.length} selected</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Features:</span>
            <span className="text-gray-900">{preferences.interestedFeatures.length} selected</span>
          </div>
        </div>
      </div>
      
      <div className="space-y-3">
        <Button onClick={onStartTour} className="w-full" disabled={isCompleting}>
          {isCompleting ? (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Setting up...
            </div>
          ) : (
            <>
              <Play className="w-4 h-4 mr-2" />
              Start Guided Tour
            </>
          )}
        </Button>
        <Button variant="outline" onClick={onFinish} className="w-full" disabled={isCompleting}>
          Skip Tour - Start Creating
        </Button>
      </div>
      
      <div className="text-xs text-gray-500">
        You can always access the guided tour later from the help menu
      </div>
    </div>
  );
};

// Guided Tour Component
const GuidedTour: React.FC<{
  onComplete: () => void;
  userPreferences: UserPreferences;
}> = ({ onComplete, userPreferences }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  
  const tourSteps: FeatureHighlight[] = [
    {
      id: 'canvas',
      title: 'Your Creative Canvas',
      description: 'This is where all the magic happens. You can add text, images, shapes, and more.',
      icon: <Paintbrush className="w-5 h-5" />,
      position: { x: 50, y: 50 }
    },
    {
      id: 'toolbar',
      title: 'Design Tools',
      description: 'Access all your design tools here. From text editing to shape creation.',
      icon: <Settings className="w-5 h-5" />,
      position: { x: 10, y: 20 }
    },
    {
      id: 'templates',
      title: 'Template Library',
      description: 'Browse hundreds of professional templates to get started quickly.',
      icon: <Layers className="w-5 h-5" />,
      position: { x: 85, y: 20 }
    },
    {
      id: 'ai-tools',
      title: 'AI Generation',
      description: 'Use AI to generate custom images and assets for your designs.',
      icon: <Magic className="w-5 h-5" />,
      position: { x: 85, y: 60 }
    }
  ];
  
  const nextStep = () => {
    if (currentStep < tourSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      completeTour();
    }
  };
  
  const completeTour = () => {
    setIsVisible(false);
    setTimeout(() => {
      onComplete();
    }, 300);
  };
  
  if (!isVisible) return null;
  
  const currentHighlight = tourSteps[currentStep];
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <Card className="w-full max-w-md mx-4">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                {currentHighlight.icon}
              </div>
              <div>
                <CardTitle className="text-lg">{currentHighlight.title}</CardTitle>
                <p className="text-sm text-gray-600">
                  Step {currentStep + 1} of {tourSteps.length}
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={completeTour}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          <Progress value={((currentStep + 1) / tourSteps.length) * 100} className="h-2" />
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-gray-600">{currentHighlight.description}</p>
          
          <div className="flex justify-between">
            <Button 
              variant="outline" 
              onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
              disabled={currentStep === 0}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>
            <Button onClick={nextStep}>
              {currentStep === tourSteps.length - 1 ? (
                <>
                  Finish Tour
                  <Check className="w-4 h-4 ml-2" />
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          </div>
          
          <div className="text-center">
            <Button variant="ghost" size="sm" onClick={completeTour}>
              Skip Tour
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

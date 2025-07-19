
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Sparkles, 
  Zap, 
  Upload, 
  Palette, 
  Download,
  ArrowRight,
  Clock,
  CheckCircle,
  PlayCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

interface QuickStartOption {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  action: () => void;
  badge?: string;
}

export const QuickStart = () => {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState<number>(0);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    // Get current user
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });
  }, []);

  const quickStartOptions: QuickStartOption[] = [
    {
      id: 'ai-generate',
      title: 'AI Generate Design',
      description: 'Describe your idea and let AI create a unique design',
      icon: <Sparkles className="w-6 h-6" />,
      action: () => handleAIGenerate(),
      badge: 'Most Popular'
    },
    {
      id: 'upload-image',
      title: 'Upload Your Image',
      description: 'Start with your own artwork or photo',
      icon: <Upload className="w-6 h-6" />,
      action: () => handleUploadImage()
    },
    {
      id: 'browse-templates',
      title: 'Browse Templates',
      description: 'Choose from thousands of pre-made designs',
      icon: <Palette className="w-6 h-6" />,
      action: () => handleBrowseTemplates()
    },
    {
      id: 'famous-designs',
      title: 'Famous Designs',
      description: 'Get inspired by iconic designs',
      icon: <PlayCircle className="w-6 h-6" />,
      action: () => handleFamousDesigns()
    }
  ];

  const handleAIGenerate = async () => {
    if (!prompt.trim()) {
      toast.error('Please enter a design idea first');
      return;
    }

    setIsGenerating(true);
    
    try {
      // Navigate to design page with prompt
      navigate(`/design?prompt=${encodeURIComponent(prompt.trim())}`);
    } catch (error) {
      console.error('Failed to start AI generation:', error);
      toast.error('Failed to start generation. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUploadImage = () => {
    navigate('/design/canvas');
  };

  const handleBrowseTemplates = () => {
    navigate('/catalog');
  };

  const handleFamousDesigns = () => {
    navigate('/famous-designs');
  };

  const handleQuickPrompt = (quickPrompt: string) => {
    setPrompt(quickPrompt);
  };

  const steps = [
    {
      title: 'Choose Your Starting Point',
      description: 'Pick how you want to create your design',
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quickStartOptions.map((option) => (
            <Card 
              key={option.id}
              className="p-6 hover:shadow-lg transition-all cursor-pointer border-2 border-transparent hover:border-blue-200"
              onClick={option.action}
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-blue-100 rounded-lg text-blue-600">
                  {option.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-semibold text-gray-900">{option.title}</h3>
                    {option.badge && (
                      <Badge variant="secondary" className="text-xs">
                        {option.badge}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mb-3">{option.description}</p>
                  <Button size="sm" variant="outline" className="w-full">
                    Get Started
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )
    },
    {
      title: 'AI Quick Generate',
      description: 'Start with AI generation for instant results',
      content: (
        <div className="max-w-2xl mx-auto">
          <Card className="p-6">
            <div className="space-y-4">
              <div>
                <label htmlFor="quick-prompt" className="block text-sm font-medium text-gray-700 mb-2">
                  Describe your design idea
                </label>
                <Input
                  id="quick-prompt"
                  type="text"
                  placeholder="e.g., cool dragon breathing fire, vintage coffee logo, abstract geometric pattern..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="text-lg py-3"
                  onKeyDown={(e) => e.key === 'Enter' && handleAIGenerate()}
                />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {[
                  'Fierce lion roaring',
                  'Vintage rose tattoo',
                  'Neon cyberpunk skull',
                  'Minimalist mountain',
                  'Space galaxy design',
                  'Retro surf logo'
                ].map((quickPrompt) => (
                  <Button
                    key={quickPrompt}
                    variant="ghost"
                    size="sm"
                    onClick={() => handleQuickPrompt(quickPrompt)}
                    className="text-xs p-2 h-auto"
                  >
                    "{quickPrompt}"
                  </Button>
                ))}
              </div>

              <Button
                onClick={handleAIGenerate}
                disabled={!prompt.trim() || isGenerating}
                size="lg"
                className="w-full"
              >
                {isGenerating ? (
                  <>
                    <Clock className="w-5 h-5 mr-2 animate-spin" />
                    Starting Generation...
                  </>
                ) : (
                  <>
                    <Zap className="w-5 h-5 mr-2" />
                    Generate Design with AI
                  </>
                )}
              </Button>
            </div>
          </Card>
        </div>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Create Your Design in Minutes
            </h1>
            <p className="text-xl text-gray-600 mb-6">
              Choose your preferred way to start creating amazing t-shirt designs
            </p>
            
            {/* Progress indicator */}
            <div className="flex items-center justify-center gap-2 mb-8">
              {steps.map((_, index) => (
                <div
                  key={index}
                  className={`w-3 h-3 rounded-full transition-colors ${
                    index <= activeStep ? 'bg-blue-600' : 'bg-gray-300'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Main Content */}
          <div className="space-y-8">
            <Card className="p-8">
              <div className="mb-6">
                <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                  {steps[activeStep]?.title}
                </h2>
                <p className="text-gray-600">
                  {steps[activeStep]?.description}
                </p>
              </div>

              {steps[activeStep]?.content}
            </Card>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="p-6 text-center">
                <div className="text-3xl font-bold text-blue-600 mb-2">50K+</div>
                <div className="text-gray-600">Designs Created</div>
              </Card>
              <Card className="p-6 text-center">
                <div className="text-3xl font-bold text-green-600 mb-2">4.9★</div>
                <div className="text-gray-600">User Rating</div>
              </Card>
              <Card className="p-6 text-center">
                <div className="text-3xl font-bold text-purple-600 mb-2">30s</div>
                <div className="text-gray-600">Avg. Generation Time</div>
              </Card>
            </div>

            {/* Feature Highlights */}
            <Card className="p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                What makes our platform special?
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { icon: <Sparkles className="w-5 h-5" />, title: 'AI-Powered', desc: 'Advanced AI creates unique designs' },
                  { icon: <Zap className="w-5 h-5" />, title: 'Lightning Fast', desc: 'Generate designs in seconds' },
                  { icon: <Palette className="w-5 h-5" />, title: 'Full Editor', desc: 'Complete design customization' },
                  { icon: <Download className="w-5 h-5" />, title: 'High Quality', desc: 'Print-ready HD downloads' }
                ].map((feature, index) => (
                  <div key={index} className="text-center">
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 mx-auto mb-3">
                      {feature.icon}
                    </div>
                    <h4 className="font-semibold text-gray-900 mb-1">{feature.title}</h4>
                    <p className="text-sm text-gray-600">{feature.desc}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

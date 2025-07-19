
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { 
  Sparkles, 
  Wand2, 
  Brain, 
  Palette, 
  Target, 
  TrendingUp,
  Settings,
  RefreshCw,
  Download,
  Eye,
  ThumbsUp,
  ThumbsDown,
  Lightbulb,
  Zap
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Canvas } from 'fabric';

interface StyleCategory {
  id: string;
  name: string;
  display_name: string;
  icon_name: string;
  base_prompts: string[];
  popularity_score: number;
  example_tags: string[];
}

interface UserAIPreferences {
  id: string;
  user_id: string;
  preferred_styles: string[];
  complexity_level: 'simple' | 'moderate' | 'complex';
  color_preferences: string[];
  avoid_themes: string[];
  generation_history: any[];
  learning_data: any;
}

interface AIGeneration {
  id: string;
  user_id: string;
  original_prompt: string;
  enhanced_prompt: string;
  style_applied: string;
  generation_params: any;
  result_url: string;
  quality_score: number;
  user_rating: number | null;
  created_at: string;
}

interface EnhancedMultiModelAIProps {
  canvas: Canvas | null;
  onImageGenerated?: (imageUrl: string, prompt: string) => void;
}

// Mock data for development
const mockStyleCategories: StyleCategory[] = [
  {
    id: '1',
    name: 'minimalist',
    display_name: 'Minimalist',
    icon_name: 'Circle',
    base_prompts: ['clean', 'simple', 'modern'],
    popularity_score: 85,
    example_tags: ['clean', 'simple', 'modern']
  },
  {
    id: '2', 
    name: 'vintage',
    display_name: 'Vintage',
    icon_name: 'Clock',
    base_prompts: ['retro', 'classic', 'aged'],
    popularity_score: 70,
    example_tags: ['retro', 'classic', 'aged']
  },
  {
    id: '3',
    name: 'abstract',
    display_name: 'Abstract',
    icon_name: 'Shapes',
    base_prompts: ['artistic', 'creative', 'unique'],
    popularity_score: 65,
    example_tags: ['artistic', 'creative', 'unique']
  }
];

const mockUserPreferences: UserAIPreferences = {
  id: '1',
  user_id: '1',
  preferred_styles: ['minimalist', 'modern'],
  complexity_level: 'moderate',
  color_preferences: ['blue', 'white', 'gray'],
  avoid_themes: ['dark', 'gothic'],
  generation_history: [],
  learning_data: {}
};

export const EnhancedMultiModelAI: React.FC<EnhancedMultiModelAIProps> = ({
  canvas,
  onImageGenerated
}) => {
  const { toast } = useToast();
  
  // State management
  const [prompt, setPrompt] = useState('');
  const [enhancedPrompt, setEnhancedPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('');
  const [complexityLevel, setComplexityLevel] = useState<'simple' | 'moderate' | 'complex'>('moderate');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [currentModel, setCurrentModel] = useState('dall-e-3');
  
  // Data states with mock data
  const [styleCategories, setStyleCategories] = useState<StyleCategory[]>(mockStyleCategories);
  const [userPreferences, setUserPreferences] = useState<UserAIPreferences>(mockUserPreferences);
  const [recentGenerations, setRecentGenerations] = useState<AIGeneration[]>([]);
  const [isLearningMode, setIsLearningMode] = useState(true);
  
  // Advanced settings
  const [customParameters, setCustomParameters] = useState({
    creativity: 0.7,
    coherence: 0.8,
    style_strength: 0.6,
    color_harmony: 0.9
  });

  // Load user data on component mount (using mock data for now)
  useEffect(() => {
    loadUserData();
    loadStyleCategories();
    loadRecentGenerations();
  }, []);

  const loadUserData = async () => {
    try {
      // Mock loading user preferences
      console.log('Loading user AI preferences...');
      // Using mock data instead of database query
      setUserPreferences(mockUserPreferences);
    } catch (error) {
      console.error('Error loading user preferences:', error);
    }
  };

  const loadStyleCategories = async () => {
    try {
      // Mock loading style categories
      console.log('Loading style categories...');
      // Using mock data instead of database query
      setStyleCategories(mockStyleCategories);
    } catch (error) {
      console.error('Error loading style categories:', error);
    }
  };

  const loadRecentGenerations = async () => {
    try {
      // Mock loading recent generations
      console.log('Loading recent generations...');
      // Using mock data instead of database query
      setRecentGenerations([]);
    } catch (error) {
      console.error('Error loading recent generations:', error);
    }
  };

  const enhancePrompt = async () => {
    if (!prompt.trim()) return;

    try {
      setIsGenerating(true);
      setGenerationProgress(25);

      // Simulate AI enhancement process
      const styleContext = selectedStyle ? 
        styleCategories.find(s => s.name === selectedStyle)?.base_prompts.join(', ') || '' : '';
      
      const userStyleContext = userPreferences.preferred_styles.join(', ');
      const avoidContext = userPreferences.avoid_themes.join(', ');

      let enhanced = prompt;
      
      // Add style context
      if (styleContext) {
        enhanced = `${enhanced}, ${styleContext} style`;
      }

      // Add user preferences
      if (userStyleContext && isLearningMode) {
        enhanced = `${enhanced}, incorporating ${userStyleContext} elements`;
      }

      // Add complexity adjustments
      switch (complexityLevel) {
        case 'simple':
          enhanced = `${enhanced}, clean and simple composition`;
          break;
        case 'complex':
          enhanced = `${enhanced}, rich details and intricate composition`;
          break;
        default:
          enhanced = `${enhanced}, balanced composition`;
      }

      setGenerationProgress(75);
      
      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setEnhancedPrompt(enhanced);
      setGenerationProgress(100);
      
      toast({
        title: "Prompt Enhanced! ✨",
        description: "Your prompt has been optimized with AI suggestions.",
      });

    } catch (error) {
      console.error('Prompt enhancement failed:', error);
      toast({
        title: "Enhancement Failed",
        description: "Could not enhance the prompt. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
      setTimeout(() => setGenerationProgress(0), 2000);
    }
  };

  const generateImage = async () => {
    const finalPrompt = enhancedPrompt || prompt;
    if (!finalPrompt.trim()) return;

    try {
      setIsGenerating(true);
      setGenerationProgress(0);

      // Simulate generation process
      const progressSteps = [10, 30, 50, 70, 85, 100];
      for (const step of progressSteps) {
        setGenerationProgress(step);
        await new Promise(resolve => setTimeout(resolve, 800));
      }

      // Mock successful generation
      const mockImageUrl = `https://picsum.photos/512/512?random=${Date.now()}`;
      
      // Record generation
      const newGeneration: AIGeneration = {
        id: Date.now().toString(),
        user_id: '1',
        original_prompt: prompt,
        enhanced_prompt: enhancedPrompt,
        style_applied: selectedStyle,
        generation_params: customParameters,
        result_url: mockImageUrl,
        quality_score: Math.random() * 100,
        user_rating: null,
        created_at: new Date().toISOString()
      };

      setRecentGenerations(prev => [newGeneration, ...prev.slice(0, 9)]);

      if (onImageGenerated) {
        onImageGenerated(mockImageUrl, finalPrompt);
      }

      toast({
        title: "Image Generated! 🎨",
        description: "Your AI-generated image is ready.",
      });

    } catch (error) {
      console.error('Image generation failed:', error);
      toast({
        title: "Generation Failed",
        description: "Could not generate the image. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
      setGenerationProgress(0);
    }
  };

  const rateGeneration = async (generationId: string, rating: number) => {
    try {
      setRecentGenerations(prev => 
        prev.map(gen => 
          gen.id === generationId 
            ? { ...gen, user_rating: rating }
            : gen
        )
      );

      // In a real implementation, this would update the database
      console.log('Rating saved:', { generationId, rating });
      
      toast({
        title: "Rating Saved",
        description: "Thank you for your feedback!",
      });
    } catch (error) {
      console.error('Failed to save rating:', error);
    }
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5" />
          Enhanced AI Studio
          {isLearningMode && <Badge variant="secondary">Learning Mode</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="generate" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="generate">Generate</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="generate" className="space-y-4">
            {/* Prompt Input */}
            <div className="space-y-2">
              <Label>Your Creative Prompt</Label>
              <Textarea
                placeholder="Describe what you want to create..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="min-h-[80px]"
              />
            </div>

            {/* Style Selection */}
            <div className="space-y-2">
              <Label>Style Category</Label>
              <Select value={selectedStyle} onValueChange={setSelectedStyle}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a style..." />
                </SelectTrigger>
                <SelectContent>
                  {styleCategories.map((style) => (
                    <SelectItem key={style.id} value={style.name}>
                      <div className="flex items-center gap-2">
                        <span>{style.display_name}</span>
                        <Badge variant="outline" className="text-xs">
                          {style.popularity_score}% popular
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Complexity Level */}
            <div className="space-y-2">
              <Label>Complexity Level</Label>
              <Select value={complexityLevel} onValueChange={(value: any) => setComplexityLevel(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="simple">Simple & Clean</SelectItem>
                  <SelectItem value="moderate">Balanced Detail</SelectItem>
                  <SelectItem value="complex">Rich & Detailed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Enhanced Prompt Display */}
            {enhancedPrompt && (
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  AI-Enhanced Prompt
                </Label>
                <div className="bg-blue-50 p-3 rounded-lg border">
                  <p className="text-sm">{enhancedPrompt}</p>
                </div>
              </div>
            )}

            {/* Progress Bar */}
            {isGenerating && (
              <div className="space-y-2">
                <Label>Generation Progress</Label>
                <Progress value={generationProgress} className="w-full" />
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2">
              <Button 
                onClick={enhancePrompt}
                disabled={!prompt.trim() || isGenerating}
                variant="outline"
                className="flex-1"
              >
                <Wand2 className="w-4 h-4 mr-2" />
                Enhance Prompt
              </Button>
              <Button 
                onClick={generateImage}
                disabled={!prompt.trim() || isGenerating}
                className="flex-1"
              >
                <Zap className="w-4 h-4 mr-2" />
                {isGenerating ? 'Generating...' : 'Generate Image'}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Recent Generations</Label>
                <Button variant="outline" size="sm" onClick={loadRecentGenerations}>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Refresh
                </Button>
              </div>

              {recentGenerations.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Lightbulb className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No generations yet. Create your first AI image!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentGenerations.map((generation) => (
                    <Card key={generation.id} className="p-3">
                      <div className="flex items-start gap-3">
                        <img 
                          src={generation.result_url} 
                          alt="Generated" 
                          className="w-16 h-16 rounded object-cover"
                        />
                        <div className="flex-1 space-y-1">
                          <p className="text-sm font-medium">{generation.original_prompt}</p>
                          <p className="text-xs text-gray-500">
                            Style: {generation.style_applied || 'None'}
                          </p>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => rateGeneration(generation.id, 1)}
                              className={generation.user_rating === 1 ? 'text-green-600' : ''}
                            >
                              <ThumbsUp className="w-3 h-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => rateGeneration(generation.id, -1)}
                              className={generation.user_rating === -1 ? 'text-red-600' : ''}
                            >
                              <ThumbsDown className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="settings" className="space-y-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Learning Mode</Label>
                <Switch
                  checked={isLearningMode}
                  onCheckedChange={setIsLearningMode}
                />
              </div>

              <div className="space-y-2">
                <Label>AI Model</Label>
                <Select value={currentModel} onValueChange={setCurrentModel}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dall-e-3">DALL-E 3 (Highest Quality)</SelectItem>
                    <SelectItem value="dall-e-2">DALL-E 2 (Faster)</SelectItem>
                    <SelectItem value="stable-diffusion">Stable Diffusion</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3">
                <Label>Advanced Parameters</Label>
                
                {Object.entries(customParameters).map(([key, value]) => (
                  <div key={key} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-sm capitalize">{key.replace('_', ' ')}</span>
                      <span className="text-xs text-gray-500">{value}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={value}
                      onChange={(e) => setCustomParameters(prev => ({
                        ...prev,
                        [key]: parseFloat(e.target.value)
                      }))}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

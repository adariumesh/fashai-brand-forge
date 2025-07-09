import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Canvas } from 'fabric';
import { 
  Brain, 
  Sparkles, 
  Wand2, 
  RefreshCw, 
  Star, 
  Palette,
  Eye,
  Heart,
  Download,
  Settings,
  Lightbulb,
  Zap,
  Shuffle,
  TrendingUp,
  ChevronRight,
  ChevronDown,
  X,
  Check,
  Clock,
  AlertCircle,
  ThumbsUp,
  ThumbsDown
} from 'lucide-react';

interface UserAIPreferences {
  favorite_styles?: string[];
  quality_preference?: string;
  auto_enhance_prompts?: boolean;
  successful_generations?: number;
  total_generations?: number;
}

interface AIGenerationRecord {
  id: string;
  prompt: string;
  service_used: string;
  created_at: string;
  feedback_rating?: number;
  feedback_comment?: string;
}

interface AIGenerationRequest {
  action: 'surprise-me' | 'style-variation' | 'enhance-prompt' | 'smart-suggestions';
  prompt?: string;
  style?: string;
  originalDesign?: string;
  variationType?: string;
  userPreferences?: UserAIPreferences;
}

interface AIGenerationResponse {
  success: boolean;
  image?: {
    url: string;
    width: number;
    height: number;
    service: string;
  };
  suggestions?: Array<{
    category: string;
    prompt: string;
    enhanced: string;
  }>;
  metadata?: {
    prompt: string;
    service: string;
    category: string;
    action: string;
  };
  error?: string;
}

interface StyleCategory {
  id: string;
  name: string;
  display_name: string;
  description: string;
  icon_name: string;
  preview_image_url?: string;
  base_prompts: string[];
  style_modifiers: string[];
  popularity_score: number;
}

interface EnhancedMultiModelAIProps {
  canvas: Canvas | null;
  onAIGenerate: (imageUrl: string, metadata?: AIGenerationResponse['metadata']) => void;
  currentDesign?: string;
  isVisible?: boolean;
}

export const EnhancedMultiModelAI: React.FC<EnhancedMultiModelAIProps> = ({ 
  canvas, 
  onAIGenerate, 
  currentDesign,
  isVisible = true 
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('surprise-me');
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('');
  const [variationType, setVariationType] = useState('color-shift');
  const [styleCategories, setStyleCategories] = useState<StyleCategory[]>([]);
  const [userPreferences, setUserPreferences] = useState<UserAIPreferences | null>(null);
  const [generationHistory, setGenerationHistory] = useState<AIGenerationRecord[]>([]);
  const [smartSuggestions, setSmartSuggestions] = useState<AIGenerationResponse['suggestions']>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [currentService, setCurrentService] = useState('');

  // Load style categories and user preferences
  useEffect(() => {
    if (user && isVisible) {
      loadStyleCategories();
      loadUserPreferences();
      loadGenerationHistory();
    }
  }, [user, isVisible]);

  const loadStyleCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('ai_style_categories')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (error) throw error;
      setStyleCategories(data || []);
    } catch (error) {
      console.error('Error loading style categories:', error);
    }
  };

  const loadUserPreferences = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_ai_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      setUserPreferences(data);
    } catch (error) {
      console.error('Error loading user preferences:', error);
    }
  };

  const loadGenerationHistory = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('ai_generations')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setGenerationHistory(data || []);
    } catch (error) {
      console.error('Error loading generation history:', error);
    }
  };

  const generateAI = async (request: AIGenerationRequest) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to use AI generation features",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    setGenerationProgress(0);

    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setGenerationProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + Math.random() * 10;
        });
      }, 500);

      const response = await fetch('/api/v1/ai-surprise-me', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.session?.access_token}`
        },
        body: JSON.stringify(request)
      });

      clearInterval(progressInterval);
      setGenerationProgress(100);

      if (!response.ok) {
        throw new Error(`Generation failed: ${response.status}`);
      }

      const data: AIGenerationResponse = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Generation failed');
      }

      if (data.image) {
        setCurrentService(data.image.service);
        onAIGenerate(data.image.url, data.metadata);
        
        toast({
          title: "AI Generation Complete!",
          description: `Generated with ${data.image.service}`,
          duration: 3000
        });

        // Refresh history
        loadGenerationHistory();
      }

      if (data.suggestions) {
        setSmartSuggestions(data.suggestions);
      }

    } catch (error) {
      console.error('AI Generation error:', error);
      toast({
        title: "Generation Failed",
        description: error.message || "An unexpected error occurred",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
      setGenerationProgress(0);
    }
  };

  const handleSurpriseMe = async (style?: string) => {
    await generateAI({
      action: 'surprise-me',
      style: style || selectedStyle,
      userPreferences
    });
  };

  const handleStyleVariation = async (type: string) => {
    if (!currentDesign) {
      toast({
        title: "No Design Selected",
        description: "Please select a design to create variations",
        variant: "destructive"
      });
      return;
    }

    await generateAI({
      action: 'style-variation',
      originalDesign: currentDesign,
      variationType: type,
      userPreferences
    });
  };

  const handleEnhancePrompt = async () => {
    if (!prompt.trim()) {
      toast({
        title: "Prompt Required",
        description: "Please enter a prompt to enhance",
        variant: "destructive"
      });
      return;
    }

    await generateAI({
      action: 'enhance-prompt',
      prompt: prompt.trim(),
      style: selectedStyle,
      userPreferences
    });
  };

  const handleSmartSuggestions = async () => {
    await generateAI({
      action: 'smart-suggestions',
      userPreferences
    });
  };

  const updateUserPreferences = async (updates: Partial<UserAIPreferences>) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('user_ai_preferences')
        .upsert({
          user_id: user.id,
          ...updates
        });

      if (error) throw error;
      
      setUserPreferences(prev => ({ ...prev, ...updates }));
    } catch (error) {
      console.error('Error updating preferences:', error);
    }
  };

  const addToFavoriteStyles = (style: string) => {
    const favoriteStyles = userPreferences?.favorite_styles || [];
    if (!favoriteStyles.includes(style)) {
      updateUserPreferences({
        favorite_styles: [...favoriteStyles, style]
      });
    }
  };

  const provideFeedback = async (generationId: string, rating: number, comment?: string) => {
    try {
      const { error } = await supabase
        .from('ai_generations')
        .update({
          feedback_rating: rating,
          feedback_comment: comment
        })
        .eq('id', generationId);

      if (error) throw error;

      toast({
        title: "Feedback Submitted",
        description: "Thank you for helping us improve!",
        duration: 2000
      });

      loadGenerationHistory();
    } catch (error) {
      console.error('Error submitting feedback:', error);
    }
  };

  const getStyleIcon = (iconName: string) => {
    const icons = {
      'Minus': <Sparkles className="w-4 h-4" />,
      'Palette': <Palette className="w-4 h-4" />,
      'Leaf': <Lightbulb className="w-4 h-4" />,
      'Building': <TrendingUp className="w-4 h-4" />,
      'Clock': <Clock className="w-4 h-4" />,
      'Cpu': <Zap className="w-4 h-4" />
    };
    return icons[iconName as keyof typeof icons] || <Star className="w-4 h-4" />;
  };

  const variationTypes = [
    { id: 'color-shift', name: 'Color Shift', description: 'Change colors while keeping the design' },
    { id: 'style-transfer', name: 'Style Transfer', description: 'Apply a different artistic style' },
    { id: 'composition-adjust', name: 'Composition', description: 'Adjust layout and composition' },
    { id: 'detail-enhance', name: 'Enhance Details', description: 'Add more details and refinement' },
    { id: 'mood-change', name: 'Mood Change', description: 'Change the overall mood and feel' },
    { id: 'texture-variation', name: 'Texture Effects', description: 'Apply different textures and effects' }
  ];

  if (!isVisible) return null;

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-purple-600" />
          AI Creative Assistant
          <Badge variant="secondary" className="ml-2">
            {currentService || 'Multi-Service'}
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {loading && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <RefreshCw className="w-4 h-4 animate-spin" />
              Generating with AI...
            </div>
            <Progress value={generationProgress} className="h-2" />
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="surprise-me">Surprise Me</TabsTrigger>
            <TabsTrigger value="variations">Variations</TabsTrigger>
            <TabsTrigger value="enhance">Enhance</TabsTrigger>
            <TabsTrigger value="smart">Smart</TabsTrigger>
          </TabsList>

          {/* Surprise Me Tab */}
          <TabsContent value="surprise-me" className="space-y-4">
            <div className="text-center space-y-4">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">Generate Random Design</h3>
                <p className="text-sm text-gray-600">
                  Let AI surprise you with a creative design based on your preferences
                </p>
              </div>

              {/* Style Selection */}
              <div className="space-y-3">
                <Label>Choose a Style Category (Optional)</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {styleCategories.map(category => (
                    <Button
                      key={category.id}
                      variant={selectedStyle === category.name ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedStyle(category.name)}
                      className="flex items-center gap-2 justify-start"
                    >
                      {getStyleIcon(category.icon_name)}
                      <span className="text-xs">{category.display_name}</span>
                    </Button>
                  ))}
                  <Button
                    variant={selectedStyle === '' ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedStyle('')}
                    className="flex items-center gap-2 justify-start"
                  >
                    <Shuffle className="w-4 h-4" />
                    <span className="text-xs">Random</span>
                  </Button>
                </div>
              </div>

              {/* Quick Style Buttons */}
              <div className="flex flex-wrap gap-2 justify-center">
                {userPreferences?.favorite_styles?.slice(0, 3).map((style: string) => (
                  <Button
                    key={style}
                    variant="outline"
                    size="sm"
                    onClick={() => handleSurpriseMe(style)}
                    disabled={loading}
                    className="flex items-center gap-1"
                  >
                    <Heart className="w-3 h-3" />
                    {style}
                  </Button>
                ))}
              </div>

              {/* Main Surprise Me Button */}
              <Button
                size="lg"
                onClick={() => handleSurpriseMe()}
                disabled={loading}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
              >
                <Sparkles className="w-5 h-5 mr-2" />
                Surprise Me!
              </Button>
            </div>
          </TabsContent>

          {/* Variations Tab */}
          <TabsContent value="variations" className="space-y-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">Create Design Variations</h3>
                <p className="text-sm text-gray-600">
                  Generate variations of your current design with different styles and effects
                </p>
              </div>

              {!currentDesign && (
                <div className="text-center p-6 bg-gray-50 rounded-lg">
                  <Eye className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm text-gray-600">
                    No design selected. Please select a design to create variations.
                  </p>
                </div>
              )}

              {currentDesign && (
                <div className="space-y-3">
                  <Label>Select Variation Type</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {variationTypes.map(type => (
                      <Button
                        key={type.id}
                        variant={variationType === type.id ? "default" : "outline"}
                        onClick={() => setVariationType(type.id)}
                        className="flex-col items-start p-3 h-auto"
                      >
                        <div className="font-medium">{type.name}</div>
                        <div className="text-xs text-gray-600 mt-1">
                          {type.description}
                        </div>
                      </Button>
                    ))}
                  </div>

                  <Button
                    size="lg"
                    onClick={() => handleStyleVariation(variationType)}
                    disabled={loading}
                    className="w-full"
                  >
                    <Wand2 className="w-5 h-5 mr-2" />
                    Generate Variation
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Enhance Tab */}
          <TabsContent value="enhance" className="space-y-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">Enhance Your Prompt</h3>
                <p className="text-sm text-gray-600">
                  Let AI enhance your prompt with creative suggestions and improvements
                </p>
              </div>

              <div className="space-y-3">
                <Label htmlFor="prompt">Your Prompt</Label>
                <Textarea
                  id="prompt"
                  placeholder="Enter your design prompt here..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="min-h-[100px]"
                />
              </div>

              <div className="space-y-3">
                <Label>Style Enhancement</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {styleCategories.slice(0, 6).map(category => (
                    <Button
                      key={category.id}
                      variant={selectedStyle === category.name ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedStyle(category.name)}
                      className="flex items-center gap-1 text-xs"
                    >
                      {getStyleIcon(category.icon_name)}
                      {category.display_name}
                    </Button>
                  ))}
                </div>
              </div>

              <Button
                size="lg"
                onClick={handleEnhancePrompt}
                disabled={loading || !prompt.trim()}
                className="w-full"
              >
                <Lightbulb className="w-5 h-5 mr-2" />
                Enhance Prompt
              </Button>
            </div>
          </TabsContent>

          {/* Smart Suggestions Tab */}
          <TabsContent value="smart" className="space-y-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">Smart Suggestions</h3>
                <p className="text-sm text-gray-600">
                  Get personalized design suggestions based on your preferences and trends
                </p>
              </div>

              {smartSuggestions.length === 0 ? (
                <div className="text-center space-y-4">
                  <Button
                    size="lg"
                    onClick={handleSmartSuggestions}
                    disabled={loading}
                    className="w-full"
                  >
                    <Brain className="w-5 h-5 mr-2" />
                    Get Smart Suggestions
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {smartSuggestions.map((suggestion, index) => (
                    <Card key={index} className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline">{suggestion.category}</Badge>
                          </div>
                          <p className="text-sm text-gray-600 mb-2">{suggestion.prompt}</p>
                          <p className="text-xs text-gray-500">{suggestion.enhanced}</p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => generateAI({
                            action: 'enhance-prompt',
                            prompt: suggestion.enhanced,
                            style: suggestion.category
                          })}
                          disabled={loading}
                        >
                          <Zap className="w-4 h-4" />
                        </Button>
                      </div>
                    </Card>
                  ))}
                  
                  <Button
                    variant="outline"
                    onClick={handleSmartSuggestions}
                    disabled={loading}
                    className="w-full"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Get New Suggestions
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Advanced Settings */}
        <div className="border-t pt-4">
          <Button
            variant="ghost"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full flex items-center justify-between"
          >
            <span className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Advanced Settings
            </span>
            {showAdvanced ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </Button>

          {showAdvanced && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Quality Preference</Label>
                  <div className="mt-1 grid grid-cols-3 gap-1">
                    {['fast', 'balanced', 'high_quality'].map(quality => (
                      <Button
                        key={quality}
                        variant={userPreferences?.quality_preference === quality ? "default" : "outline"}
                        size="sm"
                        onClick={() => updateUserPreferences({ quality_preference: quality })}
                        className="text-xs"
                      >
                        {quality.replace('_', ' ')}
                      </Button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium">Auto-enhance Prompts</Label>
                  <div className="mt-1">
                    <Button
                      variant={userPreferences?.auto_enhance_prompts ? "default" : "outline"}
                      size="sm"
                      onClick={() => updateUserPreferences({ 
                        auto_enhance_prompts: !userPreferences?.auto_enhance_prompts 
                      })}
                      className="text-xs"
                    >
                      {userPreferences?.auto_enhance_prompts ? 'Enabled' : 'Disabled'}
                    </Button>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Favorite Styles</Label>
                <div className="mt-1 flex flex-wrap gap-1">
                  {userPreferences?.favorite_styles?.map((style: string) => (
                    <Badge key={style} variant="secondary" className="text-xs">
                      {style}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Generation History */}
        {generationHistory.length > 0 && (
          <div className="border-t pt-4">
            <h4 className="font-medium mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Recent Generations
            </h4>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {generationHistory.slice(0, 3).map((generation, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded text-sm">
                  <div className="flex-1">
                    <p className="font-medium truncate">{generation.prompt}</p>
                    <p className="text-xs text-gray-500">
                      {generation.service_used} • {new Date(generation.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {!generation.feedback_rating && (
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => provideFeedback(generation.id, 5)}
                          className="p-1"
                        >
                          <ThumbsUp className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => provideFeedback(generation.id, 1)}
                          className="p-1"
                        >
                          <ThumbsDown className="w-3 h-3" />
                        </Button>
                      </>
                    )}
                    {generation.feedback_rating && (
                      <Badge variant="secondary" className="text-xs">
                        {generation.feedback_rating}★
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Usage Stats */}
        {userPreferences && (
          <div className="text-xs text-gray-500 text-center pt-2 border-t">
            {userPreferences.successful_generations} successful generations • 
            {userPreferences.total_generations} total attempts
          </div>
        )}
      </CardContent>
    </Card>
  );
};
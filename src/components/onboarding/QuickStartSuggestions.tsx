import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { 
  Zap,
  Lightbulb,
  Rocket,
  Star,
  Clock,
  TrendingUp,
  Users,
  Target,
  Heart,
  ArrowRight,
  Play,
  Sparkles,
  Crown,
  Gift,
  Coffee,
  Briefcase,
  Camera,
  Palette,
  Type,
  Image,
  Layers
} from 'lucide-react';

interface QuickStartSuggestionsProps {
  userPreferences?: {
    experienceLevel: 'beginner' | 'intermediate' | 'advanced';
    primaryUseCase: 'business' | 'social' | 'marketing' | 'personal' | 'education';
    designStyles: string[];
    interestedFeatures: string[];
  };
  onSuggestionSelect?: (suggestion: QuickStartSuggestion) => void;
  onTemplateSelect?: (templateId: string) => void;
  onCreateBlank?: (dimensions: { width: number; height: number }) => void;
}

interface QuickStartSuggestion {
  id: string;
  title: string;
  description: string;
  category: 'template' | 'tutorial' | 'tool' | 'inspiration';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedTime: number; // in minutes
  icon: React.ReactNode;
  action: {
    type: 'template' | 'tutorial' | 'tool' | 'gallery' | 'blank';
    payload?: Record<string, unknown>;
  };
  tags: string[];
  popularity: number;
  isNew?: boolean;
  isPremium?: boolean;
}

interface QuickStartTemplate {
  id: string;
  name: string;
  category: string;
  thumbnail: string;
  dimensions: { width: number; height: number };
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedTime: number;
  tags: string[];
}

export const QuickStartSuggestions: React.FC<QuickStartSuggestionsProps> = ({
  userPreferences,
  onSuggestionSelect,
  onTemplateSelect,
  onCreateBlank
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [suggestions, setSuggestions] = useState<QuickStartSuggestion[]>([]);
  const [popularTemplates, setPopularTemplates] = useState<QuickStartTemplate[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'templates' | 'tutorials' | 'tools'>('all');

  // Generate personalized suggestions based on user preferences
  const generateSuggestions = (): QuickStartSuggestion[] => {
    const baseSuggestions: QuickStartSuggestion[] = [
      {
        id: 'business-card-quick',
        title: 'Create Your Business Card',
        description: 'Professional business card in under 5 minutes',
        category: 'template',
        difficulty: 'beginner',
        estimatedTime: 5,
        icon: <Briefcase className="w-5 h-5" />,
        action: { type: 'template', payload: { category: 'business', subcategory: 'business-cards' } },
        tags: ['business', 'professional', 'networking'],
        popularity: 95,
        isNew: false
      },
      {
        id: 'social-post-quick',
        title: 'Instagram Post Design',
        description: 'Eye-catching social media post',
        category: 'template',
        difficulty: 'beginner',
        estimatedTime: 8,
        icon: <Camera className="w-5 h-5" />,
        action: { type: 'template', payload: { category: 'social', subcategory: 'instagram' } },
        tags: ['social', 'instagram', 'marketing'],
        popularity: 89,
        isNew: false
      },
      {
        id: 'logo-tutorial',
        title: 'Logo Design Basics',
        description: 'Learn to create simple, effective logos',
        category: 'tutorial',
        difficulty: 'intermediate',
        estimatedTime: 15,
        icon: <Lightbulb className="w-5 h-5" />,
        action: { type: 'tutorial', payload: { topic: 'logo-design' } },
        tags: ['logo', 'branding', 'design'],
        popularity: 78,
        isNew: true
      },
      {
        id: 'ai-generation-intro',
        title: 'AI Image Generation',
        description: 'Create custom graphics with AI prompts',
        category: 'tool',
        difficulty: 'beginner',
        estimatedTime: 10,
        icon: <Sparkles className="w-5 h-5" />,
        action: { type: 'tool', payload: { tool: 'ai-generation' } },
        tags: ['ai', 'generation', 'creative'],
        popularity: 92,
        isNew: true,
        isPremium: true
      },
      {
        id: 'typography-advanced',
        title: 'Advanced Typography',
        description: 'Master font pairing and text effects',
        category: 'tutorial',
        difficulty: 'advanced',
        estimatedTime: 20,
        icon: <Type className="w-5 h-5" />,
        action: { type: 'tutorial', payload: { topic: 'typography' } },
        tags: ['typography', 'fonts', 'design'],
        popularity: 71,
        isNew: false
      },
      {
        id: 'vector-drawing',
        title: 'Vector Drawing Tools',
        description: 'Create scalable vector graphics',
        category: 'tool',
        difficulty: 'intermediate',
        estimatedTime: 12,
        icon: <Palette className="w-5 h-5" />,
        action: { type: 'tool', payload: { tool: 'vector-tools' } },
        tags: ['vector', 'drawing', 'graphics'],
        popularity: 68,
        isNew: false
      },
      {
        id: 'inspiration-gallery',
        title: 'Browse Inspiration',
        description: 'Explore trending designs and ideas',
        category: 'inspiration',
        difficulty: 'beginner',
        estimatedTime: 5,
        icon: <Star className="w-5 h-5" />,
        action: { type: 'gallery', payload: { view: 'inspiration' } },
        tags: ['inspiration', 'trends', 'ideas'],
        popularity: 85,
        isNew: false
      },
      {
        id: 'blank-canvas',
        title: 'Start from Scratch',
        description: 'Create your own design from a blank canvas',
        category: 'tool',
        difficulty: 'intermediate',
        estimatedTime: 0,
        icon: <Layers className="w-5 h-5" />,
        action: { type: 'blank', payload: { width: 800, height: 600 } },
        tags: ['custom', 'creative', 'freeform'],
        popularity: 75,
        isNew: false
      }
    ];

    // Personalize suggestions based on user preferences
    if (userPreferences) {
      // Filter by use case
      const useCaseRelevant = baseSuggestions.filter(s => 
        s.tags.includes(userPreferences.primaryUseCase) ||
        s.action.payload?.category === userPreferences.primaryUseCase
      );

      // Filter by experience level
      const levelAppropriate = baseSuggestions.filter(s => {
        if (userPreferences.experienceLevel === 'beginner') {
          return s.difficulty === 'beginner' || s.difficulty === 'intermediate';
        } else if (userPreferences.experienceLevel === 'intermediate') {
          return s.difficulty !== 'advanced';
        }
        return true;
      });

      // Filter by interested features
      const featureRelevant = baseSuggestions.filter(s =>
        userPreferences.interestedFeatures.some(feature => 
          s.tags.includes(feature) || s.action.payload?.tool === feature
        )
      );

      // Combine and prioritize
      const combined = [...new Set([...useCaseRelevant, ...levelAppropriate, ...featureRelevant])];
      
      // Fill with popular suggestions if we don't have enough
      const remaining = baseSuggestions
        .filter(s => !combined.includes(s))
        .sort((a, b) => b.popularity - a.popularity);

      return [...combined, ...remaining].slice(0, 8);
    }

    return baseSuggestions.slice(0, 8);
  };

  // Mock popular templates data
  const getPopularTemplates = (): QuickStartTemplate[] => [
    {
      id: 'business-card-modern',
      name: 'Modern Business Card',
      category: 'business',
      thumbnail: '/templates/thumbnails/business-card-1.jpg',
      dimensions: { width: 400, height: 250 },
      difficulty: 'beginner',
      estimatedTime: 5,
      tags: ['business', 'professional']
    },
    {
      id: 'instagram-story',
      name: 'Instagram Story',
      category: 'social',
      thumbnail: '/templates/thumbnails/instagram-story-1.jpg',
      dimensions: { width: 400, height: 700 },
      difficulty: 'beginner',
      estimatedTime: 8,
      tags: ['social', 'instagram']
    },
    {
      id: 'presentation-slide',
      name: 'Presentation Slide',
      category: 'marketing',
      thumbnail: '/templates/thumbnails/presentation-1.jpg',
      dimensions: { width: 800, height: 600 },
      difficulty: 'intermediate',
      estimatedTime: 12,
      tags: ['marketing', 'presentation']
    },
    {
      id: 'event-poster',
      name: 'Event Poster',
      category: 'event',
      thumbnail: '/templates/thumbnails/event-poster-1.jpg',
      dimensions: { width: 400, height: 600 },
      difficulty: 'intermediate',
      estimatedTime: 15,
      tags: ['event', 'poster']
    }
  ];

  useEffect(() => {
    setLoading(true);
    
    // Simulate loading delay
    setTimeout(() => {
      setSuggestions(generateSuggestions());
      setPopularTemplates(getPopularTemplates());
      setLoading(false);
    }, 1000);
  }, [userPreferences]);

  const handleSuggestionClick = (suggestion: QuickStartSuggestion) => {
    if (onSuggestionSelect) {
      onSuggestionSelect(suggestion);
    }

    // Handle different action types
    switch (suggestion.action.type) {
      case 'template':
        // Navigate to template browser or specific template
        break;
      case 'tutorial':
        // Open tutorial or help section
        break;
      case 'tool':
        // Open specific tool panel
        break;
      case 'gallery':
        // Open inspiration gallery
        break;
      case 'blank':
        if (onCreateBlank) {
          onCreateBlank(suggestion.action.payload);
        }
        break;
    }

    toast({
      title: "Opening " + suggestion.title,
      description: suggestion.description,
      duration: 2000
    });
  };

  const handleTemplateClick = (template: QuickStartTemplate) => {
    if (onTemplateSelect) {
      onTemplateSelect(template.id);
    }

    toast({
      title: "Loading Template",
      description: `Opening ${template.name}`,
      duration: 2000
    });
  };

  const filteredSuggestions = suggestions.filter(s => 
    selectedCategory === 'all' || s.category === selectedCategory
  );

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-100 text-green-800';
      case 'intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'advanced': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'template': return <Layers className="w-4 h-4" />;
      case 'tutorial': return <Lightbulb className="w-4 h-4" />;
      case 'tool': return <Palette className="w-4 h-4" />;
      case 'inspiration': return <Star className="w-4 h-4" />;
      default: return <Zap className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Rocket className="w-5 h-5" />
            Quick Start
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center space-x-4">
              <Skeleton className="h-12 w-12 rounded-lg" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Rocket className="w-5 h-5" />
          Quick Start
          {userPreferences && (
            <Badge variant="outline" className="text-xs">
              Personalized
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Category Filter */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {['all', 'templates', 'tutorials', 'tools'].map((category) => (
            <Button
              key={category}
              variant={selectedCategory === category ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory(category as any)}
              className="whitespace-nowrap"
            >
              {category === 'all' ? 'All' : category.charAt(0).toUpperCase() + category.slice(1)}
            </Button>
          ))}
        </div>

        {/* Quick Start Suggestions */}
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {filteredSuggestions.map((suggestion) => (
            <Card 
              key={suggestion.id}
              className="cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02]"
              onClick={() => handleSuggestionClick(suggestion)}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
                    {suggestion.icon}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-medium text-sm truncate">{suggestion.title}</h3>
                      {suggestion.isNew && (
                        <Badge variant="secondary" className="text-xs">New</Badge>
                      )}
                      {suggestion.isPremium && (
                        <Badge className="text-xs bg-yellow-100 text-yellow-800">
                          <Crown className="w-3 h-3 mr-1" />
                          Pro
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 mb-2 line-clamp-2">
                      {suggestion.description}
                    </p>
                    
                    <div className="flex items-center gap-2 text-xs">
                      <div className="flex items-center gap-1">
                        {getCategoryIcon(suggestion.category)}
                        <span className="text-gray-500 capitalize">{suggestion.category}</span>
                      </div>
                      
                      <Badge variant="outline" className={`text-xs ${getDifficultyColor(suggestion.difficulty)}`}>
                        {suggestion.difficulty}
                      </Badge>
                      
                      {suggestion.estimatedTime > 0 && (
                        <div className="flex items-center gap-1 text-gray-500">
                          <Clock className="w-3 h-3" />
                          <span>{suggestion.estimatedTime}m</span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-1 text-gray-500 ml-auto">
                        <TrendingUp className="w-3 h-3" />
                        <span>{suggestion.popularity}%</span>
                      </div>
                    </div>
                  </div>
                  
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Popular Templates Section */}
        <div className="border-t pt-4">
          <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
            <Star className="w-4 h-4" />
            Popular Templates
          </h3>
          
          <div className="grid grid-cols-2 gap-3">
            {popularTemplates.slice(0, 4).map((template) => (
              <Card
                key={template.id}
                className="cursor-pointer hover:shadow-md transition-all duration-200"
                onClick={() => handleTemplateClick(template)}
              >
                <CardContent className="p-3">
                  <div className="aspect-[4/3] bg-gray-100 rounded-lg mb-2 flex items-center justify-center">
                    <Image className="w-8 h-8 text-gray-400" />
                  </div>
                  <h4 className="text-xs font-medium truncate mb-1">{template.name}</h4>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <Badge variant="outline" className={`text-xs ${getDifficultyColor(template.difficulty)}`}>
                      {template.difficulty}
                    </Badge>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{template.estimatedTime}m</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="border-t pt-4">
          <div className="grid grid-cols-2 gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              className="h-12 flex flex-col items-center gap-1"
              onClick={() => onCreateBlank && onCreateBlank({ width: 800, height: 600 })}
            >
              <Plus className="w-4 h-4" />
              <span className="text-xs">Blank Canvas</span>
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              className="h-12 flex flex-col items-center gap-1"
            >
              <Gift className="w-4 h-4" />
              <span className="text-xs">Browse All</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  BookOpen, 
  Lightbulb, 
  TrendingUp, 
  Palette, 
  Target, 
  Zap,
  CheckCircle,
  Award,
  Users,
  Clock
} from 'lucide-react';

interface EducationalTip {
  id: string;
  title: string;
  description: string;
  category: 'design' | 'marketing' | 'trends' | 'technical';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  readTime: string;
  tips: string[];
}

const EDUCATIONAL_CONTENT: EducationalTip[] = [
  {
    id: 'design-basics',
    title: 'T-Shirt Design Fundamentals',
    description: 'Essential principles every designer should know',
    category: 'design',
    difficulty: 'beginner',
    readTime: '3 min',
    tips: [
      'Keep designs simple and bold for maximum impact',
      'Consider how your design looks at different sizes',
      'Use high contrast colors for better visibility',
      'Leave breathing room around your design elements'
    ]
  },
  {
    id: 'color-theory',
    title: 'Color Psychology in T-Shirt Design',
    description: 'How colors affect perception and sales',
    category: 'design',
    difficulty: 'intermediate',
    readTime: '5 min',
    tips: [
      'Red creates urgency and excitement',
      'Blue builds trust and professionalism',
      'Green represents growth and nature',
      'Black adds sophistication and elegance'
    ]
  },
  {
    id: 'viral-trends',
    title: 'Current Design Trends That Sell',
    description: 'Stay ahead with trending design styles',
    category: 'trends',
    difficulty: 'intermediate',
    readTime: '4 min',
    tips: [
      'Minimalist designs are dominating 2024',
      'Retro and vintage styles remain popular',
      'Hand-drawn illustrations are trending',
      'Typography-focused designs perform well'
    ]
  },
  {
    id: 'ai-prompting',
    title: 'Mastering AI Prompt Engineering',
    description: 'Get better results from AI generation',
    category: 'technical',
    difficulty: 'advanced',
    readTime: '6 min',
    tips: [
      'Be specific about style and mood',
      'Include technical specifications',
      'Use descriptive adjectives',
      'Mention the intended use case'
    ]
  }
];

const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'design': return Palette;
    case 'marketing': return Target;
    case 'trends': return TrendingUp;
    case 'technical': return Zap;
    default: return BookOpen;
  }
};

const getDifficultyColor = (difficulty: string) => {
  switch (difficulty) {
    case 'beginner': return 'bg-green-100 text-green-800';
    case 'intermediate': return 'bg-yellow-100 text-yellow-800';
    case 'advanced': return 'bg-red-100 text-red-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

export const EducationalContent = () => {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-promptheos-charcoal mb-2">
          Learn & Improve
        </h2>
        <p className="text-promptheos-muted-blue">
          Master the art of t-shirt design with expert tips and insights
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {EDUCATIONAL_CONTENT.map((content) => {
          const IconComponent = getCategoryIcon(content.category);
          
          return (
            <Card key={content.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-promptheos-gold/20 rounded-lg">
                      <IconComponent className="w-5 h-5 text-promptheos-gold" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{content.title}</CardTitle>
                      <p className="text-sm text-gray-600 mt-1">
                        {content.description}
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 mt-3">
                  <Badge 
                    className={`text-xs ${getDifficultyColor(content.difficulty)}`}
                  >
                    {content.difficulty}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    <Clock className="w-3 h-3 mr-1" />
                    {content.readTime}
                  </Badge>
                  <Badge variant="outline" className="text-xs capitalize">
                    {content.category}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-promptheos-charcoal">
                    Key Takeaways:
                  </h4>
                  <ul className="space-y-1">
                    {content.tips.map((tip, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
                        <CheckCircle className="w-3 h-3 text-green-500 mt-0.5 flex-shrink-0" />
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>

                <Button 
                  variant="outline" 
                  size="sm"
                  className="w-full border-promptheos-gold/30 text-promptheos-gold hover:bg-promptheos-gold/10"
                >
                  <BookOpen className="w-4 h-4 mr-2" />
                  Read Full Guide
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Featured Achievement */}
      <Card className="bg-gradient-to-r from-promptheos-gold/10 to-blue-50 border-promptheos-gold/30">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-promptheos-gold/20 rounded-full">
              <Award className="w-8 h-8 text-promptheos-gold" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-promptheos-charcoal text-lg">
                Design Master Challenge
              </h3>
              <p className="text-promptheos-muted-blue text-sm">
                Complete all educational modules to unlock exclusive design resources and earn your Design Master badge
              </p>
            </div>
            <div className="text-center">
              <div className="flex items-center gap-1 text-promptheos-gold mb-1">
                <Users className="w-4 h-4" />
                <span className="text-sm font-medium">1,247 completed</span>
              </div>
              <Button size="sm" className="gold-gradient text-promptheos-charcoal">
                <Lightbulb className="w-4 h-4 mr-2" />
                Start Challenge
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

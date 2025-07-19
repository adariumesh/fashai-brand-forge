
/**
 * Educational Content Component
 * Progressive learning content for famous designs
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  BookOpen, 
  History, 
  Palette, 
  Users, 
  Award, 
  Lightbulb, 
  ChevronDown, 
  ChevronRight,
  Clock,
  Target,
  Brush,
  Eye,
  Star,
  Globe,
  Zap,
  Play,
  CheckCircle,
  ArrowRight
} from 'lucide-react';
import { type FamousDesign } from '@/data/famousDesigns';

interface EducationalContentProps {
  design?: FamousDesign;
  movement?: string;
  showMovementOverview?: boolean;
}

interface LearningModule {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  duration: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  completed?: boolean;
}

const artMovements = {
  'impressionism': {
    name: 'Impressionism',
    period: '1860s-1890s',
    description: 'A revolutionary art movement that emphasized light, color, and the fleeting moments of everyday life.',
    keyCharacteristics: [
      'Visible, expressive brushstrokes',
      'Emphasis on light and its changing qualities',
      'Ordinary subject matter painted outdoors',
      'Movement and candid poses',
      'Pure, unmixed colors'
    ],
    keyArtists: [
      { name: 'Claude Monet', contribution: 'Master of light and atmospheric effects' },
      { name: 'Pierre-Auguste Renoir', contribution: 'Joyful scenes of people and social gatherings' },
      { name: 'Edgar Degas', contribution: 'Ballet dancers and innovative compositions' },
      { name: 'Camille Pissarro', contribution: 'Rural and urban landscapes' }
    ],
    culturalImpact: 'Broke away from traditional academic painting, paving the way for modern art movements.',
    techniques: [
      'Plein air painting (painting outdoors)',
      'Broken color technique',
      'Capturing momentary light effects',
      'Loose, visible brushwork'
    ]
  },
  'cubism': {
    name: 'Cubism',
    period: '1907-1920s',
    description: 'Revolutionary art movement that fragmented objects into geometric forms and showed multiple perspectives simultaneously.',
    keyCharacteristics: [
      'Geometric fragmentation of forms',
      'Multiple perspectives in single image',
      'Flattened picture plane',
      'Abstract representation of reality',
      'Earth-toned color palette'
    ],
    keyArtists: [
      { name: 'Pablo Picasso', contribution: 'Co-founder, explored all phases of Cubism' },
      { name: 'Georges Braque', contribution: 'Co-developer, analytical cubism master' },
      { name: 'Juan Gris', contribution: 'Synthetic cubism and collage techniques' }
    ],
    culturalImpact: 'Fundamentally changed how we see and represent reality in art, influencing sculpture, architecture, and design.',
    techniques: [
      'Analytical fragmentation',
      'Collage and papier collé',
      'Multiple viewpoint perspective',
      'Geometric simplification'
    ]
  },
  'pop-art': {
    name: 'Pop Art',
    period: '1950s-1960s',
    description: 'Art movement that drew inspiration from popular and commercial culture, including advertising, comic books, and mass media.',
    keyCharacteristics: [
      'Commercial imagery and techniques',
      'Bold, bright colors',
      'Celebrity and consumer culture themes',
      'Screen printing and mass production methods',
      'Irony and commentary on consumerism'
    ],
    keyArtists: [
      { name: 'Andy Warhol', contribution: 'Screen printing, celebrity portraits, consumer products' },
      { name: 'Roy Lichtenstein', contribution: 'Comic book style, Ben-Day dots technique' },
      { name: 'David Hockney', contribution: 'Swimming pools, California lifestyle imagery' }
    ],
    culturalImpact: 'Challenged the boundaries between high and low culture, democratized art by using familiar imagery.',
    techniques: [
      'Screen printing (silkscreen)',
      'Ben-Day dot patterns',
      'Appropriation of commercial imagery',
      'Flat color application'
    ]
  }
};

export const EducationalContent: React.FC<EducationalContentProps> = ({
  design,
  movement,
  showMovementOverview = false
}) => {
  const [openSections, setOpenSections] = useState<string[]>(['overview']);
  const [completedModules, setCompletedModules] = useState<string[]>([]);

  const toggleSection = (section: string) => {
    setOpenSections(prev => 
      prev.includes(section) 
        ? prev.filter(s => s !== section)
        : [...prev, section]
    );
  };

  const markModuleComplete = (moduleId: string) => {
    setCompletedModules(prev => 
      prev.includes(moduleId) 
        ? prev.filter(id => id !== moduleId)
        : [...prev, moduleId]
    );
  };

  const movementData = movement ? artMovements[movement as keyof typeof artMovements] : null;

  const learningModules: LearningModule[] = design ? [
    {
      id: 'context',
      title: 'Historical Context',
      description: `Learn about the time period and circumstances when ${design.title} was created`,
      icon: <History className="w-4 h-4" />,
      duration: '5 min',
      difficulty: 'beginner'
    },
    {
      id: 'technique',
      title: 'Artistic Techniques',
      description: `Explore the specific techniques ${design.artist} used to create this masterpiece`,
      icon: <Brush className="w-4 h-4" />,
      duration: '8 min',
      difficulty: 'intermediate'
    },
    {
      id: 'analysis',
      title: 'Visual Analysis',
      description: 'Break down the composition, color, and symbolic elements',
      icon: <Eye className="w-4 h-4" />,
      duration: '10 min',
      difficulty: 'intermediate'
    },
    {
      id: 'recreation',
      title: 'Recreation Guide',
      description: 'Step-by-step guide to recreate this design with modern tools',
      icon: <Lightbulb className="w-4 h-4" />,
      duration: '15 min',
      difficulty: 'advanced'
    }
  ] : [];

  if (showMovementOverview && movementData) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Art Movement: {movementData.name}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="characteristics">Characteristics</TabsTrigger>
              <TabsTrigger value="artists">Key Artists</TabsTrigger>
              <TabsTrigger value="techniques">Techniques</TabsTrigger>
            </TabsList>
            
            <TabsContent value="overview" className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Time Period
                </h3>
                <p className="text-sm text-gray-600">{movementData.period}</p>
              </div>
              
              <div>
                <h3 className="font-semibold mb-2">Description</h3>
                <p className="text-sm text-gray-600">{movementData.description}</p>
              </div>
              
              <div>
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  Cultural Impact
                </h3>
                <p className="text-sm text-gray-600">{movementData.culturalImpact}</p>
              </div>
            </TabsContent>
            
            <TabsContent value="characteristics" className="space-y-4">
              <h3 className="font-semibold mb-3">Key Characteristics</h3>
              <div className="grid gap-2">
                {movementData.keyCharacteristics.map((characteristic, index) => (
                  <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm">{characteristic}</span>
                  </div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="artists" className="space-y-4">
              <h3 className="font-semibold mb-3">Key Artists</h3>
              <div className="space-y-3">
                {movementData.keyArtists.map((artist, index) => (
                  <Card key={index} className="p-3">
                    <div className="flex items-start gap-3">
                      <Award className="w-5 h-5 text-amber-500 mt-0.5" />
                      <div>
                        <h4 className="font-medium">{artist.name}</h4>
                        <p className="text-sm text-gray-600">{artist.contribution}</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="techniques" className="space-y-4">
              <h3 className="font-semibold mb-3">Artistic Techniques</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {movementData.techniques.map((technique, index) => (
                  <div key={index} className="flex items-center gap-2 p-3 border rounded-lg">
                    <Palette className="w-4 h-4 text-blue-500" />
                    <span className="text-sm font-medium">{technique}</span>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    );
  }

  if (!design) {
    return (
      <Card className="w-full">
        <CardContent className="p-8 text-center">
          <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-600 mb-2">Select a Design</h3>
          <p className="text-sm text-gray-500">Choose a famous design to explore its educational content</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Learning Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5" />
            Learning Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {learningModules.map((module) => {
              const isCompleted = completedModules.includes(module.id);
              return (
                <div key={module.id} className="space-y-2">
                  <div className={`p-3 rounded-lg border-2 transition-colors ${
                    isCompleted ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-gray-300'
                  }`}>
                    <div className="flex items-center gap-2 mb-2">
                      {module.icon}
                      <span className="text-sm font-medium">{module.title}</span>
                    </div>
                    <p className="text-xs text-gray-600 mb-2">{module.description}</p>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-xs">
                        {module.duration}
                      </Badge>
                      <Button
                        size="sm"
                        variant={isCompleted ? "default" : "outline"}
                        onClick={() => markModuleComplete(module.id)}
                        className="h-6 px-2"
                      >
                        {isCompleted ? (
                          <CheckCircle className="w-3 h-3" />
                        ) : (
                          <Play className="w-3 h-3" />
                        )}
                      </Button>
                    </div>
                  </div>
                  <Badge 
                    variant={module.difficulty === 'beginner' ? 'default' : 
                            module.difficulty === 'intermediate' ? 'secondary' : 'destructive'}
                    className="text-xs w-full justify-center"
                  >
                    {module.difficulty}
                  </Badge>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Design-Specific Educational Content */}
      <div className="space-y-4">
        {/* Historical Context */}
        <Collapsible 
          open={openSections.includes('context')} 
          onOpenChange={() => toggleSection('context')}
        >
          <CollapsibleTrigger asChild>
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History className="w-5 h-5" />
                    Historical Context
                  </div>
                  {openSections.includes('context') ? 
                    <ChevronDown className="w-4 h-4" /> : 
                    <ChevronRight className="w-4 h-4" />
                  }
                </CardTitle>
              </CardHeader>
            </Card>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Card className="mt-2">
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-2">When & Where</h4>
                    <p className="text-sm text-gray-600">
                      Created in {design.year} during the {design.period} period, 
                      this work exemplifies the {design.movement} movement.
                    </p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold mb-2">Historical Background</h4>
                    <p className="text-sm text-gray-600">{design.context.historicalContext}</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold mb-2">Cultural Impact</h4>
                    <p className="text-sm text-gray-600">{design.context.impact}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </CollapsibleContent>
        </Collapsible>

        {/* Artist Biography */}
        <Collapsible 
          open={openSections.includes('artist')} 
          onOpenChange={() => toggleSection('artist')}
        >
          <CollapsibleTrigger asChild>
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    About {design.artist}
                  </div>
                  {openSections.includes('artist') ? 
                    <ChevronDown className="w-4 h-4" /> : 
                    <ChevronRight className="w-4 h-4" />
                  }
                </CardTitle>
              </CardHeader>
            </Card>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Card className="mt-2">
              <CardContent className="pt-6">
                <p className="text-sm text-gray-600 mb-4">{design.context.biography}</p>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold mb-2">Art Movement</h4>
                    <Badge>{design.movement}</Badge>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Time Period</h4>
                    <Badge variant="outline">{design.period}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </CollapsibleContent>
        </Collapsible>

        {/* Techniques & Analysis */}
        <Collapsible 
          open={openSections.includes('technique')} 
          onOpenChange={() => toggleSection('technique')}
        >
          <CollapsibleTrigger asChild>
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Brush className="w-5 h-5" />
                    Artistic Techniques
                  </div>
                  {openSections.includes('technique') ? 
                    <ChevronDown className="w-4 h-4" /> : 
                    <ChevronRight className="w-4 h-4" />
                  }
                </CardTitle>
              </CardHeader>
            </Card>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Card className="mt-2">
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-2">Technical Approach</h4>
                    <p className="text-sm text-gray-600 mb-3">{design.context.technique}</p>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold mb-2">Key Techniques</h4>
                    <div className="flex flex-wrap gap-2">
                      {design.techniques.map((technique, index) => (
                        <Badge key={index} variant="secondary">
                          {technique}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold mb-2">Color Palette Analysis</h4>
                    <div className="flex items-center gap-2 mb-2">
                      {design.colors.map((color, index) => (
                        <div key={index} className="flex flex-col items-center gap-1">
                          <div 
                            className="w-8 h-8 rounded-full border-2 border-gray-200"
                            style={{ backgroundColor: color }}
                          />
                          <span className="text-xs font-mono">{color}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </CollapsibleContent>
        </Collapsible>

        {/* Recreation Guide */}
        <Collapsible 
          open={openSections.includes('recreation')} 
          onOpenChange={() => toggleSection('recreation')}
        >
          <CollapsibleTrigger asChild>
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Lightbulb className="w-5 h-5" />
                    How to Recreate
                  </div>
                  {openSections.includes('recreation') ? 
                    <ChevronDown className="w-4 h-4" /> : 
                    <ChevronRight className="w-4 h-4" />
                  }
                </CardTitle>
              </CardHeader>
            </Card>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Card className="mt-2">
              <CardContent className="pt-6">
                <Tabs defaultValue="steps" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="steps">Steps</TabsTrigger>
                    <TabsTrigger value="tips">Pro Tips</TabsTrigger>
                    <TabsTrigger value="tools">Tools</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="steps" className="space-y-3">
                    <h4 className="font-semibold mb-3">Step-by-Step Guide</h4>
                    {design.recreationGuide.steps.map((step, index) => (
                      <div key={index} className="flex gap-3 p-3 bg-gray-50 rounded-lg">
                        <div className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
                          {index + 1}
                        </div>
                        <p className="text-sm">{step}</p>
                      </div>
                    ))}
                  </TabsContent>
                  
                  <TabsContent value="tips" className="space-y-3">
                    <h4 className="font-semibold mb-3">Professional Tips</h4>
                    {design.recreationGuide.tips.map((tip, index) => (
                      <div key={index} className="flex gap-3 p-3 bg-amber-50 border-l-4 border-amber-500">
                        <Zap className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                        <p className="text-sm">{tip}</p>
                      </div>
                    ))}
                  </TabsContent>
                  
                  <TabsContent value="tools" className="space-y-3">
                    <h4 className="font-semibold mb-3">Recommended Tools</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {design.recreationGuide.tools.map((tool, index) => (
                        <div key={index} className="flex items-center gap-2 p-2 border rounded">
                          <Brush className="w-4 h-4 text-gray-500" />
                          <span className="text-sm">{tool}</span>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </CollapsibleContent>
        </Collapsible>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold">Ready to Create?</h4>
              <p className="text-sm text-gray-600">Apply what you've learned</p>
            </div>
            <Button className="flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Recreate with AI
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default EducationalContent;

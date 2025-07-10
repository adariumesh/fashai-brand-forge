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
      icon: <History className=\"w-4 h-4\" />,
      duration: '5 min',
      difficulty: 'beginner'
    },
    {
      id: 'technique',
      title: 'Artistic Techniques',
      description: `Explore the specific techniques ${design.artist} used to create this masterpiece`,
      icon: <Brush className=\"w-4 h-4\" />,
      duration: '8 min',
      difficulty: 'intermediate'
    },
    {
      id: 'analysis',
      title: 'Visual Analysis',
      description: 'Break down the composition, color, and symbolic elements',
      icon: <Eye className=\"w-4 h-4\" />,
      duration: '10 min',
      difficulty: 'intermediate'
    },
    {
      id: 'recreation',
      title: 'Recreation Guide',
      description: 'Step-by-step guide to recreate this design with modern tools',
      icon: <Lightbulb className=\"w-4 h-4\" />,
      duration: '15 min',
      difficulty: 'advanced'
    }
  ] : [];\n\n  if (showMovementOverview && movementData) {\n    return (\n      <Card className=\"w-full\">\n        <CardHeader>\n          <CardTitle className=\"flex items-center gap-2\">\n            <BookOpen className=\"w-5 h-5\" />\n            Art Movement: {movementData.name}\n          </CardTitle>\n        </CardHeader>\n        <CardContent>\n          <Tabs defaultValue=\"overview\" className=\"w-full\">\n            <TabsList className=\"grid w-full grid-cols-4\">\n              <TabsTrigger value=\"overview\">Overview</TabsTrigger>\n              <TabsTrigger value=\"characteristics\">Characteristics</TabsTrigger>\n              <TabsTrigger value=\"artists\">Key Artists</TabsTrigger>\n              <TabsTrigger value=\"techniques\">Techniques</TabsTrigger>\n            </TabsList>\n            \n            <TabsContent value=\"overview\" className=\"space-y-4\">\n              <div>\n                <h3 className=\"font-semibold mb-2 flex items-center gap-2\">\n                  <Clock className=\"w-4 h-4\" />\n                  Time Period\n                </h3>\n                <p className=\"text-sm text-gray-600\">{movementData.period}</p>\n              </div>\n              \n              <div>\n                <h3 className=\"font-semibold mb-2\">Description</h3>\n                <p className=\"text-sm text-gray-600\">{movementData.description}</p>\n              </div>\n              \n              <div>\n                <h3 className=\"font-semibold mb-2 flex items-center gap-2\">\n                  <Globe className=\"w-4 h-4\" />\n                  Cultural Impact\n                </h3>\n                <p className=\"text-sm text-gray-600\">{movementData.culturalImpact}</p>\n              </div>\n            </TabsContent>\n            \n            <TabsContent value=\"characteristics\" className=\"space-y-4\">\n              <h3 className=\"font-semibold mb-3\">Key Characteristics</h3>\n              <div className=\"grid gap-2\">\n                {movementData.keyCharacteristics.map((characteristic, index) => (\n                  <div key={index} className=\"flex items-center gap-2 p-2 bg-gray-50 rounded\">\n                    <CheckCircle className=\"w-4 h-4 text-green-500\" />\n                    <span className=\"text-sm\">{characteristic}</span>\n                  </div>\n                ))}\n              </div>\n            </TabsContent>\n            \n            <TabsContent value=\"artists\" className=\"space-y-4\">\n              <h3 className=\"font-semibold mb-3\">Key Artists</h3>\n              <div className=\"space-y-3\">\n                {movementData.keyArtists.map((artist, index) => (\n                  <Card key={index} className=\"p-3\">\n                    <div className=\"flex items-start gap-3\">\n                      <Award className=\"w-5 h-5 text-amber-500 mt-0.5\" />\n                      <div>\n                        <h4 className=\"font-medium\">{artist.name}</h4>\n                        <p className=\"text-sm text-gray-600\">{artist.contribution}</p>\n                      </div>\n                    </div>\n                  </Card>\n                ))}\n              </div>\n            </TabsContent>\n            \n            <TabsContent value=\"techniques\" className=\"space-y-4\">\n              <h3 className=\"font-semibold mb-3\">Artistic Techniques</h3>\n              <div className=\"grid grid-cols-1 md:grid-cols-2 gap-3\">\n                {movementData.techniques.map((technique, index) => (\n                  <div key={index} className=\"flex items-center gap-2 p-3 border rounded-lg\">\n                    <Palette className=\"w-4 h-4 text-blue-500\" />\n                    <span className=\"text-sm font-medium\">{technique}</span>\n                  </div>\n                ))}\n              </div>\n            </TabsContent>\n          </Tabs>\n        </CardContent>\n      </Card>\n    );\n  }\n\n  if (!design) {\n    return (\n      <Card className=\"w-full\">\n        <CardContent className=\"p-8 text-center\">\n          <BookOpen className=\"w-12 h-12 text-gray-400 mx-auto mb-4\" />\n          <h3 className=\"text-lg font-medium text-gray-600 mb-2\">Select a Design</h3>\n          <p className=\"text-sm text-gray-500\">Choose a famous design to explore its educational content</p>\n        </CardContent>\n      </Card>\n    );\n  }\n\n  return (\n    <div className=\"space-y-6\">\n      {/* Learning Progress */}\n      <Card>\n        <CardHeader>\n          <CardTitle className=\"flex items-center gap-2\">\n            <Target className=\"w-5 h-5\" />\n            Learning Progress\n          </CardTitle>\n        </CardHeader>\n        <CardContent>\n          <div className=\"grid grid-cols-2 md:grid-cols-4 gap-4\">\n            {learningModules.map((module) => {\n              const isCompleted = completedModules.includes(module.id);\n              return (\n                <div key={module.id} className=\"space-y-2\">\n                  <div className={`p-3 rounded-lg border-2 transition-colors ${\n                    isCompleted ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-gray-300'\n                  }`}>\n                    <div className=\"flex items-center gap-2 mb-2\">\n                      {module.icon}\n                      <span className=\"text-sm font-medium\">{module.title}</span>\n                    </div>\n                    <p className=\"text-xs text-gray-600 mb-2\">{module.description}</p>\n                    <div className=\"flex items-center justify-between\">\n                      <Badge variant=\"outline\" className=\"text-xs\">\n                        {module.duration}\n                      </Badge>\n                      <Button\n                        size=\"sm\"\n                        variant={isCompleted ? \"default\" : \"outline\"}\n                        onClick={() => markModuleComplete(module.id)}\n                        className=\"h-6 px-2\"\n                      >\n                        {isCompleted ? (\n                          <CheckCircle className=\"w-3 h-3\" />\n                        ) : (\n                          <Play className=\"w-3 h-3\" />\n                        )}\n                      </Button>\n                    </div>\n                  </div>\n                  <Badge \n                    variant={module.difficulty === 'beginner' ? 'default' : \n                            module.difficulty === 'intermediate' ? 'secondary' : 'destructive'}\n                    className=\"text-xs w-full justify-center\"\n                  >\n                    {module.difficulty}\n                  </Badge>\n                </div>\n              );\n            })}\n          </div>\n        </CardContent>\n      </Card>\n\n      {/* Design-Specific Educational Content */}\n      <div className=\"space-y-4\">\n        {/* Historical Context */}\n        <Collapsible \n          open={openSections.includes('context')} \n          onOpenChange={() => toggleSection('context')}\n        >\n          <CollapsibleTrigger asChild>\n            <Card className=\"cursor-pointer hover:shadow-md transition-shadow\">\n              <CardHeader>\n                <CardTitle className=\"flex items-center justify-between\">\n                  <div className=\"flex items-center gap-2\">\n                    <History className=\"w-5 h-5\" />\n                    Historical Context\n                  </div>\n                  {openSections.includes('context') ? \n                    <ChevronDown className=\"w-4 h-4\" /> : \n                    <ChevronRight className=\"w-4 h-4\" />\n                  }\n                </CardTitle>\n              </CardHeader>\n            </Card>\n          </CollapsibleTrigger>\n          <CollapsibleContent>\n            <Card className=\"mt-2\">\n              <CardContent className=\"pt-6\">\n                <div className=\"space-y-4\">\n                  <div>\n                    <h4 className=\"font-semibold mb-2\">When & Where</h4>\n                    <p className=\"text-sm text-gray-600\">\n                      Created in {design.year} during the {design.period} period, \n                      this work exemplifies the {design.movement} movement.\n                    </p>\n                  </div>\n                  \n                  <div>\n                    <h4 className=\"font-semibold mb-2\">Historical Background</h4>\n                    <p className=\"text-sm text-gray-600\">{design.context.historicalContext}</p>\n                  </div>\n                  \n                  <div>\n                    <h4 className=\"font-semibold mb-2\">Cultural Impact</h4>\n                    <p className=\"text-sm text-gray-600\">{design.context.impact}</p>\n                  </div>\n                </div>\n              </CardContent>\n            </Card>\n          </CollapsibleContent>\n        </Collapsible>\n\n        {/* Artist Biography */}\n        <Collapsible \n          open={openSections.includes('artist')} \n          onOpenChange={() => toggleSection('artist')}\n        >\n          <CollapsibleTrigger asChild>\n            <Card className=\"cursor-pointer hover:shadow-md transition-shadow\">\n              <CardHeader>\n                <CardTitle className=\"flex items-center justify-between\">\n                  <div className=\"flex items-center gap-2\">\n                    <Users className=\"w-5 h-5\" />\n                    About {design.artist}\n                  </div>\n                  {openSections.includes('artist') ? \n                    <ChevronDown className=\"w-4 h-4\" /> : \n                    <ChevronRight className=\"w-4 h-4\" />\n                  }\n                </CardTitle>\n              </CardHeader>\n            </Card>\n          </CollapsibleTrigger>\n          <CollapsibleContent>\n            <Card className=\"mt-2\">\n              <CardContent className=\"pt-6\">\n                <p className=\"text-sm text-gray-600 mb-4\">{design.context.biography}</p>\n                \n                <div className=\"grid grid-cols-2 gap-4\">\n                  <div>\n                    <h4 className=\"font-semibold mb-2\">Art Movement</h4>\n                    <Badge>{design.movement}</Badge>\n                  </div>\n                  <div>\n                    <h4 className=\"font-semibold mb-2\">Time Period</h4>\n                    <Badge variant=\"outline\">{design.period}</Badge>\n                  </div>\n                </div>\n              </CardContent>\n            </Card>\n          </CollapsibleContent>\n        </Collapsible>\n\n        {/* Techniques & Analysis */}\n        <Collapsible \n          open={openSections.includes('technique')} \n          onOpenChange={() => toggleSection('technique')}\n        >\n          <CollapsibleTrigger asChild>\n            <Card className=\"cursor-pointer hover:shadow-md transition-shadow\">\n              <CardHeader>\n                <CardTitle className=\"flex items-center justify-between\">\n                  <div className=\"flex items-center gap-2\">\n                    <Brush className=\"w-5 h-5\" />\n                    Artistic Techniques\n                  </div>\n                  {openSections.includes('technique') ? \n                    <ChevronDown className=\"w-4 h-4\" /> : \n                    <ChevronRight className=\"w-4 h-4\" />\n                  }\n                </CardTitle>\n              </CardHeader>\n            </Card>\n          </CollapsibleTrigger>\n          <CollapsibleContent>\n            <Card className=\"mt-2\">\n              <CardContent className=\"pt-6\">\n                <div className=\"space-y-4\">\n                  <div>\n                    <h4 className=\"font-semibold mb-2\">Technical Approach</h4>\n                    <p className=\"text-sm text-gray-600 mb-3\">{design.context.technique}</p>\n                  </div>\n                  \n                  <div>\n                    <h4 className=\"font-semibold mb-2\">Key Techniques</h4>\n                    <div className=\"flex flex-wrap gap-2\">\n                      {design.techniques.map((technique, index) => (\n                        <Badge key={index} variant=\"secondary\">\n                          {technique}\n                        </Badge>\n                      ))}\n                    </div>\n                  </div>\n                  \n                  <div>\n                    <h4 className=\"font-semibold mb-2\">Color Palette Analysis</h4>\n                    <div className=\"flex items-center gap-2 mb-2\">\n                      {design.colors.map((color, index) => (\n                        <div key={index} className=\"flex flex-col items-center gap-1\">\n                          <div \n                            className=\"w-8 h-8 rounded-full border-2 border-gray-200\"\n                            style={{ backgroundColor: color }}\n                          />\n                          <span className=\"text-xs font-mono\">{color}</span>\n                        </div>\n                      ))}\n                    </div>\n                  </div>\n                </div>\n              </CardContent>\n            </Card>\n          </CollapsibleContent>\n        </Collapsible>\n\n        {/* Recreation Guide */}\n        <Collapsible \n          open={openSections.includes('recreation')} \n          onOpenChange={() => toggleSection('recreation')}\n        >\n          <CollapsibleTrigger asChild>\n            <Card className=\"cursor-pointer hover:shadow-md transition-shadow\">\n              <CardHeader>\n                <CardTitle className=\"flex items-center justify-between\">\n                  <div className=\"flex items-center gap-2\">\n                    <Lightbulb className=\"w-5 h-5\" />\n                    How to Recreate\n                  </div>\n                  {openSections.includes('recreation') ? \n                    <ChevronDown className=\"w-4 h-4\" /> : \n                    <ChevronRight className=\"w-4 h-4\" />\n                  }\n                </CardTitle>\n              </CardHeader>\n            </Card>\n          </CollapsibleTrigger>\n          <CollapsibleContent>\n            <Card className=\"mt-2\">\n              <CardContent className=\"pt-6\">\n                <Tabs defaultValue=\"steps\" className=\"w-full\">\n                  <TabsList className=\"grid w-full grid-cols-3\">\n                    <TabsTrigger value=\"steps\">Steps</TabsTrigger>\n                    <TabsTrigger value=\"tips\">Pro Tips</TabsTrigger>\n                    <TabsTrigger value=\"tools\">Tools</TabsTrigger>\n                  </TabsList>\n                  \n                  <TabsContent value=\"steps\" className=\"space-y-3\">\n                    <h4 className=\"font-semibold mb-3\">Step-by-Step Guide</h4>\n                    {design.recreationGuide.steps.map((step, index) => (\n                      <div key={index} className=\"flex gap-3 p-3 bg-gray-50 rounded-lg\">\n                        <div className=\"flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-semibold\">\n                          {index + 1}\n                        </div>\n                        <p className=\"text-sm\">{step}</p>\n                      </div>\n                    ))}\n                  </TabsContent>\n                  \n                  <TabsContent value=\"tips\" className=\"space-y-3\">\n                    <h4 className=\"font-semibold mb-3\">Professional Tips</h4>\n                    {design.recreationGuide.tips.map((tip, index) => (\n                      <div key={index} className=\"flex gap-3 p-3 bg-amber-50 border-l-4 border-amber-500\">\n                        <Zap className=\"w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0\" />\n                        <p className=\"text-sm\">{tip}</p>\n                      </div>\n                    ))}\n                  </TabsContent>\n                  \n                  <TabsContent value=\"tools\" className=\"space-y-3\">\n                    <h4 className=\"font-semibold mb-3\">Recommended Tools</h4>\n                    <div className=\"grid grid-cols-2 md:grid-cols-3 gap-2\">\n                      {design.recreationGuide.tools.map((tool, index) => (\n                        <div key={index} className=\"flex items-center gap-2 p-2 border rounded\">\n                          <Brush className=\"w-4 h-4 text-gray-500\" />\n                          <span className=\"text-sm\">{tool}</span>\n                        </div>\n                      ))}\n                    </div>\n                  </TabsContent>\n                </Tabs>\n              </CardContent>\n            </Card>\n          </CollapsibleContent>\n        </Collapsible>\n      </div>\n\n      {/* Quick Actions */}\n      <Card>\n        <CardContent className=\"p-4\">\n          <div className=\"flex items-center justify-between\">\n            <div>\n              <h4 className=\"font-semibold\">Ready to Create?</h4>\n              <p className=\"text-sm text-gray-600\">Apply what you've learned</p>\n            </div>\n            <Button className=\"flex items-center gap-2\">\n              <Zap className=\"w-4 h-4\" />\n              Recreate with AI\n              <ArrowRight className=\"w-4 h-4\" />\n            </Button>\n          </div>\n        </CardContent>\n      </Card>\n    </div>\n  );\n};\n\nexport default EducationalContent;
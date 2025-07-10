import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { 
  HelpCircle,
  Search,
  BookOpen,
  Video,
  MessageCircle,
  Lightbulb,
  Zap,
  X,
  ChevronRight,
  ChevronDown,
  Play,
  Clock,
  Star,
  Users,
  Keyboard,
  Mouse,
  Layers,
  Type,
  Image,
  Palette,
  Settings,
  Download,
  Share,
  Eye,
  EyeOff,
  Info,
  AlertCircle,
  CheckCircle,
  ArrowRight,
  ExternalLink,
  FileText,
  Youtube,
  Mail,
  Phone
} from 'lucide-react';

interface ContextualHelpProps {
  currentTool?: string;
  selectedObject?: Record<string, unknown>;
  context?: 'canvas' | 'toolbar' | 'properties' | 'templates' | 'assets';
  isVisible?: boolean;
  onClose?: () => void;
}

interface HelpArticle {
  id: string;
  title: string;
  content: string;
  category: 'basics' | 'tools' | 'advanced' | 'troubleshooting';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedReadTime: number;
  tags: string[];
  lastUpdated: string;
  helpfulness: number;
  relatedArticles: string[];
}

interface VideoTutorial {
  id: string;
  title: string;
  description: string;
  duration: number;
  thumbnail: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  category: string;
  views: number;
  rating: number;
}

interface KeyboardShortcut {
  id: string;
  action: string;
  shortcut: string;
  description: string;
  category: 'general' | 'canvas' | 'tools' | 'objects';
}

export const ContextualHelp: React.FC<ContextualHelpProps> = ({
  currentTool,
  selectedObject,
  context = 'canvas',
  isVisible = true,
  onClose
}) => {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'articles' | 'videos' | 'shortcuts'>('all');
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['quick-help']));
  const [showFullHelp, setShowFullHelp] = useState(false);
  const [activeTab, setActiveTab] = useState<'help' | 'tutorials' | 'shortcuts' | 'support'>('help');

  // Sample help content - in real app, this would come from a CMS or API
  const helpArticles: HelpArticle[] = [
    {
      id: 'getting-started',
      title: 'Getting Started with FashAI Brand Forge',
      content: 'Learn the basics of creating your first design with our intuitive canvas editor...',
      category: 'basics',
      difficulty: 'beginner',
      estimatedReadTime: 3,
      tags: ['basics', 'canvas', 'first-time'],
      lastUpdated: '2024-12-15',
      helpfulness: 4.8,
      relatedArticles: ['canvas-basics', 'templates-guide']
    },
    {
      id: 'canvas-basics',
      title: 'Canvas Basics and Navigation',
      content: 'Master the canvas interface, zooming, panning, and basic object manipulation...',
      category: 'basics',
      difficulty: 'beginner',
      estimatedReadTime: 5,
      tags: ['canvas', 'navigation', 'zoom', 'pan'],
      lastUpdated: '2024-12-14',
      helpfulness: 4.6,
      relatedArticles: ['getting-started', 'object-manipulation']
    },
    {
      id: 'text-tools',
      title: 'Working with Text',
      content: 'Add, edit, and style text elements with advanced typography features...',
      category: 'tools',
      difficulty: 'intermediate',
      estimatedReadTime: 7,
      tags: ['text', 'typography', 'fonts', 'styling'],
      lastUpdated: '2024-12-13',
      helpfulness: 4.7,
      relatedArticles: ['typography-advanced', 'font-pairing']
    },
    {
      id: 'vector-drawing',
      title: 'Vector Drawing Tools',
      content: 'Create and edit vector paths, shapes, and illustrations...',
      category: 'tools',
      difficulty: 'advanced',
      estimatedReadTime: 10,
      tags: ['vector', 'paths', 'drawing', 'shapes'],
      lastUpdated: '2024-12-12',
      helpfulness: 4.5,
      relatedArticles: ['shapes-library', 'path-editing']
    },
    {
      id: 'ai-generation',
      title: 'AI Image Generation',
      content: 'Use AI to generate custom images and assets for your designs...',
      category: 'advanced',
      difficulty: 'intermediate',
      estimatedReadTime: 8,
      tags: ['ai', 'generation', 'images', 'prompts'],
      lastUpdated: '2024-12-11',
      helpfulness: 4.9,
      relatedArticles: ['prompt-writing', 'asset-management']
    }
  ];

  const videoTutorials: VideoTutorial[] = [
    {
      id: 'intro-video',
      title: 'FashAI Brand Forge Overview',
      description: 'Complete introduction to all features and capabilities',
      duration: 180,
      thumbnail: '/tutorials/thumbnails/intro.jpg',
      difficulty: 'beginner',
      category: 'overview',
      views: 15420,
      rating: 4.8
    },
    {
      id: 'business-card-tutorial',
      title: 'Creating a Business Card',
      description: 'Step-by-step guide to designing professional business cards',
      duration: 240,
      thumbnail: '/tutorials/thumbnails/business-card.jpg',
      difficulty: 'beginner',
      category: 'templates',
      views: 8900,
      rating: 4.6
    },
    {
      id: 'advanced-typography',
      title: 'Advanced Typography Techniques',
      description: 'Master font pairing, effects, and professional text design',
      duration: 420,
      thumbnail: '/tutorials/thumbnails/typography.jpg',
      difficulty: 'advanced',
      category: 'typography',
      views: 5200,
      rating: 4.9
    }
  ];

  const keyboardShortcuts: KeyboardShortcut[] = [
    { id: 'select-all', action: 'Select All', shortcut: 'Ctrl+A', description: 'Select all objects on canvas', category: 'general' },
    { id: 'copy', action: 'Copy', shortcut: 'Ctrl+C', description: 'Copy selected objects', category: 'general' },
    { id: 'paste', action: 'Paste', shortcut: 'Ctrl+V', description: 'Paste copied objects', category: 'general' },
    { id: 'undo', action: 'Undo', shortcut: 'Ctrl+Z', description: 'Undo last action', category: 'general' },
    { id: 'redo', action: 'Redo', shortcut: 'Ctrl+Y', description: 'Redo last undone action', category: 'general' },
    { id: 'zoom-in', action: 'Zoom In', shortcut: 'Ctrl++', description: 'Zoom into canvas', category: 'canvas' },
    { id: 'zoom-out', action: 'Zoom Out', shortcut: 'Ctrl+-', description: 'Zoom out of canvas', category: 'canvas' },
    { id: 'fit-canvas', action: 'Fit to Screen', shortcut: 'Ctrl+0', description: 'Fit canvas to screen', category: 'canvas' },
    { id: 'delete', action: 'Delete', shortcut: 'Delete', description: 'Delete selected objects', category: 'objects' },
    { id: 'group', action: 'Group', shortcut: 'Ctrl+G', description: 'Group selected objects', category: 'objects' },
    { id: 'ungroup', action: 'Ungroup', shortcut: 'Ctrl+Shift+G', description: 'Ungroup selected objects', category: 'objects' },
    { id: 'bring-forward', action: 'Bring Forward', shortcut: 'Ctrl+]', description: 'Move object forward', category: 'objects' }
  ];

  // Get contextual help based on current tool/context
  const getContextualContent = () => {
    const content = {
      'canvas': {
        title: 'Canvas Help',
        tips: [
          'Click and drag to select multiple objects',
          'Double-click text to edit directly',
          'Use mouse wheel to zoom in/out',
          'Hold Shift while dragging to constrain proportions'
        ]
      },
      'toolbar': {
        title: 'Tool Help',
        tips: [
          'Select tool (V) - Select and move objects',
          'Text tool (T) - Add and edit text',
          'Shape tool (S) - Add basic shapes',
          'Pen tool (P) - Draw custom paths'
        ]
      },
      'properties': {
        title: 'Properties Panel',
        tips: [
          'Adjust object position, size, and rotation',
          'Change colors, gradients, and effects',
          'Layer management and z-index control',
          'Apply filters and blending modes'
        ]
      }
    };

    return content[context] || content['canvas'];
  };

  const filteredArticles = helpArticles.filter(article =>
    searchQuery === '' || 
    article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    article.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredVideos = videoTutorials.filter(video =>
    searchQuery === '' || 
    video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    video.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredShortcuts = keyboardShortcuts.filter(shortcut =>
    searchQuery === '' || 
    shortcut.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
    shortcut.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleSection = (sectionId: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId);
    } else {
      newExpanded.add(sectionId);
    }
    setExpandedSections(newExpanded);
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const contextualContent = getContextualContent();

  if (!isVisible) return null;

  return (
    <>
      {/* Compact Contextual Help Panel */}
      <Card className="w-80 h-fit max-h-96 overflow-hidden">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <HelpCircle className="w-4 h-4" />
              {contextualContent.title}
            </CardTitle>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowFullHelp(true)}
                className="h-6 w-6 p-0"
              >
                <ExternalLink className="w-3 h-3" />
              </Button>
              {onClose && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="h-6 w-6 p-0"
                >
                  <X className="w-3 h-3" />
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0 space-y-3">
          {/* Quick Tips */}
          <div>
            <button
              onClick={() => toggleSection('quick-help')}
              className="flex items-center justify-between w-full text-xs font-medium text-gray-700 hover:text-gray-900"
            >
              <span>Quick Tips</span>
              {expandedSections.has('quick-help') ? 
                <ChevronDown className="w-3 h-3" /> : 
                <ChevronRight className="w-3 h-3" />
              }
            </button>
            
            {expandedSections.has('quick-help') && (
              <div className="mt-2 space-y-1">
                {contextualContent.tips.map((tip, index) => (
                  <div key={index} className="flex items-start gap-2 text-xs text-gray-600">
                    <Lightbulb className="w-3 h-3 mt-0.5 text-yellow-500 flex-shrink-0" />
                    <span>{tip}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Current Tool Help */}
          {currentTool && (
            <div>
              <button
                onClick={() => toggleSection('tool-help')}
                className="flex items-center justify-between w-full text-xs font-medium text-gray-700 hover:text-gray-900"
              >
                <span>{currentTool} Tool</span>
                {expandedSections.has('tool-help') ? 
                  <ChevronDown className="w-3 h-3" /> : 
                  <ChevronRight className="w-3 h-3" />
                }
              </button>
              
              {expandedSections.has('tool-help') && (
                <div className="mt-2 text-xs text-gray-600">
                  Tool-specific help content for {currentTool}...
                </div>
              )}
            </div>
          )}

          {/* Related Articles */}
          <div>
            <button
              onClick={() => toggleSection('related')}
              className="flex items-center justify-between w-full text-xs font-medium text-gray-700 hover:text-gray-900"
            >
              <span>Related Help</span>
              {expandedSections.has('related') ? 
                <ChevronDown className="w-3 h-3" /> : 
                <ChevronRight className="w-3 h-3" />
              }
            </button>
            
            {expandedSections.has('related') && (
              <div className="mt-2 space-y-1">
                {filteredArticles.slice(0, 3).map((article) => (
                  <button
                    key={article.id}
                    className="block w-full text-left text-xs text-blue-600 hover:text-blue-800 hover:underline"
                    onClick={() => setShowFullHelp(true)}
                  >
                    {article.title}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="flex gap-2 pt-2 border-t">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 h-8 text-xs"
              onClick={() => setShowFullHelp(true)}
            >
              <BookOpen className="w-3 h-3 mr-1" />
              Full Help
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 h-8 text-xs"
            >
              <Video className="w-3 h-3 mr-1" />
              Tutorials
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Full Help Dialog */}
      <Dialog open={showFullHelp} onOpenChange={setShowFullHelp}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5" />
              FashAI Help Center
            </DialogTitle>
            <DialogDescription>
              Find answers, tutorials, and tips to get the most out of FashAI Brand Forge
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search help articles, tutorials, and shortcuts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="help">Help Articles</TabsTrigger>
                <TabsTrigger value="tutorials">Video Tutorials</TabsTrigger>
                <TabsTrigger value="shortcuts">Keyboard Shortcuts</TabsTrigger>
                <TabsTrigger value="support">Contact Support</TabsTrigger>
              </TabsList>

              {/* Help Articles Tab */}
              <TabsContent value="help" className="space-y-4">
                <div className="grid gap-4 max-h-96 overflow-y-auto">
                  {filteredArticles.map((article) => (
                    <Card key={article.id} className="cursor-pointer hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-medium text-sm mb-1">{article.title}</h3>
                            <p className="text-xs text-gray-600 mb-2 line-clamp-2">{article.content}</p>
                            
                            <div className="flex items-center gap-3 text-xs">
                              <Badge variant="outline" className="text-xs">
                                {article.difficulty}
                              </Badge>
                              <div className="flex items-center gap-1 text-gray-500">
                                <Clock className="w-3 h-3" />
                                <span>{article.estimatedReadTime} min read</span>
                              </div>
                              <div className="flex items-center gap-1 text-gray-500">
                                <Star className="w-3 h-3" />
                                <span>{article.helpfulness}/5</span>
                              </div>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-gray-400 ml-4" />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              {/* Video Tutorials Tab */}
              <TabsContent value="tutorials" className="space-y-4">
                <div className="grid gap-4 max-h-96 overflow-y-auto">
                  {filteredVideos.map((video) => (
                    <Card key={video.id} className="cursor-pointer hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="w-24 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                            <Play className="w-6 h-6 text-gray-400" />
                          </div>
                          
                          <div className="flex-1">
                            <h3 className="font-medium text-sm mb-1">{video.title}</h3>
                            <p className="text-xs text-gray-600 mb-2">{video.description}</p>
                            
                            <div className="flex items-center gap-3 text-xs">
                              <Badge variant="outline" className="text-xs">
                                {video.difficulty}
                              </Badge>
                              <div className="flex items-center gap-1 text-gray-500">
                                <Clock className="w-3 h-3" />
                                <span>{formatDuration(video.duration)}</span>
                              </div>
                              <div className="flex items-center gap-1 text-gray-500">
                                <Users className="w-3 h-3" />
                                <span>{video.views.toLocaleString()} views</span>
                              </div>
                              <div className="flex items-center gap-1 text-gray-500">
                                <Star className="w-3 h-3" />
                                <span>{video.rating}/5</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              {/* Keyboard Shortcuts Tab */}
              <TabsContent value="shortcuts" className="space-y-4">
                <div className="grid gap-2 max-h-96 overflow-y-auto">
                  {['general', 'canvas', 'objects', 'tools'].map((category) => {
                    const categoryShortcuts = filteredShortcuts.filter(s => s.category === category);
                    if (categoryShortcuts.length === 0) return null;
                    
                    return (
                      <div key={category}>
                        <h3 className="font-medium text-sm mb-2 capitalize">{category}</h3>
                        <div className="space-y-1">
                          {categoryShortcuts.map((shortcut) => (
                            <div key={shortcut.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                              <div>
                                <span className="text-sm font-medium">{shortcut.action}</span>
                                <p className="text-xs text-gray-600">{shortcut.description}</p>
                              </div>
                              <Badge variant="outline" className="font-mono text-xs">
                                {shortcut.shortcut}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </TabsContent>

              {/* Contact Support Tab */}
              <TabsContent value="support" className="space-y-4">
                <div className="text-center space-y-6">
                  <div>
                    <h3 className="text-lg font-medium mb-2">Need More Help?</h3>
                    <p className="text-sm text-gray-600">
                      Our support team is here to help you with any questions or issues.
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <Card className="cursor-pointer hover:shadow-md transition-shadow">
                      <CardContent className="p-4 text-center">
                        <Mail className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                        <h4 className="font-medium text-sm mb-1">Email Support</h4>
                        <p className="text-xs text-gray-600 mb-3">Get help via email</p>
                        <Button size="sm" className="w-full">Contact Us</Button>
                      </CardContent>
                    </Card>
                    
                    <Card className="cursor-pointer hover:shadow-md transition-shadow">
                      <CardContent className="p-4 text-center">
                        <MessageCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
                        <h4 className="font-medium text-sm mb-1">Live Chat</h4>
                        <p className="text-xs text-gray-600 mb-3">Chat with us now</p>
                        <Button size="sm" variant="outline" className="w-full">Start Chat</Button>
                      </CardContent>
                    </Card>
                  </div>
                  
                  <div className="text-xs text-gray-500">
                    Average response time: 2-4 hours
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
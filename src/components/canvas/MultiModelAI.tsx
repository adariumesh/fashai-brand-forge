import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Sparkles,
  Wand2,
  Loader2,
  Download,
  RefreshCw,
  Settings,
  Image as ImageIcon,
  Palette,
  Scissors,
  Star,
  Zap,
  Clock,
  DollarSign,
  Eye,
  ChevronDown,
  AlertCircle
} from 'lucide-react';
import { 
  ReplicateService,
  ReplicateModel,
  ReplicateGeneration
} from '@/utils/replicateService';
import { AnalyticsService } from '@/utils/analyticsService';
import * as fabric from 'fabric';

interface MultiModelAIProps {
  canvas: fabric.Canvas | null;
  className?: string;
  onGenerationComplete?: (result: ReplicateGeneration) => void;
}

interface GenerationJob {
  id: string;
  type: 'image-generation' | 'background-removal' | 'style-transfer' | 'enhancement';
  prompt?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  result?: ReplicateGeneration;
  startTime: Date;
  cost?: number;
}

export const MultiModelAI: React.FC<MultiModelAIProps> = ({
  canvas,
  className = '',
  onGenerationComplete
}) => {
  const [replicateService] = useState(() => new ReplicateService());
  const [analyticsService] = useState(() => new AnalyticsService());
  const [jobs, setJobs] = useState<GenerationJob[]>([]);
  const [selectedModel, setSelectedModel] = useState<ReplicateModel | null>(null);
  const [prompt, setPrompt] = useState('');
  const [activeTab, setActiveTab] = useState('generate');
  const [loading, setLoading] = useState(false);
  
  // Generation parameters
  const [style, setStyle] = useState<string>('photographic');
  const [aspectRatio, setAspectRatio] = useState<string>('1:1');
  const [variations, setVariations] = useState(1);
  const [seed, setSeed] = useState<number | undefined>();

  const styles = [
    { id: 'photographic', name: 'Photographic', emoji: '📷' },
    { id: 'digital-art', name: 'Digital Art', emoji: '🎨' },
    { id: 'comic-book', name: 'Comic Book', emoji: '📚' },
    { id: 'fantasy-art', name: 'Fantasy Art', emoji: '🧙' },
    { id: 'line-art', name: 'Line Art', emoji: '✏️' },
    { id: 'neon-punk', name: 'Neon Punk', emoji: '💎' },
    { id: 'cinematic', name: 'Cinematic', emoji: '🎬' }
  ];

  const aspectRatios = [
    { id: '1:1', name: 'Square', dimensions: '1024×1024' },
    { id: '16:9', name: 'Landscape', dimensions: '1152×648' },
    { id: '9:16', name: 'Portrait', dimensions: '648×1152' },
    { id: '4:3', name: 'Classic', dimensions: '1024×768' },
    { id: '3:4', name: 'Tall', dimensions: '768×1024' }
  ];

  const categories = [
    { id: 'generate', name: 'Generate', icon: Sparkles },
    { id: 'enhance', name: 'Enhance', icon: Wand2 },
    { id: 'remove-bg', name: 'Remove BG', icon: Scissors },
    { id: 'style-transfer', name: 'Style Transfer', icon: Palette },
    { id: 'jobs', name: 'Jobs', icon: Clock }
  ];

  // Load available models
  useEffect(() => {
    if (replicateService.isConfigured()) {
      const models = replicateService.getDesignModels();
      if (models.length > 0) {
        setSelectedModel(models[0]);
      }
    }
  }, [replicateService]);

  // Poll for job updates
  useEffect(() => {
    const pollJobs = setInterval(async () => {
      const pendingJobs = jobs.filter(job => 
        job.status === 'pending' || job.status === 'processing'
      );

      for (const job of pendingJobs) {
        if (job.result) {
          try {
            const updated = await replicateService.getPrediction(job.result.id);
            if (updated.status === 'succeeded' || updated.status === 'failed') {
              setJobs(prev => prev.map(j => 
                j.id === job.id 
                  ? { 
                      ...j, 
                      status: updated.status === 'succeeded' ? 'completed' : 'failed',
                      result: updated 
                    }
                  : j
              ));

              if (updated.status === 'succeeded') {
                onGenerationComplete?.(updated);
                analyticsService.trackAIGeneration(
                  'image',
                  job.prompt || '',
                  true,
                  Date.now() - job.startTime.getTime()
                );
              }
            }
          } catch (error) {
            console.error('Failed to update job:', error);
          }
        }
      }
    }, 3000);

    return () => clearInterval(pollJobs);
  }, [jobs, replicateService, onGenerationComplete, analyticsService]);

  const generateImage = useCallback(async () => {
    if (!prompt.trim() || !canvas) return;

    setLoading(true);
    const startTime = new Date();
    
    try {
      analyticsService.trackFeatureUsage('ai-generation', 'start', {
        prompt: prompt,
        style: style,
        aspect_ratio: aspectRatio
      });

      const jobId = Date.now().toString();
      const newJob: GenerationJob = {
        id: jobId,
        type: 'image-generation',
        prompt: prompt,
        status: 'pending',
        startTime,
        cost: selectedModel ? replicateService.estimateCost(selectedModel) : 0
      };

      setJobs(prev => [newJob, ...prev]);

      const result = await replicateService.generateImage({
        prompt: prompt,
        style: style as any,
        aspectRatio: aspectRatio as any,
        seed: seed
      });

      setJobs(prev => prev.map(job => 
        job.id === jobId 
          ? { ...job, result, status: 'processing' }
          : job
      ));

    } catch (error) {
      console.error('Generation failed:', error);
      analyticsService.trackError(error as Error, {
        feature: 'ai-generation',
        prompt: prompt
      });
    } finally {
      setLoading(false);
    }
  }, [prompt, canvas, style, aspectRatio, seed, selectedModel, replicateService, analyticsService]);

  const generateVariations = useCallback(async () => {
    if (!prompt.trim()) return;

    setLoading(true);
    try {
      const results = await replicateService.generateVariations({
        basePrompt: prompt,
        category: 'illustrations',
        count: variations,
        style: style
      });

      results.forEach((result, index) => {
        const jobId = `${Date.now()}-${index}`;
        const newJob: GenerationJob = {
          id: jobId,
          type: 'image-generation',
          prompt: `${prompt} (variation ${index + 1})`,
          status: 'processing',
          startTime: new Date(),
          result
        };
        setJobs(prev => [newJob, ...prev]);
      });

      analyticsService.trackFeatureUsage('ai-generation', 'variations', {
        prompt: prompt,
        count: variations
      });

    } catch (error) {
      console.error('Variation generation failed:', error);
    } finally {
      setLoading(false);
    }
  }, [prompt, variations, style, replicateService, analyticsService]);

  const removeBackground = useCallback(async (imageUrl: string) => {
    setLoading(true);
    try {
      const result = await replicateService.removeBackground(imageUrl);
      
      const jobId = Date.now().toString();
      const newJob: GenerationJob = {
        id: jobId,
        type: 'background-removal',
        status: 'processing',
        startTime: new Date(),
        result
      };

      setJobs(prev => [newJob, ...prev]);
      analyticsService.trackFeatureUsage('background-removal', 'start');

    } catch (error) {
      console.error('Background removal failed:', error);
    } finally {
      setLoading(false);
    }
  }, [replicateService, analyticsService]);

  const addToCanvas = useCallback((imageUrl: string) => {
    if (!canvas) return;

    fabric.Image.fromURL(imageUrl, (img) => {
      const maxWidth = 400;
      const maxHeight = 300;
      const scale = Math.min(maxWidth / img.width!, maxHeight / img.height!);
      
      img.set({
        left: (canvas.width || 400) / 2,
        top: (canvas.height || 500) / 2,
        originX: 'center',
        originY: 'center',
        scaleX: scale,
        scaleY: scale
      });

      canvas.add(img);
      canvas.setActiveObject(img);
      canvas.renderAll();
    });

    analyticsService.trackCanvasOperation('add-ai-image');
  }, [canvas, analyticsService]);

  const getPopularPrompts = () => {
    return replicateService.getPopularPrompts();
  };

  const handlePromptSelect = (selectedPrompt: string) => {
    setPrompt(selectedPrompt);
  };

  if (!replicateService.isConfigured()) {
    return (
      <Card className={`border-[var(--color-warning-200)] ${className}`}>
        <CardHeader>
          <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
            <AlertCircle className="w-5 h-5 text-[var(--color-warning-600)]" />
            Multi-Model AI Not Available
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-body text-[var(--color-text-secondary)]">
            Replicate API key not configured. Please add your Replicate API token to use advanced AI generation.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`space-y-[var(--space-4)] ${className}`}>
      {/* Multi-Model AI Header */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
            <Sparkles className="w-5 h-5 text-[var(--color-accent-600)]" />
            Multi-Model AI Studio
            <Badge className="bg-[var(--color-success-100)] text-[var(--color-success-700)]">
              {replicateService.getDesignModels().length} Models
            </Badge>
            {loading && (
              <Badge className="bg-[var(--color-warning-100)] text-[var(--color-warning-700)] animate-pulse">
                Generating
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
      </Card>

      {/* Main Interface */}
      <Card className="border-[var(--color-accent-200)]">
        <CardContent className="p-0">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="p-[var(--space-6)]">
              <TabsList className="grid grid-cols-5 w-full">
                {categories.map(({ id, name, icon: Icon }) => (
                  <TabsTrigger key={id} value={id} className="flex items-center gap-1">
                    <Icon className="w-3 h-3" />
                    {name}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            <TabsContent value="generate" className="p-[var(--space-6)] pt-0 space-y-[var(--space-4)]">
              {/* Prompt Input */}
              <div className="space-y-[var(--space-3)]">
                <label className="text-body font-medium">Describe your design</label>
                <Input
                  placeholder="e.g., minimalist logo for tech startup, modern and clean"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="text-body"
                />
                
                {/* Popular Prompts */}
                <div className="space-y-2">
                  <p className="text-small text-[var(--color-text-muted)]">Popular prompts:</p>
                  <div className="grid grid-cols-1 gap-2">
                    {Object.entries(getPopularPrompts()).map(([category, prompts]) => (
                      <div key={category} className="space-y-1">
                        <p className="text-xs font-medium text-[var(--color-text-secondary)] capitalize">{category}:</p>
                        <div className="flex flex-wrap gap-1">
                          {prompts.slice(0, 2).map((promptText, index) => (
                            <Button
                              key={index}
                              variant="ghost"
                              size="sm"
                              onClick={() => handlePromptSelect(promptText)}
                              className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-accent-600)] h-auto py-1 px-2"
                            >
                              "{promptText.slice(0, 40)}..."
                            </Button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Style Selection */}
              <div className="space-y-[var(--space-3)]">
                <label className="text-body font-medium">Style</label>
                <div className="grid grid-cols-3 md:grid-cols-4 gap-[var(--space-2)]">
                  {styles.map(({ id, name, emoji }) => (
                    <Button
                      key={id}
                      variant={style === id ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setStyle(id)}
                      className="h-auto py-[var(--space-2)] flex flex-col items-center gap-1"
                    >
                      <span className="text-lg">{emoji}</span>
                      <span className="text-xs">{name}</span>
                    </Button>
                  ))}
                </div>
              </div>

              {/* Aspect Ratio */}
              <div className="space-y-[var(--space-3)]">
                <label className="text-body font-medium">Aspect Ratio</label>
                <div className="grid grid-cols-3 md:grid-cols-5 gap-[var(--space-2)]">
                  {aspectRatios.map(({ id, name, dimensions }) => (
                    <Button
                      key={id}
                      variant={aspectRatio === id ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setAspectRatio(id)}
                      className="h-auto py-[var(--space-2)] flex flex-col items-center gap-1"
                    >
                      <span className="text-small font-medium">{name}</span>
                      <span className="text-xs text-[var(--color-text-muted)]">{dimensions}</span>
                    </Button>
                  ))}
                </div>
              </div>

              {/* Advanced Options */}
              <details className="group">
                <summary className="flex items-center gap-2 cursor-pointer text-small font-medium text-[var(--color-text-secondary)]">
                  <ChevronDown className="w-3 h-3 transition-transform group-open:rotate-180" />
                  Advanced Options
                </summary>
                <div className="mt-[var(--space-3)] space-y-[var(--space-3)] pl-[var(--space-4)]">
                  {/* Variations */}
                  <div className="space-y-2">
                    <label className="text-small font-medium">Variations</label>
                    <div className="flex items-center gap-[var(--space-2)]">
                      <Slider
                        value={[variations]}
                        onValueChange={([value]) => setVariations(value)}
                        min={1}
                        max={4}
                        step={1}
                        className="flex-1"
                      />
                      <span className="text-small text-[var(--color-text-muted)] w-8">{variations}</span>
                    </div>
                  </div>

                  {/* Seed */}
                  <div className="space-y-2">
                    <label className="text-small font-medium">Seed (optional)</label>
                    <Input
                      type="number"
                      placeholder="Random"
                      value={seed || ''}
                      onChange={(e) => setSeed(e.target.value ? parseInt(e.target.value) : undefined)}
                      className="text-small"
                    />
                  </div>
                </div>
              </details>

              {/* Generation Buttons */}
              <div className="flex gap-[var(--space-3)]">
                <Button
                  onClick={generateImage}
                  disabled={!prompt.trim() || loading}
                  className="flex-1"
                  size="lg"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Generate Design
                    </>
                  )}
                </Button>
                
                {variations > 1 && (
                  <Button
                    onClick={generateVariations}
                    disabled={!prompt.trim() || loading}
                    variant="outline"
                    size="lg"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    {variations} Variations
                  </Button>
                )}
              </div>

              {/* Cost Estimate */}
              {selectedModel && (
                <div className="p-[var(--space-3)] bg-[var(--color-surface)] rounded-[var(--radius-md)] border border-[var(--color-border)]">
                  <div className="flex items-center gap-[var(--space-2)] text-small text-[var(--color-text-muted)]">
                    <DollarSign className="w-3 h-3" />
                    <span>Estimated cost: ${replicateService.estimateCost(selectedModel).toFixed(4)} per generation</span>
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="jobs" className="p-[var(--space-6)] pt-0">
              <div className="space-y-[var(--space-3)]">
                <div className="flex items-center justify-between">
                  <h3 className="text-body font-medium">Generation Jobs</h3>
                  <Badge className="bg-[var(--color-accent-100)] text-[var(--color-accent-700)]">
                    {jobs.length} total
                  </Badge>
                </div>

                {jobs.length === 0 ? (
                  <div className="text-center py-8">
                    <Clock className="w-8 h-8 mx-auto mb-4 text-[var(--color-text-muted)]" />
                    <p className="text-body text-[var(--color-text-secondary)]">No generation jobs yet</p>
                    <p className="text-small text-[var(--color-text-muted)]">Start generating to see your jobs here</p>
                  </div>
                ) : (
                  <div className="space-y-[var(--space-3)] max-h-96 overflow-y-auto">
                    {jobs.map((job) => (
                      <div
                        key={job.id}
                        className="p-[var(--space-3)] bg-[var(--color-surface)] rounded-[var(--radius-md)] border border-[var(--color-border)]"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-[var(--space-2)]">
                            <Badge
                              className={`text-xs ${
                                job.status === 'completed' ? 'bg-[var(--color-success-100)] text-[var(--color-success-700)]' :
                                job.status === 'failed' ? 'bg-[var(--color-danger-100)] text-[var(--color-danger-700)]' :
                                job.status === 'processing' ? 'bg-[var(--color-warning-100)] text-[var(--color-warning-700)]' :
                                'bg-[var(--color-accent-100)] text-[var(--color-accent-700)]'
                              }`}
                            >
                              {job.status}
                            </Badge>
                            <span className="text-small font-medium capitalize">{job.type.replace('-', ' ')}</span>
                          </div>
                          <div className="flex items-center gap-[var(--space-2)]">
                            {job.cost && (
                              <span className="text-xs text-[var(--color-text-muted)]">${job.cost.toFixed(4)}</span>
                            )}
                            {job.status === 'processing' && <Loader2 className="w-3 h-3 animate-spin" />}
                          </div>
                        </div>
                        
                        {job.prompt && (
                          <p className="text-small text-[var(--color-text-secondary)] mb-2">
                            "{job.prompt}"
                          </p>
                        )}

                        {job.result?.output && (
                          <div className="flex items-center gap-[var(--space-2)]">
                            <img
                              src={Array.isArray(job.result.output) ? job.result.output[0] : job.result.output}
                              alt="Generated"
                              className="w-16 h-16 object-cover rounded-[var(--radius-md)]"
                            />
                            <div className="flex gap-[var(--space-2)]">
                              <Button
                                size="sm"
                                onClick={() => addToCanvas(
                                  Array.isArray(job.result?.output) ? job.result.output[0] : job.result?.output || ''
                                )}
                              >
                                <Download className="w-3 h-3 mr-1" />
                                Add to Canvas
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => window.open(
                                  Array.isArray(job.result?.output) ? job.result.output[0] : job.result?.output || '',
                                  '_blank'
                                )}
                              >
                                <Eye className="w-3 h-3 mr-1" />
                                View
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Usage Tips */}
      <Card className="border-[var(--color-surface-hover)]">
        <CardContent className="p-[var(--space-4)]">
          <div className="text-xs text-[var(--color-text-muted)] space-y-1">
            <div className="font-medium text-[var(--color-text-secondary)]">🚀 AI Studio Tips:</div>
            <div>• Be specific in prompts for better results</div>
            <div>• Try different styles for varied aesthetics</div>
            <div>• Use seed numbers for reproducible results</div>
            <div>• Jobs update automatically when complete</div>
            <div>• Cost is based on generation time and model complexity</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
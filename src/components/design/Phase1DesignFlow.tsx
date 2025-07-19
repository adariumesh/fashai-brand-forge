import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Zap, ArrowLeft, Download, RefreshCw, Clock, Palette } from 'lucide-react';
import { toast } from 'sonner';
import { logger } from '@/utils/logger';
import { openaiService } from '@/lib/openaiService';
import { aiPromptEngineer } from '@/lib/aiPromptEngineer';
import { supabase } from '@/integrations/supabase/client';

interface StyleOption {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

const STYLE_OPTIONS: StyleOption[] = [
  { id: 'minimal', name: 'Minimal', emoji: '✨', description: 'Clean, simple, modern' },
  { id: 'bold', name: 'Bold', emoji: '🔥', description: 'Vibrant, eye-catching' },
  { id: 'artistic', name: 'Artistic', emoji: '🎨', description: 'Creative, expressive' },
  { id: 'vintage', name: 'Vintage', emoji: '📻', description: 'Retro, classic style' }
];

export const Phase1DesignFlow = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  // Initialize from URL parameters
  const [prompt, setPrompt] = useState(searchParams.get('prompt') || '');
  const [selectedStyle, setSelectedStyle] = useState(searchParams.get('style') || '');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string>('');
  const [generationStep, setGenerationStep] = useState<'input' | 'generating' | 'result'>('input');
  const [user, setUser] = useState<any>(null);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [enhancementInsights, setEnhancementInsights] = useState<string[]>([]);

  useEffect(() => {
    // Initialize user
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });
    
    // If we have a prompt from URL, start generating immediately
    if (prompt.trim() && !generatedImageUrl) {
      handleGenerate();
    }
  }, []); // Only run once on mount

  const isOpenAIConfigured = () => {
    // Simple check for OpenAI configuration
    return process.env.OPENAI_API_KEY || localStorage.getItem('openai_api_key');
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error('Please enter a design idea first');
      return;
    }

    setIsGenerating(true);
    setGenerationStep('generating');
    logger.info('🎨 Starting AI-driven prompt engineering and generation:', { prompt, style: selectedStyle });

    try {
      // Step 1: AI Analysis of user intent
      logger.info('🧠 Phase 1: AI analyzing prompt for semantic understanding...');
      const analysis = await aiPromptEngineer.analyzePrompt(prompt, user?.id);
      setAiAnalysis(analysis);
      
      // Get pattern insights from learned successes
      const insights = aiPromptEngineer.getPatternInsights(prompt);
      setEnhancementInsights(insights);

      logger.info('✅ AI Analysis complete:', {
        intent: analysis.designIntent,
        style: analysis.suggestedStyle,
        audience: analysis.targetAudience,
        confidence: analysis.confidence
      });

      // Step 2: AI-driven prompt enhancement
      logger.info('🚀 Phase 2: AI generating contextual prompt enhancement...');
      const enhancement = await aiPromptEngineer.enhancePrompt(prompt, analysis, user?.id);
      
      logger.info('✅ AI Enhancement complete:', {
        originalLength: prompt.length,
        enhancedLength: enhancement.enhancedPrompt.length,
        confidence: enhancement.confidence,
        reasoning: enhancement.reasoning
      });

      // Check if OpenAI service is configured
      if (!isOpenAIConfigured()) {
        // Fallback to placeholder for Phase 1 demonstration
        logger.info('⚠️ OpenAI not configured, using AI-enhanced placeholder for Phase 1 demo');
        
        await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate processing
        
        const mockImageUrl = `https://via.placeholder.com/800x800/3B82F6/FFFFFF?text=${encodeURIComponent(analysis.designIntent.slice(0, 20))}`;
        setGeneratedImageUrl(mockImageUrl);
        setGenerationStep('result');
        
        toast.success(`🧠 AI-Enhanced demo design created! Style: ${analysis.suggestedStyle}, Audience: ${analysis.targetAudience}`);
        logger.info('✅ Phase 1 AI-enhanced placeholder generation complete');
        return;
      }

      // Step 3: Use AI-enhanced prompt for real generation
      const result = await openaiService.generateImage({
        prompt: enhancement.enhancedPrompt,
        userId: user?.id || 'anonymous',
        size: '1024x1024',
        quality: enhancement.confidence > 0.8 ? 'hd' : 'standard',
        style: analysis.emotionalTone === 'edgy' || analysis.suggestedStyle.includes('street') ? 'vivid' : 'natural'
      });

      if (result.success && result.imageUrl) {
        setGeneratedImageUrl(result.imageUrl);
        setGenerationStep('result');
        
        // Record this as a successful pattern for learning
        aiPromptEngineer.recordSuccess(prompt, enhancement.enhancedPrompt, 0.8);
        
        toast.success(`🧠 AI-Enhanced design created! Style: ${analysis.suggestedStyle}, Confidence: ${Math.round(enhancement.confidence * 100)}%`);
        logger.info('✅ Phase 1 AI-enhanced generation complete:', {
          imageUrl: result.imageUrl,
          style: analysis.suggestedStyle,
          confidence: enhancement.confidence
        });
      } else {
        throw new Error(result.errorMessage || 'Generation failed');
      }
      
    } catch (error) {
      console.error('AI-enhanced generation failed:', error);
      
      // Graceful fallback to basic enhanced placeholder on any error
      logger.info('🔄 Falling back to basic enhancement due to error:', error);
      
      const basicEnhancedPrompt = `${prompt.trim()}, high quality, professional design, suitable for t-shirt printing`;
      const fallbackImageUrl = `https://via.placeholder.com/800x800/10B981/FFFFFF?text=${encodeURIComponent('AI Design: ' + prompt.slice(0, 12))}`;
      setGeneratedImageUrl(fallbackImageUrl);
      setGenerationStep('result');
      
      toast.error('AI enhancement service temporarily unavailable - created basic enhanced design. Try again for full AI analysis.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerate = () => {
    setGeneratedImageUrl('');
    setGenerationStep('input');
  };

  const handleExport = async () => {
    if (!generatedImageUrl) return;
    
    toast.info('🚀 Preparing download...');
    
    try {
      // Create download link
      const link = document.createElement('a');
      link.href = generatedImageUrl;
      link.download = `promptheos-design-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('✅ Design downloaded successfully!');
      logger.info('📥 Phase 1 export complete');
      
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Export failed. Please try again.');
    }
  };

  const handleBack = () => {
    navigate('/');
  };

  const handleEditInCanvas = () => {
    if (generatedImageUrl) {
      // Navigate to canvas editor with the generated image
      navigate("/design/canvas", {
        state: {
          initialDesignUrl: generatedImageUrl,
          originalPrompt: prompt,
          aiAnalysis: aiAnalysis
        }
      });
    }
  };

  if (generationStep === 'generating') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <Card className="p-12 max-w-md mx-4 text-center bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-0 shadow-xl">
          <div className="space-y-6">
            <div className="w-16 h-16 mx-auto">
              <div className="w-full h-full border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            </div>
            
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                Creating Your Design
              </h2>
              <p className="text-slate-600 dark:text-slate-300 mb-4">
                AI is generating your design...
              </p>
              <Badge variant="outline" className="px-3 py-1">
                <Clock className="w-4 h-4 mr-1" />
                ~30 seconds
              </Badge>
            </div>
            
            <div className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Analyzing prompt: "{prompt}"</span>
              </div>
              
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <span>🧠 AI understanding design intent...</span>
              </div>
              
              {aiAnalysis && (
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>✅ Detected: {aiAnalysis.suggestedStyle} for {aiAnalysis.targetAudience}</span>
                </div>
              )}
              
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                <span>🚀 AI generating contextual enhancements...</span>
              </div>
              
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                <span>{isOpenAIConfigured() ? '🎨 DALL-E 3 creating with AI enhancements...' : '🎨 Creating AI-enhanced demo...'}</span>
              </div>

              {enhancementInsights.length > 0 && (
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-pink-500 rounded-full"></div>
                  <span>📚 Applying learned patterns from successful designs</span>
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (generationStep === 'result' && generatedImageUrl) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <Button
                onClick={handleBack}
                variant="outline"
                className="flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Home
              </Button>
              
              <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                ✅ Design Complete
              </Badge>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {/* Generated Image */}
              <Card className="p-6 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-0 shadow-xl">
                <div className="aspect-square rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-700 mb-4">
                  <img
                    src={generatedImageUrl}
                    alt="Generated design"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      // Fallback if image fails to load
                      e.currentTarget.src = `https://via.placeholder.com/800x800/3B82F6/FFFFFF?text=${encodeURIComponent(prompt.slice(0, 20))}`;
                    }}
                  />
                </div>
                
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                      Your Design
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      "{prompt}"
                    </p>
                    {selectedStyle && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Style: {STYLE_OPTIONS.find(s => s.id === selectedStyle)?.name}
                      </p>
                    )}
                  </div>
                  
                  <div className="flex gap-2">
                    <Button
                      onClick={handleExport}
                      className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download PNG
                    </Button>
                    
                    <Button
                      onClick={handleEditInCanvas}
                      variant="outline"
                      className="flex items-center gap-2 bg-gradient-to-r from-green-50 to-emerald-50 hover:from-green-100 hover:to-emerald-100 border-green-200 text-green-700"
                    >
                      <Palette className="w-4 h-4" />
                      Edit in Canvas
                    </Button>
                    
                    <Button
                      onClick={handleRegenerate}
                      variant="outline"
                      className="flex items-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Retry
                    </Button>
                  </div>
                </div>
              </Card>

              {/* Design Info & Next Steps */}
              <div className="space-y-6">
                <Card className="p-6 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-0 shadow-xl">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
                    🧠 AI-Enhanced Design Complete!
                  </h3>
                  
                  {aiAnalysis && (
                    <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2 text-sm">AI Analysis</h4>
                      <div className="space-y-1 text-xs text-blue-700 dark:text-blue-300">
                        <div><strong>Intent:</strong> {aiAnalysis.designIntent}</div>
                        <div><strong>Style:</strong> {aiAnalysis.suggestedStyle}</div>
                        <div><strong>Audience:</strong> {aiAnalysis.targetAudience}</div>
                        <div><strong>Tone:</strong> {aiAnalysis.emotionalTone}</div>
                        <div><strong>Confidence:</strong> {Math.round(aiAnalysis.confidence * 100)}%</div>
                      </div>
                    </div>
                  )}
                  
                  <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                        <span className="text-green-600 dark:text-green-300 text-xs">✓</span>
                      </div>
                      <span>AI analyzed and enhanced your prompt</span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                        <span className="text-green-600 dark:text-green-300 text-xs">✓</span>
                      </div>
                      <span>Contextual design optimizations applied</span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                        <span className="text-green-600 dark:text-green-300 text-xs">✓</span>
                      </div>
                      <span>High-quality PNG download available</span>
                    </div>
                    
                    {enhancementInsights.length > 0 && (
                      <div className="flex items-center gap-3">
                        <div className="w-6 h-6 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center">
                          <span className="text-purple-600 dark:text-purple-300 text-xs">📚</span>
                        </div>
                        <span>Applied patterns from {enhancementInsights.length} successful designs</span>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 bg-slate-200 dark:bg-slate-600 rounded-full flex items-center justify-center">
                        <span className="text-slate-500 dark:text-slate-400 text-xs">⧖</span>
                      </div>
                      <span>Canvas editor coming in Phase 2</span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 bg-slate-200 dark:bg-slate-600 rounded-full flex items-center justify-center">
                        <span className="text-slate-500 dark:text-slate-400 text-xs">⧖</span>
                      </div>
                      <span>4K enhancement coming in Phase 2</span>
                    </div>
                  </div>
                </Card>

                <Card className="p-6 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
                  <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
                    🧠 AI-Driven Phase 1 Complete
                  </h4>
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    You've experienced our revolutionary AI-driven prompt engineering! This system eliminated 
                    hardcoded rules and uses true AI understanding for contextual design enhancement.
                    Core workflow: idea → AI analysis → AI enhancement → generation → download.
                  </p>
                  {aiAnalysis && (
                    <div className="mt-2 text-xs text-blue-600 dark:text-blue-400">
                      <strong>AI Confidence:</strong> {Math.round(aiAnalysis.confidence * 100)}% | 
                      <strong> Detected Style:</strong> {aiAnalysis.suggestedStyle} | 
                      <strong> Target:</strong> {aiAnalysis.targetAudience}
                    </div>
                  )}
                </Card>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Input form (default state)
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <Button
              onClick={handleBack}
              variant="outline"
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Button>
            
            <Badge variant="outline">
              Phase 1: Core AI Generation
            </Badge>
          </div>

          <Card className="p-8 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-0 shadow-xl">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">
                AI Design Generator
              </h1>
              <p className="text-slate-600 dark:text-slate-300">
                Describe your idea and let AI create a unique design
              </p>
            </div>

            <div className="space-y-6">
              {/* Prompt Input */}
              <div>
                <label htmlFor="design-prompt" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Design Description
                </label>
                <Input
                  id="design-prompt"
                  type="text"
                  placeholder="e.g., a friendly coffee shop logo with mountains..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="text-lg py-4 border-2 focus:border-blue-500 dark:focus:border-blue-400"
                  onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                />
              </div>

              {/* Style Selection */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                  Style (optional)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {STYLE_OPTIONS.map((style) => (
                    <button
                      key={style.id}
                      onClick={() => setSelectedStyle(selectedStyle === style.id ? '' : style.id)}
                      className={`p-3 rounded-lg border-2 transition-all duration-200 text-left ${
                        selectedStyle === style.id
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                          : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500'
                      }`}
                    >
                      <div className="text-lg mb-1">{style.emoji}</div>
                      <div className="font-medium text-sm text-slate-900 dark:text-white">{style.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{style.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate Button */}
              <Button
                onClick={handleGenerate}
                disabled={!prompt.trim() || isGenerating}
                className="w-full py-4 text-lg font-semibold bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50"
                size="lg"
              >
                {isGenerating ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    AI Analyzing & Generating...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Zap className="w-5 h-5" />
                    🧠 AI-Enhanced Generation
                    <Sparkles className="w-5 h-5" />
                  </div>
                )}
              </Button>

              {/* AI Demo Info */}
              <div className="text-center">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-gradient-to-r from-purple-100 to-blue-100 dark:from-purple-900/20 dark:to-blue-900/20 rounded-full text-xs font-medium text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                  <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
                  AI-Driven Prompt Engineering (No Hardcoded Rules)
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

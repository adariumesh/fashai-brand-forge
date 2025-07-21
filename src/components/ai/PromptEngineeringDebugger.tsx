import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Brain, 
  Zap, 
  Target, 
  Palette, 
  Settings, 
  TrendingUp,
  CheckCircle,
  Info,
  Sparkles
} from 'lucide-react';
import { PromptEngineering, PromptConfig } from '@/utils/promptEngineering';

interface PromptAnalysisResult {
  analysis: {
    style?: string;
    category?: string;
    mood?: string;
    targetAudience?: string;
    colors?: string[];
  };
  enhanced: {
    estimatedComplexity: string;
    recommendedService: string;
    qualityModifiers: string[];
    enhancedPrompt: string;
    negativePrompt?: string;
  };
  aiParams: Record<string, unknown>;
  config: PromptConfig;
}

interface PromptEngineeringDebuggerProps {
  onPromptAnalyzed?: (result: PromptAnalysisResult) => void;
  showAdvanced?: boolean;
}

export const PromptEngineeringDebugger: React.FC<PromptEngineeringDebuggerProps> = ({
  onPromptAnalyzed,
  showAdvanced = false
}) => {
  const [userPrompt, setUserPrompt] = useState('');
  const [analysis, setAnalysis] = useState<PromptAnalysisResult['analysis'] | null>(null);
  const [enhancedResult, setEnhancedResult] = useState<PromptAnalysisResult['enhanced'] | null>(null);
  const [processing, setProcessing] = useState(false);

  const analyzePrompt = () => {
    if (!userPrompt.trim()) return;

    setProcessing(true);
    
    // Simulate processing delay
    setTimeout(() => {
      // Analyze user prompt
      const promptAnalysis = PromptEngineering.analyze(userPrompt);
      
      // Build prompt config
      const promptConfig: PromptConfig = {
        userPrompt,
        ...promptAnalysis
      };

      // Generate enhanced prompt
      const enhancedResult = PromptEngineering.enhance(promptConfig);
      
      // Build AI request params
      const aiRequestParams = PromptEngineering.buildAIRequest(promptConfig);

      const result = {
        analysis: promptAnalysis,
        enhanced: enhancedResult,
        aiParams: aiRequestParams,
        config: promptConfig
      };

      setAnalysis(promptAnalysis);
      setEnhancedResult(enhancedResult);
      setProcessing(false);

      if (onPromptAnalyzed) {
        onPromptAnalyzed(result);
      }
    }, 800);
  };

  const getComplexityColor = (complexity: string) => {
    switch (complexity) {
      case 'simple': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'complex': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getServiceColor = (service: string) => {
    switch (service) {
      case 'quick': return 'bg-blue-100 text-blue-800';
      case 'dalle3': return 'bg-purple-100 text-purple-800';
      case 'premium': return 'bg-gold-100 text-gold-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-blue-600" />
          AI Prompt Engineering Debugger
        </CardTitle>
        <p className="text-sm text-gray-600">
          Analyze and enhance prompts for optimal AI generation results
        </p>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Input Section */}
        <div className="space-y-3">
          <label className="text-sm font-medium">User Prompt</label>
          <Textarea
            placeholder="Enter your design prompt here (e.g., 'Create a minimalist vintage cat logo for kids')"
            value={userPrompt}
            onChange={(e) => setUserPrompt(e.target.value)}
            rows={3}
            className="w-full"
          />
          <Button 
            onClick={analyzePrompt}
            disabled={!userPrompt.trim() || processing}
            className="w-full"
          >
            {processing ? (
              <>
                <Zap className="w-4 h-4 mr-2 animate-pulse" />
                Analyzing Prompt...
              </>
            ) : (
              <>
                <Brain className="w-4 h-4 mr-2" />
                Analyze & Enhance Prompt
              </>
            )}
          </Button>
        </div>

        {processing && (
          <div className="space-y-2">
            <Progress value={75} className="w-full" />
            <p className="text-xs text-center text-gray-500">
              Analyzing style, complexity, and optimizing for AI generation...
            </p>
          </div>
        )}

        {analysis && enhancedResult && (
          <div className="space-y-6">
            {/* Analysis Results */}
            <Card className="border-blue-200 bg-blue-50">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Prompt Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <label className="text-xs text-gray-500">Style</label>
                    <Badge className="mt-1 bg-indigo-100 text-indigo-800">
                      {analysis.style || 'modern'}
                    </Badge>
                  </div>
                  <div className="text-center">
                    <label className="text-xs text-gray-500">Category</label>
                    <Badge className="mt-1 bg-emerald-100 text-emerald-800">
                      {analysis.category || 'graphic'}
                    </Badge>
                  </div>
                  <div className="text-center">
                    <label className="text-xs text-gray-500">Mood</label>
                    <Badge className="mt-1 bg-rose-100 text-rose-800">
                      {analysis.mood || 'casual'}
                    </Badge>
                  </div>
                  <div className="text-center">
                    <label className="text-xs text-gray-500">Audience</label>
                    <Badge className="mt-1 bg-amber-100 text-amber-800">
                      {analysis.targetAudience || 'general'}
                    </Badge>
                  </div>
                </div>

                {analysis.colors && analysis.colors.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Palette className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-gray-600">Detected Colors:</span>
                    <div className="flex gap-1">
                      {analysis.colors.map((color: string, index: number) => (
                        <Badge key={index} className="bg-purple-100 text-purple-800">
                          {color}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Enhancement Results */}
            <Card className="border-green-200 bg-green-50">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Enhancement Results
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center">
                    <label className="text-xs text-gray-500">Complexity</label>
                    <Badge className={`mt-1 ${getComplexityColor(enhancedResult.estimatedComplexity)}`}>
                      {enhancedResult.estimatedComplexity}
                    </Badge>
                  </div>
                  <div className="text-center">
                    <label className="text-xs text-gray-500">Recommended Service</label>
                    <Badge className={`mt-1 ${getServiceColor(enhancedResult.recommendedService)}`}>
                      {enhancedResult.recommendedService}
                    </Badge>
                  </div>
                  <div className="text-center">
                    <label className="text-xs text-gray-500">Quality Modifiers</label>
                    <Badge className="mt-1 bg-violet-100 text-violet-800">
                      {enhancedResult.qualityModifiers.length} applied
                    </Badge>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-green-600" />
                    <span className="font-medium text-sm">Quality Enhancements</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {enhancedResult.qualityModifiers.slice(0, 6).map((modifier: string, index: number) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {modifier}
                      </Badge>
                    ))}
                    {enhancedResult.qualityModifiers.length > 6 && (
                      <Badge variant="outline" className="text-xs">
                        +{enhancedResult.qualityModifiers.length - 6} more
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Enhanced Prompt Preview */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  Enhanced Prompt
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg border">
                  <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono">
                    {enhancedResult.enhancedPrompt}
                  </pre>
                </div>

                {showAdvanced && enhancedResult.negativePrompt && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Negative Prompt</label>
                    <div className="bg-red-50 p-3 rounded border border-red-200">
                      <p className="text-xs text-red-700">
                        {enhancedResult.negativePrompt}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Success Message */}
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-1">
                  <p className="font-medium">Prompt successfully enhanced!</p>
                  <p className="text-sm">
                    The AI system will now generate higher quality results optimized for t-shirt printing with 
                    transparent backgrounds and professional composition.
                  </p>
                </div>
              </AlertDescription>
            </Alert>
          </div>
        )}

        {/* Info */}
        <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-lg">
          <Info className="w-4 h-4 text-blue-600 mt-0.5" />
          <div className="text-xs text-blue-700">
            <p className="font-medium">Advanced Prompt Engineering</p>
            <p>
              This system analyzes user prompts and automatically enhances them with technical specifications, 
              quality modifiers, and style guidance for optimal AI generation results.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
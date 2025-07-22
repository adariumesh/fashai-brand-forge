
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Sparkles, ArrowRight, TrendingUp, Crown } from 'lucide-react';

const DEMO_EXAMPLES = [
  {
    input: 'dragon',
    style: 'anime-pop',
    target: 'gen-z'
  },
  {
    input: 'sunset',
    style: 'vintage-retro',
    target: 'millennials'
  },
  {
    input: 'cat',
    style: 'photorealistic',
    target: 'adults'
  },
  {
    input: 'geometric pattern',
    style: 'minimalist-luxury',
    target: 'professionals'
  }
];

interface MockEnhancementResult {
  enhancedPrompt: string;
  confidenceScore: number;
  marketingTags: string[];
  suggestedParams: {
    size: string;
    quality: string;
    style: string;
  };
}

export const PromptEnhancementDemo = () => {
  const [selectedDemo, setSelectedDemo] = useState(0);
  const [customInput, setCustomInput] = useState('');
  const [customResult, setCustomResult] = useState<MockEnhancementResult | null>(null);

  const currentDemo = DEMO_EXAMPLES[selectedDemo];
  
  // Mock enhancement result for demo
  const enhancementResult: MockEnhancementResult = {
    enhancedPrompt: `Professional ${currentDemo.style} style ${currentDemo.input} design, high quality, commercial ready, t-shirt optimized, isolated on transparent background, print-ready artwork, vibrant colors, detailed composition`,
    confidenceScore: 0.92,
    marketingTags: ['trending', 'viral-ready', 'commercial-quality', currentDemo.style, 'print-optimized'],
    suggestedParams: {
      size: '1024x1024',
      quality: 'premium',
      style: currentDemo.style
    }
  };

  const handleCustomEnhancement = () => {
    if (!customInput.trim()) return;
    
    const result: MockEnhancementResult = {
      enhancedPrompt: `Professional digital art style ${customInput.trim()} design, high quality, commercial ready, t-shirt optimized, isolated on transparent background, print-ready artwork, vibrant colors, detailed composition`,
      confidenceScore: 0.88,
      marketingTags: ['custom-design', 'viral-ready', 'commercial-quality', 'digital-art', 'print-optimized'],
      suggestedParams: {
        size: '1024x1024',
        quality: 'premium',
        style: 'digital-art'
      }
    };
    
    setCustomResult(result);
  };

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-promptheos-charcoal">
            <Sparkles className="w-5 h-5 text-purple-500" />
            AI Prompt Enhancement Demo
          </CardTitle>
          <p className="text-sm text-promptheos-muted-blue">
            See how our system transforms simple prompts into beautiful, commercial-quality designs
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          
          {/* Demo Examples Selector */}
          <div className="space-y-3">
            <h4 className="font-medium text-promptheos-charcoal">Try these examples:</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {DEMO_EXAMPLES.map((example, index) => (
                <Button
                  key={index}
                  variant={selectedDemo === index ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedDemo(index)}
                  className={`text-xs ${
                    selectedDemo === index 
                      ? 'bg-purple-500 text-white' 
                      : 'border-purple-200 hover:border-purple-400'
                  }`}
                >
                  "{example.input}"
                </Button>
              ))}
            </div>
          </div>

          {/* Before and After Comparison */}
          <div className="grid md:grid-cols-2 gap-4">
            {/* Before */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                <span className="font-medium text-red-600 text-sm">Basic Prompt</span>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="text-sm text-red-800 font-mono">
                  "{currentDemo.input}"
                </div>
                <div className="mt-2 text-xs text-red-600">
                  ❌ Minimal detail, no commercial appeal, generic output
                </div>
              </div>
            </div>

            {/* After */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="font-medium text-green-600 text-sm">Enhanced Prompt</span>
                <Badge className="text-xs bg-green-100 text-green-700">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  {Math.round(enhancementResult.confidenceScore * 100)}% confidence
                </Badge>
              </div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="text-sm text-green-800 font-mono leading-relaxed">
                  "{enhancementResult.enhancedPrompt.substring(0, 200)}..."
                </div>
                <div className="mt-2 text-xs text-green-600">
                  ✨ Professional quality, viral appeal, commercial-ready
                </div>
              </div>
            </div>
          </div>

          {/* Enhancement Details */}
          <div className="bg-white/50 rounded-lg p-4 space-y-3">
            <h5 className="font-medium text-promptheos-charcoal flex items-center gap-2">
              <Crown className="w-4 h-4 text-purple-500" />
              Enhancement Features Applied:
            </h5>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {enhancementResult.marketingTags.slice(0, 6).map((tag, index) => (
                <Badge key={index} variant="outline" className="text-xs bg-purple-50 border-purple-200">
                  {tag}
                </Badge>
              ))}
            </div>
            <div className="text-xs text-promptheos-muted-blue">
              <strong>Suggested Parameters:</strong> {enhancementResult.suggestedParams.size}, {enhancementResult.suggestedParams.quality} quality, {enhancementResult.suggestedParams.style} style
            </div>
          </div>

          {/* Arrow Indicator */}
          <div className="flex justify-center">
            <div className="flex items-center gap-2 text-purple-600">
              <span className="text-sm font-medium">Simple Input</span>
              <ArrowRight className="w-4 h-4" />
              <span className="text-sm font-medium">Beautiful Results</span>
            </div>
          </div>

        </CardContent>
      </Card>

      {/* Custom Demo */}
      <Card className="border-2 border-blue-200">
        <CardHeader>
          <CardTitle className="text-promptheos-charcoal text-lg">
            Try Your Own Prompt
          </CardTitle>
          <p className="text-sm text-promptheos-muted-blue">
            Enter any simple idea and see the enhancement magic
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="e.g., cool wolf, vintage car, abstract art..."
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              className="flex-1"
              onKeyPress={(e) => e.key === 'Enter' && handleCustomEnhancement()}
            />
            <Button 
              onClick={handleCustomEnhancement}
              disabled={!customInput.trim()}
              className="bg-blue-500 hover:bg-blue-600"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Enhance
            </Button>
          </div>

          {customResult && (
            <div className="space-y-3">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                  <div className="text-sm font-medium text-gray-600 mb-2">Your Input:</div>
                  <div className="text-sm font-mono">"{customInput}"</div>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="text-sm font-medium text-blue-600 mb-2">Enhanced Result:</div>
                  <div className="text-sm font-mono leading-relaxed">
                    "{customResult.enhancedPrompt.substring(0, 150)}..."
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-promptheos-muted-blue bg-blue-50 rounded p-2">
                <span>Confidence: {Math.round(customResult.confidenceScore * 100)}%</span>
                <span>Marketing Tags: {customResult.marketingTags.slice(0, 3).join(', ')}</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

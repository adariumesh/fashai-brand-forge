import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { 
  Sparkles, 
  Grid3X3, 
  Magnet, 
  Eye, 
  CheckCircle2, 
  X,
  Lightbulb,
  Zap
} from 'lucide-react';
import { useAISmartAlignment } from '@/hooks/useAISmartAlignment';

interface AISmartAlignmentProps {
  canvas: fabric.Canvas | null;
  className?: string;
}

export const AISmartAlignment: React.FC<AISmartAlignmentProps> = ({ 
  canvas, 
  className = '' 
}) => {
  const {
    options,
    setOptions,
    activeGuides,
    suggestions,
    initializeSmartAlignment,
    applySuggestion,
    dismissSuggestion,
    generateAISuggestions
  } = useAISmartAlignment(canvas);

  React.useEffect(() => {
    if (canvas) {
      initializeSmartAlignment();
    }
  }, [canvas, initializeSmartAlignment]);

  const updateOption = (key: keyof typeof options, value: any) => {
    setOptions(prev => ({ ...prev, [key]: value }));
  };

  const getSuggestionIcon = (type: string) => {
    switch (type) {
      case 'alignment': return <Grid3X3 className="w-4 h-4" />;
      case 'spacing': return <Magnet className="w-4 h-4" />;
      case 'balance': return <Zap className="w-4 h-4" />;
      case 'hierarchy': return <Lightbulb className="w-4 h-4" />;
      default: return <Sparkles className="w-4 h-4" />;
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-[var(--color-success-600)] bg-[var(--color-success-100)]';
    if (confidence >= 0.6) return 'text-[var(--color-warning-600)] bg-[var(--color-warning-100)]';
    return 'text-[var(--color-text-muted)] bg-[var(--color-surface)]';
  };

  return (
    <div className={`space-y-[var(--space-4)] ${className}`}>
      {/* AI Smart Alignment Controls */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
            <Sparkles className="w-5 h-5 text-[var(--color-accent-600)]" />
            AI Smart Alignment
            {activeGuides.length > 0 && (
              <Badge className="bg-[var(--color-accent-100)] text-[var(--color-accent-700)]">
                {activeGuides.length} guides active
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-[var(--space-6)]">
          {/* Main Controls */}
          <div className="space-y-[var(--space-4)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-[var(--space-2)]">
                <Magnet className="w-4 h-4 text-[var(--color-accent-600)]" />
                <span className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">
                  Magnetic Snap
                </span>
              </div>
              <Switch
                checked={options.enableMagneticSnap}
                onCheckedChange={(checked) => updateOption('enableMagneticSnap', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-[var(--space-2)]">
                <Eye className="w-4 h-4 text-[var(--color-accent-600)]" />
                <span className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">
                  Visual Guides
                </span>
              </div>
              <Switch
                checked={options.showVisualGuides}
                onCheckedChange={(checked) => updateOption('showVisualGuides', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-[var(--space-2)]">
                <Grid3X3 className="w-4 h-4 text-[var(--color-accent-600)]" />
                <span className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">
                  Smart Spacing
                </span>
              </div>
              <Switch
                checked={options.enableSmartSpacing}
                onCheckedChange={(checked) => updateOption('enableSmartSpacing', checked)}
              />
            </div>
          </div>

          {/* Sensitivity Controls */}
          <div className="space-y-[var(--space-3)]">
            <label className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">
              Snap Sensitivity
            </label>
            <div className="space-y-[var(--space-2)]">
              <Slider
                value={[options.snapThreshold]}
                onValueChange={([value]) => updateOption('snapThreshold', value)}
                max={20}
                min={5}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-small text-[var(--color-text-muted)]">
                <span>Precise</span>
                <span>{options.snapThreshold}px</span>
                <span>Relaxed</span>
              </div>
            </div>
          </div>

          {/* Grid Size */}
          <div className="space-y-[var(--space-3)]">
            <label className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">
              Grid Size
            </label>
            <div className="space-y-[var(--space-2)]">
              <Slider
                value={[options.gridSize]}
                onValueChange={([value]) => updateOption('gridSize', value)}
                max={40}
                min={10}
                step={5}
                className="w-full"
              />
              <div className="flex justify-between text-small text-[var(--color-text-muted)]">
                <span>Fine</span>
                <span>{options.gridSize}px</span>
                <span>Coarse</span>
              </div>
            </div>
          </div>

          {/* Manual Analysis Button */}
          <Button
            onClick={generateAISuggestions}
            variant="outline"
            className="w-full"
            size="sm"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Analyze Design
          </Button>
        </CardContent>
      </Card>

      {/* AI Suggestions */}
      {suggestions.length > 0 && (
        <Card className="border-[var(--color-accent-200)]">
          <CardHeader>
            <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
              <Lightbulb className="w-5 h-5 text-[var(--color-warning-600)]" />
              AI Suggestions
              <Badge className="bg-[var(--color-warning-100)] text-[var(--color-warning-700)]">
                {suggestions.length} tips
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-[var(--space-3)]">
            {suggestions.map((suggestion, index) => (
              <div
                key={index}
                className="p-[var(--space-4)] bg-[var(--color-surface)] rounded-[var(--radius-lg)] border border-[var(--color-border)] space-y-[var(--space-3)]"
              >
                <div className="flex items-start gap-[var(--space-3)]">
                  <div className="flex-shrink-0 mt-1">
                    {getSuggestionIcon(suggestion.type)}
                  </div>
                  <div className="flex-1 space-y-[var(--space-2)]">
                    <div className="flex items-center gap-[var(--space-2)]">
                      <Badge 
                        className={`text-caption ${getConfidenceColor(suggestion.confidence)}`}
                      >
                        {Math.round(suggestion.confidence * 100)}% confident
                      </Badge>
                      <span className="text-caption text-[var(--color-text-muted)] uppercase">
                        {suggestion.type}
                      </span>
                    </div>
                    <p className="text-body text-[var(--color-text-secondary)] leading-[var(--leading-relaxed)]">
                      {suggestion.message}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-[var(--space-2)] pt-[var(--space-2)]">
                  {suggestion.action && (
                    <Button
                      onClick={() => applySuggestion(suggestion)}
                      size="sm"
                      className="flex-1"
                    >
                      <CheckCircle2 className="w-3 h-3 mr-2" />
                      Apply
                    </Button>
                  )}
                  <Button
                    onClick={() => dismissSuggestion(suggestion)}
                    variant="ghost"
                    size="sm"
                    className="flex-shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Active Guides Info */}
      {activeGuides.length > 0 && (
        <Card className="border-[var(--color-success-200)] bg-[var(--color-success-50)]">
          <CardContent className="p-[var(--space-4)]">
            <div className="flex items-center gap-[var(--space-2)]">
              <Zap className="w-4 h-4 text-[var(--color-success-600)]" />
              <span className="text-body font-[var(--font-weight-medium)] text-[var(--color-success-700)]">
                {activeGuides.length} alignment guide{activeGuides.length !== 1 ? 's' : ''} active
              </span>
            </div>
            <p className="text-small text-[var(--color-success-600)] mt-1">
              Move your object to snap to nearby elements
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
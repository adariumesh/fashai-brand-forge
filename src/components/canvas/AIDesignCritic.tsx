import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { 
  Brain, 
  Eye, 
  AlertTriangle, 
  CheckCircle2, 
  X,
  Zap,
  BarChart3,
  Lightbulb,
  Loader2,
  Target,
  Palette,
  Type,
  Layout,
  Space
} from 'lucide-react';
import { useAIDesignCritic } from '@/hooks/useAIDesignCritic';

interface AIDesignCriticProps {
  canvas: fabric.Canvas | null;
  className?: string;
}

export const AIDesignCritic: React.FC<AIDesignCriticProps> = ({ 
  canvas, 
  className = '' 
}) => {
  const {
    critiques,
    metrics,
    isAnalyzing,
    realTimeEnabled,
    setRealTimeEnabled,
    analyzeDesign,
    applyCritiqueFix,
    dismissCritique
  } = useAIDesignCritic(canvas);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'text-[var(--color-danger-600)] bg-[var(--color-danger-100)]';
      case 'medium': return 'text-[var(--color-warning-600)] bg-[var(--color-warning-100)]';
      case 'low': return 'text-[var(--color-success-600)] bg-[var(--color-success-100)]';
      default: return 'text-[var(--color-text-muted)] bg-[var(--color-surface)]';
    }
  };

  const getCritiqueIcon = (type: string) => {
    switch (type) {
      case 'contrast': return <Eye className="w-4 h-4" />;
      case 'readability': return <Type className="w-4 h-4" />;
      case 'composition': return <Layout className="w-4 h-4" />;
      case 'hierarchy': return <BarChart3 className="w-4 h-4" />;
      case 'spacing': return <Space className="w-4 h-4" />;
      case 'alignment': return <Target className="w-4 h-4" />;
      case 'color': return <Palette className="w-4 h-4" />;
      default: return <Lightbulb className="w-4 h-4" />;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'text-[var(--color-success-600)]';
    if (score >= 0.6) return 'text-[var(--color-warning-600)]';
    return 'text-[var(--color-danger-600)]';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 0.8) return 'Excellent';
    if (score >= 0.6) return 'Good';
    if (score >= 0.4) return 'Fair';
    return 'Needs Improvement';
  };

  const highPriorityCritiques = critiques.filter(c => c.severity === 'high');
  const mediumPriorityCritiques = critiques.filter(c => c.severity === 'medium');
  const lowPriorityCritiques = critiques.filter(c => c.severity === 'low');

  return (
    <div className={`space-y-[var(--space-4)] ${className}`}>
      {/* AI Design Critic Header */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
            <Brain className="w-5 h-5 text-[var(--color-accent-600)]" />
            AI Design Critic
            {isAnalyzing && (
              <Loader2 className="w-4 h-4 animate-spin text-[var(--color-accent-600)]" />
            )}
            {critiques.length > 0 && (
              <Badge className="bg-[var(--color-warning-100)] text-[var(--color-warning-700)]">
                {critiques.length} issue{critiques.length !== 1 ? 's' : ''}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-[var(--space-6)]">
          {/* Real-time Analysis Toggle */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-[var(--space-2)]">
              <Zap className="w-4 h-4 text-[var(--color-accent-600)]" />
              <span className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">
                Real-time Analysis
              </span>
            </div>
            <Switch
              checked={realTimeEnabled}
              onCheckedChange={setRealTimeEnabled}
            />
          </div>

          {/* Manual Analysis Button */}
          <Button
            onClick={analyzeDesign}
            disabled={isAnalyzing}
            variant="outline"
            className="w-full"
            size="sm"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Brain className="w-4 h-4 mr-2" />
                Analyze Design
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Design Metrics */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
            <BarChart3 className="w-5 h-5 text-[var(--color-accent-600)]" />
            Design Quality Score
            <Badge className={`${getScoreColor(metrics.overallScore)} bg-transparent border`}>
              {Math.round(metrics.overallScore * 100)}%
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-[var(--space-4)]">
          {/* Overall Score */}
          <div className="space-y-[var(--space-2)]">
            <div className="flex justify-between items-center">
              <span className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">
                Overall Quality
              </span>
              <span className={`text-body font-[var(--font-weight-semibold)] ${getScoreColor(metrics.overallScore)}`}>
                {getScoreLabel(metrics.overallScore)}
              </span>
            </div>
            <Progress 
              value={metrics.overallScore * 100} 
              className="h-2"
            />
          </div>

          {/* Individual Metrics */}
          <div className="grid grid-cols-1 gap-[var(--space-3)]">
            {[
              { key: 'contrast', label: 'Contrast', icon: Eye, value: metrics.contrast },
              { key: 'balance', label: 'Balance', icon: Layout, value: metrics.balance },
              { key: 'hierarchy', label: 'Hierarchy', icon: BarChart3, value: metrics.hierarchy },
              { key: 'spacing', label: 'Spacing', icon: Space, value: metrics.spacing },
              { key: 'readability', label: 'Readability', icon: Type, value: metrics.readability }
            ].map(({ key, label, icon: Icon, value }) => (
              <div key={key} className="flex items-center justify-between">
                <div className="flex items-center gap-[var(--space-2)]">
                  <Icon className="w-3 h-3 text-[var(--color-text-muted)]" />
                  <span className="text-small text-[var(--color-text-secondary)]">{label}</span>
                </div>
                <div className="flex items-center gap-[var(--space-2)]">
                  <div className="w-16 h-1 bg-[var(--color-surface)] rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-[var(--color-accent-600)] transition-all duration-300"
                      style={{ width: `${value * 100}%` }}
                    />
                  </div>
                  <span className={`text-small font-[var(--font-weight-medium)] ${getScoreColor(value)}`}>
                    {Math.round(value * 100)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* High Priority Issues */}
      {highPriorityCritiques.length > 0 && (
        <Card className="border-[var(--color-danger-200)] bg-[var(--color-danger-50)]">
          <CardHeader>
            <CardTitle className="text-title flex items-center gap-[var(--space-2)] text-[var(--color-danger-700)]">
              <AlertTriangle className="w-5 h-5" />
              Critical Issues
              <Badge className="bg-[var(--color-danger-200)] text-[var(--color-danger-800)]">
                {highPriorityCritiques.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-[var(--space-3)]">
            {highPriorityCritiques.map((critique) => (
              <div
                key={critique.id}
                className="p-[var(--space-4)] bg-[var(--color-background)] rounded-[var(--radius-lg)] border border-[var(--color-danger-200)] space-y-[var(--space-3)]"
              >
                <div className="flex items-start gap-[var(--space-3)]">
                  <div className="flex-shrink-0 mt-1">
                    {getCritiqueIcon(critique.type)}
                  </div>
                  <div className="flex-1 space-y-[var(--space-2)]">
                    <div className="flex items-center gap-[var(--space-2)]">
                      <Badge className={getSeverityColor(critique.severity)}>
                        {critique.severity.toUpperCase()}
                      </Badge>
                      <span className="text-caption text-[var(--color-text-muted)] uppercase">
                        {critique.type}
                      </span>
                    </div>
                    <p className="text-body text-[var(--color-text-primary)] font-[var(--font-weight-medium)]">
                      {critique.message}
                    </p>
                    <p className="text-small text-[var(--color-text-secondary)] leading-[var(--leading-relaxed)]">
                      {critique.suggestion}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-[var(--space-2)] pt-[var(--space-2)]">
                  {critique.autoFix && (
                    <Button
                      onClick={() => applyCritiqueFix(critique)}
                      size="sm"
                      className="flex-1"
                    >
                      <Zap className="w-3 h-3 mr-2" />
                      Auto-Fix
                    </Button>
                  )}
                  <Button
                    onClick={() => dismissCritique(critique.id)}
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

      {/* Medium Priority Issues */}
      {mediumPriorityCritiques.length > 0 && (
        <Card className="border-[var(--color-warning-200)]">
          <CardHeader>
            <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
              <Lightbulb className="w-5 h-5 text-[var(--color-warning-600)]" />
              Suggestions
              <Badge className="bg-[var(--color-warning-100)] text-[var(--color-warning-700)]">
                {mediumPriorityCritiques.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-[var(--space-3)]">
            {mediumPriorityCritiques.map((critique) => (
              <div
                key={critique.id}
                className="p-[var(--space-4)] bg-[var(--color-surface)] rounded-[var(--radius-lg)] border border-[var(--color-border)] space-y-[var(--space-3)]"
              >
                <div className="flex items-start gap-[var(--space-3)]">
                  <div className="flex-shrink-0 mt-1">
                    {getCritiqueIcon(critique.type)}
                  </div>
                  <div className="flex-1 space-y-[var(--space-2)]">
                    <div className="flex items-center gap-[var(--space-2)]">
                      <Badge className={getSeverityColor(critique.severity)}>
                        {critique.severity.toUpperCase()}
                      </Badge>
                      <span className="text-caption text-[var(--color-text-muted)] uppercase">
                        {critique.type}
                      </span>
                    </div>
                    <p className="text-body text-[var(--color-text-primary)]">
                      {critique.message}
                    </p>
                    <p className="text-small text-[var(--color-text-secondary)] leading-[var(--leading-relaxed)]">
                      {critique.suggestion}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-[var(--space-2)] pt-[var(--space-2)]">
                  {critique.autoFix && (
                    <Button
                      onClick={() => applyCritiqueFix(critique)}
                      size="sm"
                      variant="outline"
                      className="flex-1"
                    >
                      <CheckCircle2 className="w-3 h-3 mr-2" />
                      Apply
                    </Button>
                  )}
                  <Button
                    onClick={() => dismissCritique(critique.id)}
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

      {/* All Clear State */}
      {critiques.length === 0 && !isAnalyzing && canvas && (
        <Card className="border-[var(--color-success-200)] bg-[var(--color-success-50)]">
          <CardContent className="p-[var(--space-6)] text-center">
            <CheckCircle2 className="w-8 h-8 text-[var(--color-success-600)] mx-auto mb-[var(--space-3)]" />
            <h3 className="text-title font-[var(--font-weight-semibold)] text-[var(--color-success-700)] mb-[var(--space-2)]">
              Looking Great!
            </h3>
            <p className="text-body text-[var(--color-success-600)]">
              Your design follows good design principles. Keep up the excellent work!
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
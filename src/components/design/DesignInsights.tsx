
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Lightbulb, Palette, Tag, Sparkles } from "lucide-react"

interface DesignAnalysis {
  detected_style?: string
  detected_category?: string
  detected_mood?: string
  detected_colors?: string[]
  suggestions?: string[]
}

interface AIServiceInfo {
  service?: string
  warning?: string
  error?: string
}

interface DesignInsightsProps {
  analysis: DesignAnalysis
  originalPrompt: string
  enhancedPrompt?: string
  aiService?: AIServiceInfo
}

export const DesignInsights = ({ 
  analysis, 
  originalPrompt, 
  enhancedPrompt,
  aiService 
}: DesignInsightsProps) => {
  return (
    <div className="space-y-4">
      <Card className="bg-white/80 backdrop-blur-sm border border-yellow-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-slate-800">
            <Sparkles className="h-5 w-5 text-yellow-600" />
            Design Analysis
          </CardTitle>
          <CardDescription>
            Our AI analyzed your prompt and applied these enhancements
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-slate-600" />
                <span className="text-sm font-medium text-slate-700">Style</span>
              </div>
              <Badge variant="secondary" className="capitalize">
                {analysis.detected_style || 'Modern'}
              </Badge>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-slate-600" />
                <span className="text-sm font-medium text-slate-700">Category</span>
              </div>
              <Badge variant="secondary" className="capitalize">
                {analysis.detected_category || 'Graphic'}
              </Badge>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-slate-600" />
                <span className="text-sm font-medium text-slate-700">Mood</span>
              </div>
              <Badge variant="secondary" className="capitalize">
                {analysis.detected_mood || 'Casual'}
              </Badge>
            </div>
          </div>

          {analysis.detected_colors && analysis.detected_colors.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-slate-600" />
                <span className="text-sm font-medium text-slate-700">Detected Colors</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {analysis.detected_colors.map((color, index) => (
                  <Badge key={index} variant="outline" className="capitalize">
                    {color}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {analysis.suggestions && analysis.suggestions.length > 0 && (
            <Alert className="border-yellow-200 bg-yellow-50">
              <Lightbulb className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-slate-700">
                <div className="space-y-1">
                  <span className="font-medium">Suggestions for better results:</span>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    {analysis.suggestions.map((suggestion, index) => (
                      <li key={index}>{suggestion}</li>
                    ))}
                  </ul>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {aiService && (
            <div className="text-xs text-slate-500 space-y-1">
              {aiService.service && (
                <p>Generated with: {aiService.service}</p>
              )}
              {aiService.warning && (
                <Alert className="border-orange-200 bg-orange-50">
                  <AlertDescription className="text-orange-700 text-xs">
                    {aiService.warning}
                  </AlertDescription>
                </Alert>
              )}
              {aiService.error && (
                <Alert className="border-red-200 bg-red-50">
                  <AlertDescription className="text-red-700 text-xs">
                    AI Generation Error: {aiService.error}
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {enhancedPrompt && (
        <Card className="bg-slate-50/80 backdrop-blur-sm border border-slate-200">
          <CardHeader>
            <CardTitle className="text-sm text-slate-700">Enhanced Prompt</CardTitle>
            <CardDescription className="text-xs">
              How we optimized your prompt for better t-shirt design results
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-600">Original:</label>
                <p className="text-sm text-slate-800 bg-white/60 rounded p-2 mt-1">
                  "{originalPrompt}"
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Enhanced:</label>
                <p className="text-xs text-slate-700 bg-white/60 rounded p-2 mt-1 max-h-32 overflow-y-auto">
                  {enhancedPrompt}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}


import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Play, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  Loader2,
  RefreshCw,
  FileText,
  TestTube
} from "lucide-react"
import { supabase } from '@/integrations/supabase/client'
import { useToast } from '@/hooks/use-toast'

interface WorkflowStep {
  step: string
  status: 'success' | 'error' | 'warning'
  duration: number
  data?: {
    service?: string
    title?: string
    suggested_placements?: string[]
    mockups?: Array<{ url: string; product: string }>
    [key: string]: unknown
  }
  error?: string
  details?: Record<string, unknown>
}

interface WorkflowTestResult {
  test_id: string
  started_at: string
  completed_at?: string
  total_duration?: number
  status: 'running' | 'completed' | 'failed'
  steps: WorkflowStep[]
  summary?: {
    total_steps: number
    successful_steps: number
    failed_steps: number
    warning_steps: number
  }
}

interface WorkflowTesterProps {
  className?: string
}

export const WorkflowTester = ({ className }: WorkflowTesterProps) => {
  const [testResult, setTestResult] = useState<WorkflowTestResult | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [mockMode, setMockMode] = useState(false)
  const { toast } = useToast()

  const runWorkflowTest = async (testType: string = 'full') => {
    setIsRunning(true)
    setTestResult(null)

    try {
      const { data, error } = await supabase.functions.invoke('workflow-test', {
        body: { 
          type: testType,
          mock: mockMode
        }
      })

      if (error) throw error

      setTestResult(data)
      
      if (data.status === 'completed') {
        toast({
          title: "Workflow Test Completed",
          description: `${data.summary.successful_steps}/${data.summary.total_steps} steps passed`,
        })
      } else {
        toast({
          title: "Workflow Test Failed",
          description: "Check the results for details",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error('Workflow test failed:', error)
      toast({
        title: "Test Execution Failed",
        description: error.message,
        variant: "destructive"
      })
    } finally {
      setIsRunning(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'error': return <XCircle className="h-4 w-4 text-red-600" />
      case 'warning': return <AlertTriangle className="h-4 w-4 text-yellow-600" />
      default: return <Clock className="h-4 w-4 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'bg-green-100 text-green-800 border-green-200'
      case 'error': return 'bg-red-100 text-red-800 border-red-200'
      case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'running': return 'bg-blue-100 text-blue-800 border-blue-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`
    return `${(ms / 1000).toFixed(2)}s`
  }

  const getStepTitle = (stepName: string) => {
    const titles: Record<string, string> = {
      authentication: 'Authentication',
      prompt_engineering: 'Prompt Engineering',
      ai_image_generation: 'AI Image Generation',
      storage_upload: 'Storage Upload',
      draft_creation: 'Draft Creation',
      placement_analysis: 'Placement Analysis',
      mockup_generation: 'Mockup Generation',
      draft_completion: 'Draft Completion'
    }
    return titles[stepName] || stepName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
  }

  return (
    <div className={className}>
      <Card className="bg-white/80 backdrop-blur-sm border border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TestTube className="h-5 w-5 text-blue-600" />
            Workflow Tester
          </CardTitle>
          <CardDescription>
            Test the complete Design → Refine → Place workflow end-to-end
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Test Controls */}
          <div className="flex flex-wrap gap-4 items-center">
            <Button
              onClick={() => runWorkflowTest('full')}
              disabled={isRunning}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isRunning ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Play className="h-4 w-4 mr-2" />
              )}
              Run Full Test
            </Button>
            
            <Button
              onClick={() => runWorkflowTest('ai-only')}
              disabled={isRunning}
              variant="outline"
            >
              Test AI Only
            </Button>
            
            <Button
              onClick={() => setMockMode(!mockMode)}
              variant="ghost"
              size="sm"
            >
              Mock Mode: {mockMode ? 'ON' : 'OFF'}
            </Button>

            {testResult && (
              <Button
                onClick={() => setTestResult(null)}
                variant="ghost"
                size="sm"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Clear Results
              </Button>
            )}
          </div>

          {mockMode && (
            <Alert className="border-blue-200 bg-blue-50">
              <AlertTriangle className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                Mock mode enabled - AI services will be simulated for testing
              </AlertDescription>
            </Alert>
          )}

          {/* Test Results */}
          {testResult && (
            <div className="space-y-4">
              {/* Summary */}
              <Card className="bg-slate-50">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Test Results</CardTitle>
                    <Badge className={getStatusColor(testResult.status)}>
                      {testResult.status}
                    </Badge>
                  </div>
                  <div className="text-sm text-slate-600">
                    Test ID: {testResult.test_id}
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-3">
                  {testResult.summary && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-slate-800">
                          {testResult.summary.total_steps}
                        </div>
                        <div className="text-xs text-slate-600">Total Steps</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">
                          {testResult.summary.successful_steps}
                        </div>
                        <div className="text-xs text-slate-600">Passed</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-red-600">
                          {testResult.summary.failed_steps}
                        </div>
                        <div className="text-xs text-slate-600">Failed</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-yellow-600">
                          {testResult.summary.warning_steps}
                        </div>
                        <div className="text-xs text-slate-600">Warnings</div>
                      </div>
                    </div>
                  )}

                  {testResult.total_duration && (
                    <div className="text-center text-sm text-slate-600">
                      Total Duration: {formatDuration(testResult.total_duration)}
                    </div>
                  )}

                  {testResult.summary && (
                    <Progress 
                      value={(testResult.summary.successful_steps / testResult.summary.total_steps) * 100}
                      className="h-2"
                    />
                  )}
                </CardContent>
              </Card>

              {/* Step Details */}
              <Tabs defaultValue="steps" className="w-full">
                <TabsList>
                  <TabsTrigger value="steps">Test Steps</TabsTrigger>
                  <TabsTrigger value="data">Test Data</TabsTrigger>
                  <TabsTrigger value="raw">Raw Response</TabsTrigger>
                </TabsList>
                
                <TabsContent value="steps" className="space-y-3">
                  {testResult.steps.map((step, index) => (
                    <Card key={index} className="bg-white">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(step.status)}
                            <span className="font-medium">
                              {index + 1}. {getStepTitle(step.step)}
                            </span>
                          </div>
                          <div className="text-sm text-slate-500">
                            {formatDuration(step.duration)}
                          </div>
                        </div>
                        
                        {step.error && (
                          <Alert className="border-red-200 bg-red-50 mt-2">
                            <XCircle className="h-4 w-4 text-red-600" />
                            <AlertDescription className="text-red-800 text-sm">
                              {step.error}
                            </AlertDescription>
                          </Alert>
                        )}
                        
                        {step.data && step.status === 'success' && (
                          <div className="mt-2 text-sm text-slate-600">
                            {step.step === 'ai_image_generation' && step.data.service && (
                              <span>Service: {String(step.data.service)}</span>
                            )}
                            {step.step === 'draft_creation' && step.data.title && (
                              <span>Draft created: {String(step.data.title)}</span>
                            )}
                            {step.step === 'placement_analysis' && step.data.suggested_placements && Array.isArray(step.data.suggested_placements) && (
                              <span>Suggested placements: {step.data.suggested_placements.join(', ')}</span>
                            )}
                            {step.step === 'mockup_generation' && step.data.mockups && Array.isArray(step.data.mockups) && (
                              <span>Generated {step.data.mockups.length} mockups</span>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </TabsContent>
                
                <TabsContent value="data">
                  <Card className="bg-slate-50">
                    <CardContent className="p-4">
                      <div className="space-y-4">
                        {testResult.steps.map((step, index) => (
                          step.data && (
                            <div key={index}>
                              <h4 className="font-medium text-sm mb-2">
                                {getStepTitle(step.step)} Data:
                              </h4>
                              <pre className="text-xs bg-white p-3 rounded border overflow-x-auto">
                                {JSON.stringify(step.data, null, 2)}
                              </pre>
                            </div>
                          )
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
                
                <TabsContent value="raw">
                  <Card className="bg-slate-50">
                    <CardContent className="p-4">
                      <pre className="text-xs bg-white p-4 rounded border overflow-x-auto">
                        {JSON.stringify(testResult, null, 2)}
                      </pre>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

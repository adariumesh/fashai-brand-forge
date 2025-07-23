import { useState, useEffect } from 'react'
import { User } from '@supabase/supabase-js'
import { supabase } from '@/integrations/supabase/client'
import { Header } from '@/components/layout/Header'
// PHASE 1: Testing components removed - replaced with simple placeholders
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { logger } from '@/utils/logger';
import { 
  Settings, 
  Database, 
  TestTube, 
  Server,
  AlertTriangle,
  CheckCircle,
  ExternalLink
} from "lucide-react"

interface HealthStatus {
  status: string
  services: Record<string, { status: string; message?: string }>
  summary: HealthSummary
}

interface HealthSummary {
  ai_services?: { enabled: number; preferred?: string; };
  mockup_services?: { enabled: number; };
  storage?: { configured: boolean; };
  printify?: { isValid: boolean; status: string; message: string; };
}

const DevTesting = () => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [healthStatus, setHealthStatus] = useState<HealthStatus | null>(null)
  const [healthLoading, setHealthLoading] = useState(false)

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null)
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const checkSystemHealth = async () => {
    setHealthLoading(true)
    try {
      const { data, error } = await supabase.functions.invoke('health-check')
      
      if (error) throw error
      setHealthStatus(data)
    } catch (error) {
      console.error('Health check failed:', error)
      setHealthStatus({
        status: 'unhealthy',
        services: {},
        summary: { error: error.message }
      })
    } finally {
      setHealthLoading(false)
    }
  }

  useEffect(() => {
    checkSystemHealth()
  }, [])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'bg-green-100 text-green-800 border-green-200'
      case 'degraded': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'unhealthy': return 'bg-red-100 text-red-800 border-red-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'degraded': return <AlertTriangle className="h-4 w-4 text-yellow-600" />
      case 'unhealthy': return <AlertTriangle className="h-4 w-4 text-red-600" />
      default: return <Server className="h-4 w-4 text-gray-400" />
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen marble-gradient divine-pattern flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-4 border-b-4 border-yellow-500"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen marble-gradient divine-pattern">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-slate-800 mb-4">
              Development & Testing
            </h1>
            <p className="text-xl text-slate-600">
              System diagnostics and workflow testing tools
            </p>
          </div>

          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="workflow">Workflow Tests</TabsTrigger>
              <TabsTrigger value="background-removal">BG Removal</TabsTrigger>
              <TabsTrigger value="printify-api">Printify API</TabsTrigger>
              <TabsTrigger value="services">Services</TabsTrigger>
              <TabsTrigger value="tools">Dev Tools</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              {/* System Health */}
              <Card className="bg-white/80 backdrop-blur-sm border border-slate-200">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Server className="h-5 w-5" />
                      System Health
                    </CardTitle>
                    <Button 
                      onClick={checkSystemHealth} 
                      disabled={healthLoading}
                      variant="outline"
                      size="sm"
                    >
                      Refresh
                    </Button>
                  </div>
                </CardHeader>
                
                <CardContent>
                  {healthStatus ? (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(healthStatus.status)}
                        <Badge className={getStatusColor(healthStatus.status)}>
                          {healthStatus.status.toUpperCase()}
                        </Badge>
                      </div>

                      {healthStatus.summary && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <Card className="bg-slate-50">
                            <CardContent className="p-4 text-center">
                              <div className="text-2xl font-bold text-blue-600">
                                {healthStatus.summary.ai_services?.enabled || 0}
                              </div>
                              <div className="text-sm text-slate-600">AI Services</div>
                            </CardContent>
                          </Card>
                          
                          <Card className="bg-slate-50">
                            <CardContent className="p-4 text-center">
                              <div className="text-2xl font-bold text-green-600">
                                {healthStatus.summary.mockup_services?.enabled || 0}
                              </div>
                              <div className="text-sm text-slate-600">Mockup Services</div>
                            </CardContent>
                          </Card>
                          
                          <Card className="bg-slate-50">
                            <CardContent className="p-4 text-center">
                              <div className="text-2xl font-bold text-purple-600">
                                {healthStatus.summary.storage?.configured ? '✓' : '✗'}
                              </div>
                              <div className="text-sm text-slate-600">Storage</div>
                            </CardContent>
                          </Card>
                        </div>
                      )}

                      {Object.keys(healthStatus.services).length > 0 && (
                        <div className="space-y-2">
                          <h4 className="font-medium text-slate-700">Service Status:</h4>
                          {Object.entries(healthStatus.services).map(([name, service]) => (
                            <div key={name} className="flex items-center justify-between p-2 bg-slate-50 rounded">
                              <span className="text-sm font-medium">{name.replace(/_/g, ' ')}</span>
                              <div className="flex items-center gap-2">
                                {getStatusIcon(service.status)}
                                <Badge variant="outline" className="text-xs">
                                  {service.status}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center text-slate-500">
                      Loading health status...
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card className="bg-white/80 backdrop-blur-sm border border-slate-200">
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                  <CardDescription>
                    Common development and testing tasks
                  </CardDescription>
                </CardHeader>
                
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Button 
                      variant="outline" 
                      className="h-auto p-4 flex flex-col items-start"
                      onClick={() => window.open('/functions/v1/health-check/test', '_blank')}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <TestTube className="h-4 w-4" />
                        <span className="font-medium">Run API Tests</span>
                      </div>
                      <span className="text-xs text-slate-600">Test all Edge Functions</span>
                    </Button>

                    <Button 
                      variant="outline" 
                      className="h-auto p-4 flex flex-col items-start"
                      onClick={() => window.open('/functions/v1/health-check/config', '_blank')}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Settings className="h-4 w-4" />
                        <span className="font-medium">View Config</span>
                      </div>
                      <span className="text-xs text-slate-600">System configuration</span>
                    </Button>

                    <Button 
                      variant="outline" 
                      className="h-auto p-4 flex flex-col items-start"
                      onClick={() => window.open('/functions/v1/health-check/services', '_blank')}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Database className="h-4 w-4" />
                        <span className="font-medium">Service Info</span>
                      </div>
                      <span className="text-xs text-slate-600">Detailed service status</span>
                    </Button>

                    <Button 
                      variant="outline" 
                      className="h-auto p-4 flex flex-col items-start"
                      onClick={() => window.open('https://github.com/anthropics/claude-code', '_blank')}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <ExternalLink className="h-4 w-4" />
                        <span className="font-medium">Documentation</span>
                      </div>
                      <span className="text-xs text-slate-600">Setup guides & docs</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Workflow Tests Tab */}
            <TabsContent value="workflow" className="space-y-6">
              <Card className="bg-white/80 backdrop-blur-sm border border-slate-200">
                <CardHeader>
                  <CardTitle>Workflow Testing</CardTitle>
                  <CardDescription>Testing components removed in Phase 1 cleanup</CardDescription>
                </CardHeader>
                <CardContent>
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      Advanced testing components have been removed to focus on MVP. Basic workflow testing available through manual flow testing.
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Background Removal Diagnostic Tab */}
            <TabsContent value="background-removal" className="space-y-6">
              <Card className="bg-white/80 backdrop-blur-sm border border-slate-200">
                <CardHeader>
                  <CardTitle>Background Removal</CardTitle>
                  <CardDescription>Testing available through Design page</CardDescription>
                </CardHeader>
                <CardContent>
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      Background removal testing available through the main Design workflow. Use the Design page to test AI image generation and processing.
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Printify API Diagnostic Tab */}
            <TabsContent value="printify-api" className="space-y-6">
              <Card className="bg-white/80 backdrop-blur-sm border border-slate-200">
                <CardHeader>
                  <CardTitle>Printify API</CardTitle>
                  <CardDescription>API testing available through checkout flow</CardDescription>
                </CardHeader>
                <CardContent>
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      Printify API testing available through the complete checkout workflow. Test product creation and ordering through the main user flow.
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Services Tab */}
            <TabsContent value="services" className="space-y-6">
              <Card className="bg-white/80 backdrop-blur-sm border border-slate-200">
                <CardHeader>
                  <CardTitle>Service Configuration</CardTitle>
                  <CardDescription>
                    Current service status and configuration details
                  </CardDescription>
                </CardHeader>
                
                <CardContent>
                  {healthStatus ? (
                    <div className="space-y-4">
                      <Alert className="border-blue-200 bg-blue-50">
                        <AlertTriangle className="h-4 w-4 text-blue-600" />
                        <AlertDescription className="text-blue-800">
                          Preferred AI Service: {healthStatus.summary?.ai_services?.preferred || 'None configured'}
                        </AlertDescription>
                      </Alert>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-medium text-slate-700 mb-2">AI Services</h4>
                          <div className="space-y-2">
                            {['ai_openai', 'ai_replicate', 'ai_stability'].map(service => {
                              const serviceData = healthStatus.services[service]
                              return serviceData ? (
                                <div key={service} className="flex items-center justify-between p-2 bg-slate-50 rounded">
                                  <span className="text-sm">{service.replace('ai_', '').toUpperCase()}</span>
                                  <Badge className={getStatusColor(serviceData.status)}>
                                    {serviceData.status}
                                  </Badge>
                                </div>
                              ) : null
                            })}
                          </div>
                        </div>

                        <div>
                          <h4 className="font-medium text-slate-700 mb-2">Other Services</h4>
                          <div className="space-y-2">
                            {Object.entries(healthStatus.services)
                              .filter(([name]) => !name.startsWith('ai_'))
                              .map(([name, service]) => (
                                <div key={name} className="flex items-center justify-between p-2 bg-slate-50 rounded">
                                  <span className="text-sm">{name.replace(/_/g, ' ')}</span>
                                  <Badge className={getStatusColor(service.status)}>
                                    {service.status}
                                  </Badge>
                                </div>
                              ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-slate-500">
                      Loading service information...
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Dev Tools Tab */}
            <TabsContent value="tools" className="space-y-6">
              <Card className="bg-white/80 backdrop-blur-sm border border-slate-200">
                <CardHeader>
                  <CardTitle>Development Tools</CardTitle>
                  <CardDescription>
                    Useful tools and links for development
                  </CardDescription>
                </CardHeader>
                
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Button 
                      variant="outline" 
                      onClick={() => window.open(`${window.location.origin}/library`, '_blank')}
                    >
                      Open Draft Manager
                    </Button>

                    <Button 
                      variant="outline" 
                      onClick={() => window.open(`${window.location.origin}/design`, '_blank')}
                    >
                      Test Design Flow
                    </Button>

                    <Button 
                      variant="outline" 
                      onClick={() => logger.info('Environment:', import.meta.env)}
                    >
                      Log Environment
                    </Button>

                    <Button 
                      variant="outline" 
                      onClick={() => localStorage.clear()}
                    >
                      Clear Local Storage
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}

export default DevTesting
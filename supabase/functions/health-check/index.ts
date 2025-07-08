import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { ConfigManager } from '../_shared/config.ts'
import { TestingService } from '../_shared/testing-service.ts'
import { PrintifyOrderService } from '../_shared/printify-order-service.ts'

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    const url = new URL(req.url)
    const pathSegments = url.pathname.split('/').filter(Boolean)
    const action = pathSegments[pathSegments.length - 1] || 'status'

    const config = ConfigManager.getInstance()
    const testing = new TestingService()

    switch (action) {
      case 'status':
        return await handleHealthStatus(config)
      
      case 'config':
        return await handleConfigInfo(config)
      
      case 'test':
        return await handleRunTests(testing, url.searchParams)
      
      case 'services':
        return await handleServiceInfo(config)
      
      default:
        return new Response(
          JSON.stringify({ 
            error: 'Unknown action',
            available: ['status', 'config', 'test', 'services']
          }),
          { 
            status: 400, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        )
    }

  } catch (error) {
    console.error('Health check error:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Health check failed',
        details: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

async function handleHealthStatus(config: ConfigManager) {
  const startTime = Date.now()
  
  try {
    const health = await config.healthCheck()
    const summary = config.getConfigSummary()
    
    const response = {
      status: health.status,
      timestamp: new Date().toISOString(),
      response_time_ms: Date.now() - startTime,
      environment: summary.environment,
      services: health.services,
      summary: {
        ai_services: {
          available: summary.aiServices.available.length,
          enabled: summary.aiServices.enabled.length,
          preferred: summary.aiServices.preferred
        },
        mockup_services: {
          available: summary.mockupServices.available.length,
          enabled: summary.mockupServices.enabled.length
        },
        storage: {
          configured: !!summary.storage.buckets
        },
        printify: PrintifyOrderService.validateConfiguration()
      }
    }

    const httpStatus = health.status === 'healthy' ? 200 : 
                      health.status === 'degraded' ? 200 : 503

    return new Response(
      JSON.stringify(response, null, 2),
      { 
        status: httpStatus, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ 
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString(),
        response_time_ms: Date.now() - startTime
      }),
      { 
        status: 503, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function handleConfigInfo(config: ConfigManager) {
  const summary = config.getConfigSummary()
  
  // Sanitize sensitive information
  const sanitizedSummary = {
    ...summary,
    aiServices: {
      ...summary.aiServices,
      configurations: Object.fromEntries(
        Object.entries(config.getAIServices()).map(([name, service]) => [
          name,
          {
            name: service.name,
            enabled: service.enabled,
            priority: service.priority,
            hasApiKey: !!service.apiKey,
            capabilities: service.capabilities,
            rateLimits: service.rateLimits
          }
        ])
      )
    },
    mockupServices: {
      ...summary.mockupServices,
      configurations: Object.fromEntries(
        Object.entries(config.getMockupServices()).map(([name, service]) => [
          name,
          {
            name: service.name,
            enabled: service.enabled,
            hasApiKey: !!service.apiKey,
            priority: service.priority
          }
        ])
      )
    }
  }

  return new Response(
    JSON.stringify(sanitizedSummary, null, 2),
    { 
      status: 200, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    }
  )
}

async function handleRunTests(testing: TestingService, searchParams: URLSearchParams) {
  const suite = searchParams.get('suite') || 'all'
  const format = searchParams.get('format') || 'json'
  
  try {
    let testResults

    switch (suite) {
      case 'config':
        testResults = [await testing.runConfigurationTests()]
        break
      case 'ai':
        testResults = [await testing.runAIServiceTests()]
        break
      case 'mockup':
        testResults = [await testing.runMockupServiceTests()]
        break
      case 'storage':
        testResults = [await testing.runStorageTests()]
        break
      case 'e2e':
        testResults = [await testing.runEndToEndTests()]
        break
      case 'all':
      default:
        testResults = await testing.runAllTests()
        break
    }

    if (format === 'text') {
      const report = testing.generateReport(testResults)
      return new Response(
        report,
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'text/plain' }
        }
      )
    }

    // Calculate overall status
    const totalFailed = testResults.reduce((sum, suite) => sum + suite.summary.failed, 0)
    const httpStatus = totalFailed === 0 ? 200 : 207 // 207 Multi-Status for partial failures

    return new Response(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        suite: suite,
        results: testResults,
        summary: {
          total_suites: testResults.length,
          total_tests: testResults.reduce((sum, s) => sum + s.summary.total, 0),
          total_passed: testResults.reduce((sum, s) => sum + s.summary.passed, 0),
          total_failed: testResults.reduce((sum, s) => sum + s.summary.failed, 0),
          total_warnings: testResults.reduce((sum, s) => sum + s.summary.warnings, 0),
          total_duration: testResults.reduce((sum, s) => sum + s.summary.duration, 0)
        }
      }, null, 2),
      { 
        status: httpStatus, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: 'Test execution failed',
        details: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function handleServiceInfo(config: ConfigManager) {
  const aiServices = config.getAIServices()
  const mockupServices = config.getMockupServices()
  const storageConfig = config.getStorageConfig()

  const serviceInfo = {
    ai_services: Object.fromEntries(
      Object.entries(aiServices).map(([name, service]) => [
        name,
        {
          name: service.name,
          enabled: service.enabled,
          priority: service.priority,
          status: service.enabled ? 'configured' : 'disabled',
          capabilities: service.capabilities,
          rate_limits: service.rateLimits
        }
      ])
    ),
    mockup_services: Object.fromEntries(
      Object.entries(mockupServices).map(([name, service]) => [
        name,
        {
          name: service.name,
          enabled: service.enabled,
          priority: service.priority,
          status: service.enabled ? 'configured' : 'disabled'
        }
      ])
    ),
    storage: {
      buckets: storageConfig?.buckets,
      limits: storageConfig?.limits,
      status: storageConfig ? 'configured' : 'not_configured'
    }
  }

  return new Response(
    JSON.stringify(serviceInfo, null, 2),
    { 
      status: 200, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    }
  )
}
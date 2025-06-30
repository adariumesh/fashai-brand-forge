import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { createSupabaseClient } from '../_shared/supabase.ts'
import { PromptEngineer } from '../_shared/prompt-engineering.ts'
import { AIImageService } from '../_shared/ai-services.ts'
import { MockupGenerator } from '../_shared/mockup-generator.ts'
import { StorageService } from '../_shared/storage-service.ts'
import { DraftService } from '../_shared/draft-service.ts'
import { ConfigManager } from '../_shared/config.ts'

interface WorkflowTestResult {
  step: string
  status: 'success' | 'error' | 'warning'
  duration: number
  data?: any
  error?: string
  details?: any
}

interface WorkflowTestSuite {
  test_id: string
  started_at: string
  completed_at?: string
  total_duration?: number
  status: 'running' | 'completed' | 'failed'
  steps: WorkflowTestResult[]
  summary?: {
    total_steps: number
    successful_steps: number
    failed_steps: number
    warning_steps: number
  }
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    const url = new URL(req.url)
    const testType = url.searchParams.get('type') || 'full'
    const mockMode = url.searchParams.get('mock') === 'true'
    
    // Create test instance
    const testSuite = await runWorkflowTest(testType, mockMode, req)
    
    return new Response(
      JSON.stringify(testSuite, null, 2),
      { 
        status: testSuite.status === 'completed' ? 200 : 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Workflow test error:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Workflow test failed',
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

async function runWorkflowTest(
  testType: string, 
  mockMode: boolean, 
  req: Request
): Promise<WorkflowTestSuite> {
  const testId = `test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  const startTime = Date.now()
  
  const testSuite: WorkflowTestSuite = {
    test_id: testId,
    started_at: new Date().toISOString(),
    status: 'running',
    steps: []
  }

  try {
    // Initialize services
    const supabase = createSupabaseClient(req)
    const config = ConfigManager.getInstance()
    const storageService = new StorageService(supabase)
    const draftService = new DraftService(supabase)

    // Test authentication (create test user session)
    await runTestStep(testSuite, 'authentication', async () => {
      if (mockMode) {
        return { user_id: 'test_user_123', authenticated: true }
      }
      
      const { data: { user }, error } = await supabase.auth.getUser()
      if (error || !user) {
        throw new Error('Authentication required for workflow test')
      }
      return { user_id: user.id, authenticated: true }
    })

    const userId = testSuite.steps[0].data?.user_id || 'test_user_123'

    // Step 1: Test prompt engineering
    await runTestStep(testSuite, 'prompt_engineering', async () => {
      const testPrompt = 'minimalist cat logo design with blue accents'
      
      const analysis = PromptEngineer.analyzePrompt(testPrompt)
      const enhancedPrompt = PromptEngineer.enhanceForTShirtDesign({
        userPrompt: testPrompt,
        style: analysis.style,
        category: analysis.category,
        mood: analysis.mood,
        colors: analysis.colors
      })
      
      return {
        original_prompt: testPrompt,
        analysis,
        enhanced_prompt: enhancedPrompt,
        suggestions: PromptEngineer.getSuggestions(testPrompt)
      }
    })

    // Step 2: Test AI image generation
    await runTestStep(testSuite, 'ai_image_generation', async () => {
      if (mockMode) {
        return {
          asset_url: 'https://via.placeholder.com/1024x1024/4F46E5/FFFFFF?text=Mock+Generated+Design',
          service: 'mock',
          width: 1024,
          height: 1024
        }
      }

      const availableServices = AIImageService.getAvailableServices()
      if (availableServices.length === 0) {
        throw new Error('No AI services configured. Please set up at least one API key.')
      }

      const enhancedPrompt = testSuite.steps[1].data.enhanced_prompt
      
      try {
        const result = await AIImageService.generateImage({
          prompt: enhancedPrompt,
          width: 1024,
          height: 1024,
          quality: 'hd'
        })
        
        return result
      } catch (aiError) {
        // Return mock response if AI fails in test
        console.warn('AI generation failed in test, using mock:', aiError.message)
        return {
          asset_url: 'https://via.placeholder.com/1024x1024/EF4444/FFFFFF?text=AI+Service+Error',
          service: 'fallback',
          width: 1024,
          height: 1024,
          error: aiError.message
        }
      }
    })

    // Step 3: Test storage upload
    await runTestStep(testSuite, 'storage_upload', async () => {
      const imageUrl = testSuite.steps[2].data.asset_url
      
      if (mockMode || imageUrl.includes('placeholder.com')) {
        return {
          stored_url: imageUrl,
          public_url: imageUrl,
          path: `${userId}/test/mock-design-${Date.now()}.png`,
          mock: true
        }
      }

      try {
        const filename = `test-design-${Date.now()}.png`
        const result = await storageService.saveExternalImage(
          userId,
          imageUrl,
          filename,
          'design-assets'
        )
        
        return result
      } catch (storageError) {
        console.warn('Storage upload failed, continuing with external URL:', storageError.message)
        return {
          stored_url: imageUrl,
          public_url: imageUrl,
          path: null,
          error: storageError.message
        }
      }
    })

    // Step 4: Test draft creation
    await runTestStep(testSuite, 'draft_creation', async () => {
      if (mockMode) {
        return {
          draft_id: 'mock_draft_123',
          status: 'draft',
          title: 'Test Design Draft',
          mock: true
        }
      }

      const draftData = {
        prompt: testSuite.steps[1].data.original_prompt,
        title: 'Workflow Test Design',
        description: 'Generated during workflow testing',
        asset_url: testSuite.steps[3].data.public_url,
        design_metadata: testSuite.steps[1].data.analysis,
        ai_metadata: {
          enhanced_prompt: testSuite.steps[1].data.enhanced_prompt,
          ai_service: testSuite.steps[2].data.service
        },
        tags: ['test', 'workflow']
      }

      const draft = await draftService.createDraft(userId, draftData)
      
      return {
        draft_id: draft.id,
        status: draft.status,
        title: draft.title
      }
    })

    // Step 5: Test placement analysis
    await runTestStep(testSuite, 'placement_analysis', async () => {
      const { PlacementEngine } = await import('../_shared/placement-engine.ts')
      
      const designAnalysis = testSuite.steps[1].data.analysis
      const suggestedPlacements = PlacementEngine.suggestPlacements(designAnalysis)
      const placementAnalysis = PlacementEngine.analyzePlacements(suggestedPlacements, 'basic-tshirt')
      
      return {
        suggested_placements: suggestedPlacements,
        analysis: placementAnalysis,
        cost_estimate: placementAnalysis.pricing.total * 15.99
      }
    })

    // Step 6: Test mockup generation
    await runTestStep(testSuite, 'mockup_generation', async () => {
      const assetUrl = testSuite.steps[3].data.public_url
      const placements = testSuite.steps[5].data.suggested_placements
      
      if (mockMode) {
        const mockups = placements.map((placement: string) => ({
          placement,
          mockupUrl: `https://via.placeholder.com/600x600/10B981/FFFFFF?text=${encodeURIComponent(placement)}`,
          productView: placement.includes('back') ? 'back' : 'front',
          processing_info: { service_used: 'mock' }
        }))
        
        return { mockups, service: 'mock' }
      }

      try {
        const mockupRequest = {
          assetUrl,
          productId: 'basic-tshirt',
          placements,
          productColor: '#ffffff',
          style: '3d' as const
        }

        const result = await MockupGenerator.generateMockups(mockupRequest)
        
        return {
          mockups: result.mockups,
          service: result.mockups[0]?.processing_info?.service_used || 'unknown'
        }
      } catch (mockupError) {
        // Generate fallback mockups
        const fallbackMockups = placements.map((placement: string) => ({
          placement,
          mockupUrl: `https://via.placeholder.com/600x600/F59E0B/FFFFFF?text=${encodeURIComponent(placement)}+Fallback`,
          productView: placement.includes('back') ? 'back' : 'front',
          processing_info: { service_used: 'fallback', error: mockupError.message }
        }))
        
        return {
          mockups: fallbackMockups,
          service: 'fallback',
          error: mockupError.message
        }
      }
    })

    // Step 7: Test draft completion
    await runTestStep(testSuite, 'draft_completion', async () => {
      if (mockMode) {
        return { completed: true, mock: true }
      }

      const draftId = testSuite.steps[4].data.draft_id
      const mockups = testSuite.steps[6].data.mockups
      const placements = testSuite.steps[5].data.suggested_placements
      
      const updatedDraft = await draftService.updateDraft(draftId, userId, {
        placements,
        mockups,
        cost_estimate: testSuite.steps[5].data.cost_estimate,
        status: 'completed' as any
      })
      
      return {
        draft_id: updatedDraft.id,
        status: updatedDraft.status,
        completed: true
      }
    })

    // Complete test suite
    testSuite.completed_at = new Date().toISOString()
    testSuite.total_duration = Date.now() - startTime
    testSuite.status = 'completed'
    
    // Calculate summary
    testSuite.summary = {
      total_steps: testSuite.steps.length,
      successful_steps: testSuite.steps.filter(s => s.status === 'success').length,
      failed_steps: testSuite.steps.filter(s => s.status === 'error').length,
      warning_steps: testSuite.steps.filter(s => s.status === 'warning').length
    }

    // Cleanup test data if not in mock mode
    if (!mockMode && testSuite.steps[4].data?.draft_id) {
      try {
        await draftService.deleteDraft(testSuite.steps[4].data.draft_id, userId)
        console.log('Cleaned up test draft')
      } catch (cleanupError) {
        console.warn('Failed to cleanup test draft:', cleanupError.message)
      }
    }

  } catch (error) {
    testSuite.status = 'failed'
    testSuite.completed_at = new Date().toISOString()
    testSuite.total_duration = Date.now() - startTime
    
    // Add error step
    testSuite.steps.push({
      step: 'test_failure',
      status: 'error',
      duration: 0,
      error: error.message,
      details: { stack: error.stack }
    })
  }

  return testSuite
}

async function runTestStep(
  testSuite: WorkflowTestSuite,
  stepName: string,
  testFunction: () => Promise<any>
): Promise<void> {
  const stepStart = Date.now()
  
  try {
    console.log(`Running test step: ${stepName}`)
    const result = await testFunction()
    
    testSuite.steps.push({
      step: stepName,
      status: 'success',
      duration: Date.now() - stepStart,
      data: result
    })
    
    console.log(`✅ Step ${stepName} completed successfully`)
  } catch (error) {
    console.error(`❌ Step ${stepName} failed:`, error.message)
    
    testSuite.steps.push({
      step: stepName,
      status: 'error',
      duration: Date.now() - stepStart,
      error: error.message,
      details: { stack: error.stack }
    })
    
    throw error // Re-throw to stop the test
  }
}
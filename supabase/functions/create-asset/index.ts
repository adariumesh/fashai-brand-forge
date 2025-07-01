import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { createSupabaseClient } from '../_shared/supabase.ts'
import { PromptEngineer, DesignPromptConfig } from '../_shared/prompt-engineering.ts'
import { AIImageService } from '../_shared/ai-services.ts'
import { StorageService } from '../_shared/storage-service.ts'
import { DraftService } from '../_shared/draft-service.ts'
import { BackgroundRemovalService } from '../_shared/background-removal.ts'

interface CreateAssetRequest {
  prompt: string
  style?: DesignPromptConfig['style']
  category?: DesignPromptConfig['category']
  colors?: string[]
  mood?: DesignPromptConfig['mood']
  userId?: string
  saveAsDraft?: boolean
  draftId?: string
  title?: string
  description?: string
  removeBackground?: boolean // POD-ready transparent background
  mock?: boolean // For testing without consuming API credits
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    // Get auth user
    const supabase = createSupabaseClient(req)
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Authentication required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const requestBody: CreateAssetRequest = await req.json()
    const { 
      prompt, 
      style, 
      category, 
      colors, 
      mood, 
      saveAsDraft = true,
      draftId,
      title,
      description,
      removeBackground = true, // Default to true for POD
      mock = false
    } = requestBody

    // Initialize services
    const storageService = new StorageService(supabase)
    const draftService = new DraftService(supabase)

    if (!prompt || prompt.trim().length === 0) {
      return new Response(
        JSON.stringify({ 
          error: 'Prompt is required and cannot be empty',
          suggestions: ['Please provide a description of your desired t-shirt design']
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Analyze the prompt and get suggestions
    const promptAnalysis = PromptEngineer.analyzePrompt(prompt)
    const designSuggestions = PromptEngineer.getSuggestions(prompt)

    // Create enhanced prompt configuration
    const promptConfig: DesignPromptConfig = {
      userPrompt: prompt,
      style: style || promptAnalysis.style,
      category: category || promptAnalysis.category,
      colors: colors || promptAnalysis.colors,
      mood: mood || promptAnalysis.mood
    }

    // Generate the enhanced prompt
    const enhancedPrompt = PromptEngineer.enhanceForTShirtDesign(promptConfig)

    console.log('Original prompt:', prompt)
    console.log('Enhanced prompt:', enhancedPrompt)
    console.log('Design analysis:', promptAnalysis)

    // Check available AI services
    const availableServices = AIImageService.getAvailableServices()
    console.log('Available AI services:', availableServices)

    let asset_url: string
    let aiResponse: any = null
    let storedAssetUrl: string | null = null

    if (mock) {
      // Mock mode - return placeholder without consuming API credits
      asset_url = `https://via.placeholder.com/1024x1024/4F46E5/FFFFFF?text=${encodeURIComponent(prompt.slice(0, 20))}`
      aiResponse = {
        service: 'mock',
        mock: true,
        background_removal: removeBackground ? { service: 'mock', cost: 0 } : null
      }
    } else if (availableServices.length > 0) {
      try {
        // Generate image with AI service using enhanced prompt and negative prompt
        const negativePrompt = PromptEngineer.generateNegativePrompt()
        const aiResult = await AIImageService.generateImage({
          prompt: enhancedPrompt,
          negativePrompt: negativePrompt,
          width: 1024,
          height: 1280, // Rectangular for t-shirt alignment
          quality: 'hd'
        })

        asset_url = aiResult.url
        
        // Remove background for POD if requested
        let backgroundRemovalResponse: any = null
        if (removeBackground && !mock) {
          try {
            console.log('Removing background for POD compliance...')
            const backgroundRemovalResult = await BackgroundRemovalService.removeBackground({
              imageUrl: aiResult.url,
              format: 'png',
              size: 'full'
            })
            
            asset_url = backgroundRemovalResult.processedImageUrl
            backgroundRemovalResponse = {
              service: backgroundRemovalResult.service,
              processingTime: backgroundRemovalResult.processingTime,
              cost: backgroundRemovalResult.cost,
              originalSize: backgroundRemovalResult.originalSize,
              processedSize: backgroundRemovalResult.processedSize
            }
            
            console.log(`✅ Background removed with ${backgroundRemovalResult.service} (${backgroundRemovalResult.processingTime}ms)`)
            console.log('Background removal result URL:', backgroundRemovalResult.processedImageUrl)
          } catch (bgError) {
            console.warn('Background removal failed:', bgError.message)
            // Continue with original image if background removal fails
            backgroundRemovalResponse = { 
              error: bgError.message, 
              fallback: true,
              available_services: BackgroundRemovalService.getAvailableServices()
            }
          }
        }
        
        // Save the processed image to Supabase Storage
        try {
          const filename = `design-${Date.now()}.png`
          const uploadResult = await storageService.saveExternalImage(
            user.id,
            aiResult.url,
            filename,
            'design-assets'
          )
          storedAssetUrl = uploadResult.publicUrl
          console.log('Image saved to storage:', uploadResult.path)
        } catch (storageError) {
          console.warn('Failed to save image to storage:', storageError.message)
          // Continue with external URL if storage fails
        }

        aiResponse = {
          service: aiResult.service,
          requestId: aiResult.requestId,
          dimensions: { width: aiResult.width, height: aiResult.height },
          stored_url: storedAssetUrl,
          background_removal: backgroundRemovalResponse
        }
        
        console.log('AI image generated successfully:', aiResult.service)
      } catch (aiError) {
        console.error('AI service failed:', aiError.message)
        // Fallback to placeholder
        asset_url = `https://via.placeholder.com/1024x1024/cccccc/333333?text=Design+Generated`
        aiResponse = { 
          error: aiError.message, 
          fallback: true,
          available_services: availableServices
        }
      }
    } else {
      // No AI services configured, use placeholder
      asset_url = `https://via.placeholder.com/1024x1024/cccccc/333333?text=Configure+AI+Service`
      aiResponse = { 
        warning: 'No AI services configured. Please set API keys in environment variables.',
        available_services: []
      }
    }

    // Use stored URL if available, otherwise use original
    const finalAssetUrl = storedAssetUrl || asset_url

    // Handle draft saving
    let draftData: any = null
    if (saveAsDraft) {
      try {
        const draftPayload = {
          prompt,
          title: title || PromptEngineer.generateTitle(prompt),
          description,
          asset_url: finalAssetUrl,
          design_metadata: promptConfig,
          ai_metadata: {
            ...aiResponse,
            enhanced_prompt: enhancedPrompt,
            original_prompt: prompt,
            prompt_analysis: promptAnalysis
          },
          tags: promptAnalysis.colors || []
        }

        if (draftId) {
          // Update existing draft
          draftData = await draftService.autoSaveDraft(draftId, user.id, draftPayload)
          console.log('Draft updated:', draftId)
        } else {
          // Create new draft
          draftData = await draftService.createDraft(user.id, draftPayload)
          console.log('Draft created:', draftData.id)
        }
      } catch (draftError) {
        console.warn('Failed to save draft:', draftError.message)
        // Continue without draft saving
      }
    }

    const response = {
      asset_url: finalAssetUrl,
      original_prompt: prompt,
      enhanced_prompt: enhancedPrompt,
      design_analysis: {
        detected_style: promptAnalysis.style,
        detected_category: promptAnalysis.category,
        detected_mood: promptAnalysis.mood,
        detected_colors: promptAnalysis.colors || [],
        suggestions: designSuggestions
      },
      applied_config: promptConfig,
      ai_service: aiResponse,
      draft_info: draftData ? {
        id: draftData.id,
        status: draftData.status,
        title: draftData.title,
        auto_saved: true
      } : null,
      storage_info: {
        stored: !!storedAssetUrl,
        public_url: storedAssetUrl,
        fallback_url: asset_url
      },
      status: 'success',
      message: 'Design generated with enhanced prompt engineering and auto-saved as draft'
    }

    // Log for debugging
    console.log('Asset creation response:', response)

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error in create-asset function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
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
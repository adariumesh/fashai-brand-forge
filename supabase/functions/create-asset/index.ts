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

    // Add prompt engineering modifiers for transparent background optimization
    const tshirtOptimizedPrompt = `${prompt}, vector graphic, high detail, transparent background, t-shirt design, clean edges, professional quality`
    
    // Generate the enhanced prompt
    const enhancedPrompt = PromptEngineer.enhanceForTShirtDesign(promptConfig)

    console.log('📝 PROMPT ENGINEERING:')
    console.log('Original prompt:', prompt)
    console.log('T-shirt optimized:', tshirtOptimizedPrompt)
    console.log('Enhanced prompt:', enhancedPrompt)
    console.log('Design analysis:', promptAnalysis)

    // Check available AI services
    const availableServices = AIImageService.getAvailableServices()
    console.log('Available AI services:', availableServices)

    let asset_url: string
    let aiResponse: Record<string, unknown> | null = null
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
        console.log('🤖 AI IMAGE GENERATION:')
        console.log('Final prompt sent to AI:', enhancedPrompt)
        console.log('Negative prompt:', negativePrompt)
        console.log('Dimensions: 1024x1280 (rectangular for t-shirt)')
        
        const aiResult = await AIImageService.generateImage({
          prompt: enhancedPrompt,
          negativePrompt: negativePrompt,
          width: 1024,
          height: 1280, // Rectangular for t-shirt alignment
          quality: 'hd'
        })

        console.log('✅ AI Response:', {
          url: aiResult.url,
          service: aiResult.service,
          requestId: aiResult.requestId,
          dimensions: { width: aiResult.width, height: aiResult.height }
        })

        asset_url = aiResult.url
        
        // Remove background for POD if requested
        let backgroundRemovalResponse: Record<string, unknown> | null = null
        if (removeBackground && !mock) {
          try {
            console.log('🎨 BACKGROUND REMOVAL:')
            console.log('Input image URL:', aiResult.url)
            console.log('Target format: PNG, size: full')
            
            const backgroundRemovalResult = await BackgroundRemovalService.removeBackground({
              imageUrl: aiResult.url,
              format: 'png',
              size: 'full'
            })
            
            console.log('✅ Background removal successful:', {
              service: backgroundRemovalResult.service,
              processingTime: backgroundRemovalResult.processingTime,
              cost: backgroundRemovalResult.cost,
              originalSize: backgroundRemovalResult.originalSize,
              processedSize: backgroundRemovalResult.processedSize,
              outputUrl: backgroundRemovalResult.processedImageUrl
            })
            
            asset_url = backgroundRemovalResult.processedImageUrl
            backgroundRemovalResponse = {
              service: backgroundRemovalResult.service,
              processingTime: backgroundRemovalResult.processingTime,
              cost: backgroundRemovalResult.cost,
              originalSize: backgroundRemovalResult.originalSize,
              processedSize: backgroundRemovalResult.processedSize
            }
            
          } catch (bgError) {
            console.error('❌ Background removal failed:', {
              error: bgError.message,
              stack: bgError.stack,
              availableServices: BackgroundRemovalService.getAvailableServices(),
              inputUrl: aiResult.url
            })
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
          console.log('💾 STORAGE UPLOAD:')
          console.log('Uploading to Supabase Storage:', filename)
          console.log('Source URL:', asset_url)
          
          const uploadResult = await storageService.saveExternalImage(
            user.id,
            asset_url, // Use final processed image URL (with background removed if applicable)
            filename,
            'design-assets'
          )
          storedAssetUrl = uploadResult.publicUrl
          console.log('✅ Storage upload successful:', {
            path: uploadResult.path,
            publicUrl: uploadResult.publicUrl
          })
        } catch (storageError) {
          console.error('❌ Storage upload failed:', {
            error: storageError.message,
            stack: storageError.stack,
            filename: `design-${Date.now()}.png`,
            sourceUrl: asset_url
          })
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
    let draftData: Record<string, unknown> | null = null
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
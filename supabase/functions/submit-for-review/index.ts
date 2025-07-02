import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { createSupabaseClient } from '../_shared/supabase.ts'

interface SubmitForReviewRequest {
  design_id: string
  publication_metadata?: {
    title?: string
    description?: string
    tags?: string[]
    category?: string
    target_audience?: string
    pricing_tier?: 'standard' | 'premium' | 'exclusive'
  }
}

interface SubmitForReviewResponse {
  publication_id: string
  status: string
  design_id: string
  submitted_at: string
  estimated_review_time: string
  next_steps: string[]
  message: string
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    // Get authenticated user
    const supabase = createSupabaseClient(req)
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ 
          error: 'Authentication required',
          message: 'Please log in to submit designs for review'
        }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const requestBody: SubmitForReviewRequest = await req.json()
    const { design_id, publication_metadata = {} } = requestBody

    console.log('📝 SUBMIT FOR REVIEW REQUEST:')
    console.log('User ID:', user.id)
    console.log('Design ID:', design_id)
    console.log('Publication metadata:', publication_metadata)

    // Validate required fields
    if (!design_id) {
      return new Response(
        JSON.stringify({ 
          error: 'design_id is required',
          message: 'Please provide a valid design ID'
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Verify the design exists and belongs to the user
    const { data: design, error: designError } = await supabase
      .from('designs')
      .select('id, prompt, asset_url, created_at')
      .eq('id', design_id)
      .eq('user_id', user.id)
      .single()

    if (designError || !design) {
      console.error('❌ Design verification failed:', designError)
      return new Response(
        JSON.stringify({ 
          error: 'Design not found',
          message: 'The specified design does not exist or does not belong to you',
          design_id
        }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    console.log('✅ Design verified:', design)

    // Check if design is already submitted for review
    const { data: existingPublication, error: existingError } = await supabase
      .from('publications')
      .select('id, status, created_at')
      .eq('design_id', design_id)
      .single()

    if (existingPublication && !existingError) {
      console.log('📋 Existing publication found:', existingPublication)
      
      return new Response(
        JSON.stringify({ 
          error: 'Already submitted',
          message: `This design has already been submitted for review with status: ${existingPublication.status}`,
          publication_id: existingPublication.id,
          current_status: existingPublication.status,
          submitted_at: existingPublication.created_at
        }),
        { 
          status: 409, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Create publication record
    const publicationData = {
      design_id: design_id,
      user_id: user.id,
      status: 'pending_review',
      publication_metadata: {
        ...publication_metadata,
        original_prompt: design.prompt,
        asset_url: design.asset_url,
        submitted_version: '1.0',
        submission_source: 'place_page'
      }
    }

    console.log('💾 Creating publication record:', publicationData)

    const { data: publication, error: publicationError } = await supabase
      .from('publications')
      .insert(publicationData)
      .select('id, status, created_at')
      .single()

    if (publicationError || !publication) {
      console.error('❌ Publication creation failed:', publicationError)
      return new Response(
        JSON.stringify({ 
          error: 'Submission failed',
          message: 'Failed to submit design for review. Please try again.',
          details: publicationError?.message
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    console.log('✅ Publication created successfully:', publication)

    // Prepare response
    const response: SubmitForReviewResponse = {
      publication_id: publication.id,
      status: publication.status,
      design_id: design_id,
      submitted_at: publication.created_at,
      estimated_review_time: '24-48 hours',
      next_steps: [
        'Your design has been queued for review',
        'Our team will evaluate the design quality and appropriateness',
        'You will receive an email notification when review is complete',
        'Approved designs will be published to the marketplace automatically'
      ],
      message: 'Design successfully submitted for publication review!'
    }

    console.log('📤 Sending response:', response)

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('💥 Error in submit-for-review function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        message: 'An unexpected error occurred while submitting for review',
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
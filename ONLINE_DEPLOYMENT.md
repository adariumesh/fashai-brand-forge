# 🌐 Online Deployment Guide - No CLI Required!

## ✅ **All Files Ready for Online Deployment**

The shared utilities (`cors.ts`, `supabase.ts`) and Edge Functions are complete and ready to deploy through the Supabase Dashboard.

## 🚀 **Step-by-Step Online Deployment**

### **Step 1: Deploy Database Migration (5 minutes)**

1. **Open Supabase SQL Editor**: 
   - Go to: https://supabase.com/dashboard/project/nfqvhexieeqbrounrswl/sql

2. **Copy & Paste this SQL**:
```sql
-- Create publications table for design review system
-- This table manages which designs are submitted for publication approval

CREATE TABLE IF NOT EXISTS publications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- References
  design_id UUID REFERENCES designs(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Review status
  status TEXT DEFAULT 'pending_review' NOT NULL CHECK (
    status IN ('pending_review', 'approved', 'rejected', 'requires_changes')
  ),
  
  -- Review information
  reviewer_notes TEXT,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  
  -- Publication metadata
  publication_metadata JSONB DEFAULT '{}' NOT NULL,
  
  -- Ensure one publication per design
  UNIQUE(design_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_publications_design_id ON publications(design_id);
CREATE INDEX IF NOT EXISTS idx_publications_user_id ON publications(user_id);
CREATE INDEX IF NOT EXISTS idx_publications_status ON publications(status);
CREATE INDEX IF NOT EXISTS idx_publications_created_at ON publications(created_at);

-- Row Level Security (RLS)
ALTER TABLE publications ENABLE ROW LEVEL SECURITY;

-- Users can only see their own submissions
CREATE POLICY "Users can view own publications" ON publications
  FOR SELECT USING (auth.uid() = user_id);

-- Users can only create publications for their own designs
CREATE POLICY "Users can create own publications" ON publications
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND 
    EXISTS (
      SELECT 1 FROM designs 
      WHERE designs.id = design_id AND designs.user_id = auth.uid()
    )
  );

-- Users can update their own publications (only if pending_review)
CREATE POLICY "Users can update pending publications" ON publications
  FOR UPDATE USING (
    auth.uid() = user_id AND status = 'pending_review'
  ) WITH CHECK (
    auth.uid() = user_id AND status = 'pending_review'
  );

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_publications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER publications_updated_at
  BEFORE UPDATE ON publications
  FOR EACH ROW
  EXECUTE FUNCTION update_publications_updated_at();
```

3. **Click "RUN"** - You should see "Success. No rows returned"

### **Step 2: Deploy Edge Function (10 minutes)**

1. **Open Edge Functions**: 
   - Go to: https://supabase.com/dashboard/project/nfqvhexieeqbrounrswl/functions

2. **Create New Function**:
   - Click **"New Function"**
   - **Name**: `submit-for-review`
   - **Template**: Leave as default

3. **Replace the function code** with:
```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// CORS Headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Max-Age': '86400',
}

function handleCors(req: Request) {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  return null
}

function createSupabaseClient(req: Request) {
  return createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    {
      global: {
        headers: { Authorization: req.headers.get('Authorization')! },
      },
    }
  )
}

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
```

4. **Click "Deploy Function"**

### **Step 3: Configure Environment Variables (5 minutes)**

1. **Go to Project Settings**:
   - https://supabase.com/dashboard/project/nfqvhexieeqbrounrswl/settings/functions

2. **Add Environment Variables**:
   ```
   DENO_ENV=production
   DEBUG=false
   OPENAI_API_KEY=sk-your_openai_api_key_here
   ```

3. **Get API Keys**:
   - **OpenAI**: https://platform.openai.com/api-keys
   - **Replicate** (optional): https://replicate.com/account/api-tokens
   - **Stability AI** (optional): https://platform.stability.ai/account/keys

### **Step 4: Test Deployment (2 minutes)**

1. **Test Health Check**:
   ```bash
   curl https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/health-check
   ```

2. **Test New Function** (requires authentication):
   ```bash
   curl -X POST "https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/submit-for-review" \
     -H "Authorization: Bearer YOUR_JWT_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"design_id": "test-design-id"}'
   ```

### **Step 5: Deploy Frontend (5 minutes)**

#### **Option A: Vercel (Recommended)**
1. Go to [vercel.com](https://vercel.com)
2. **Import Git Repository** → Connect your GitHub
3. **Deploy** → Automatic build and deployment

#### **Option B: Netlify Drop**
1. Run `npm run build` locally
2. Go to [netlify.com](https://netlify.com)
3. **Drag & drop** the `dist/` folder

#### **Option C: GitHub Pages**
1. In your GitHub repo → **Settings** → **Pages**
2. **Source**: Deploy from a branch
3. **Branch**: main → `/dist` folder

## ✅ **Deployment Verification Checklist**

- [ ] Database migration applied (publications table exists)
- [ ] Edge Function deployed (submit-for-review responds)
- [ ] Environment variables configured
- [ ] Frontend deployed and accessible
- [ ] API keys working
- [ ] Complete workflow tested

## 🎉 **You're Live!**

Once all steps are complete, your Promptheos platform is fully deployed and ready for users!

**Admin Dashboard**: `https://your-domain.com/admin`
**User App**: `https://your-domain.com/design`

---

**Total Time**: ~30 minutes for complete online deployment! 🚀
-- Extend designs table to support drafts and enhanced metadata
ALTER TABLE public.designs 
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'completed', 'archived')),
ADD COLUMN IF NOT EXISTS title TEXT,
ADD COLUMN IF NOT EXISTS description TEXT,
ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS design_metadata JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS ai_metadata JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS cost_estimate DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS published_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS last_viewed_at TIMESTAMP WITH TIME ZONE DEFAULT now();

-- Add version control for designs
CREATE TABLE IF NOT EXISTS public.design_versions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  design_id UUID NOT NULL REFERENCES public.designs(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 1,
  prompt TEXT NOT NULL,
  asset_url TEXT NOT NULL,
  placements TEXT[] NOT NULL DEFAULT '{}',
  mockups JSONB DEFAULT '[]',
  design_metadata JSONB DEFAULT '{}',
  ai_metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(design_id, version_number)
);

-- Enable RLS on design_versions
ALTER TABLE public.design_versions ENABLE ROW LEVEL SECURITY;

-- RLS policies for design_versions
CREATE POLICY "Users can view their own design versions" 
  ON public.design_versions 
  FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM public.designs 
      WHERE designs.id = design_versions.design_id 
      AND designs.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create versions for their own designs" 
  ON public.design_versions 
  FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.designs 
      WHERE designs.id = design_versions.design_id 
      AND designs.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own design versions" 
  ON public.design_versions 
  FOR UPDATE 
  USING (
    EXISTS (
      SELECT 1 FROM public.designs 
      WHERE designs.id = design_versions.design_id 
      AND designs.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their own design versions" 
  ON public.design_versions 
  FOR DELETE 
  USING (
    EXISTS (
      SELECT 1 FROM public.designs 
      WHERE designs.id = design_versions.design_id 
      AND designs.user_id = auth.uid()
    )
  );

-- Create table for user preferences and settings
CREATE TABLE IF NOT EXISTS public.user_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  default_product_id TEXT DEFAULT 'basic-tshirt',
  preferred_placements TEXT[] DEFAULT ARRAY['front-center'],
  auto_save_drafts BOOLEAN DEFAULT true,
  auto_save_interval INTEGER DEFAULT 30, -- seconds
  notification_preferences JSONB DEFAULT '{"email": true, "in_app": true}',
  design_preferences JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on user_preferences
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- RLS policies for user_preferences
CREATE POLICY "Users can view their own preferences" 
  ON public.user_preferences 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own preferences" 
  ON public.user_preferences 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own preferences" 
  ON public.user_preferences 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own preferences" 
  ON public.user_preferences 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Function to auto-create user preferences on signup
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.user_preferences (user_id)
  VALUES (new.id);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create user preferences when user signs up
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
DROP TRIGGER IF EXISTS update_designs_updated_at ON public.designs;
CREATE TRIGGER update_designs_updated_at BEFORE UPDATE ON public.designs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_preferences_updated_at ON public.user_preferences;
CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON public.user_preferences FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_designs_status_user_id ON public.designs(status, user_id);
CREATE INDEX IF NOT EXISTS idx_designs_tags ON public.designs USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_designs_last_viewed_at ON public.designs(last_viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_design_versions_design_id ON public.design_versions(design_id);
CREATE INDEX IF NOT EXISTS idx_design_versions_created_at ON public.design_versions(created_at DESC);

-- Create a view for latest design versions
CREATE OR REPLACE VIEW public.latest_design_versions AS
SELECT DISTINCT ON (design_id) 
  dv.*,
  d.user_id,
  d.status,
  d.title,
  d.description,
  d.tags,
  d.cost_estimate,
  d.published_at,
  d.last_viewed_at
FROM public.design_versions dv
JOIN public.designs d ON d.id = dv.design_id
ORDER BY design_id, version_number DESC;
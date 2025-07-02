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

-- Insert some example data for testing (optional, remove in production)
-- This will only work if you have existing designs and users
/*
INSERT INTO publications (design_id, user_id, status, reviewer_notes) 
SELECT 
  designs.id,
  designs.user_id,
  'pending_review',
  'Automatically created for testing'
FROM designs 
WHERE EXISTS (SELECT 1 FROM auth.users WHERE auth.users.id = designs.user_id)
LIMIT 3
ON CONFLICT (design_id) DO NOTHING;
*/
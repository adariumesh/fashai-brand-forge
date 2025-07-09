
-- Create assets table for generic asset management
CREATE TABLE IF NOT EXISTS assets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- Asset details
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('image', 'svg', 'font', 'color', 'brand_logo', 'other')),
  category TEXT,
  tags TEXT[] DEFAULT '{}',
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  size INTEGER, -- in bytes
  dimensions JSONB, -- {width: N, height: N}
  
  -- Ownership and visibility
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  brand_id UUID, -- Optional: for brand-specific assets
  is_public BOOLEAN DEFAULT FALSE,
  
  -- Usage and analytics
  usage_count INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}', -- Additional custom metadata
  
  -- Status
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'deleted'))
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_assets_user_id ON assets(user_id);
CREATE INDEX IF NOT EXISTS idx_assets_type ON assets(type);
CREATE INDEX IF NOT EXISTS idx_assets_category ON assets(category);
CREATE INDEX IF NOT EXISTS idx_assets_tags ON assets USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_assets_is_public ON assets(is_public);
CREATE INDEX IF NOT EXISTS idx_assets_created_at ON assets(created_at DESC);

-- Row Level Security (RLS)
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Public assets are viewable by everyone" ON assets
  FOR SELECT USING (is_public = TRUE);

CREATE POLICY "Users can view their own assets" ON assets
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own assets" ON assets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own assets" ON assets
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own assets" ON assets
  FOR DELETE USING (auth.uid() = user_id);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_assets_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER assets_updated_at
  BEFORE UPDATE ON assets
  FOR EACH ROW
  EXECUTE FUNCTION update_assets_updated_at();

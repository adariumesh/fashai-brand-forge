-- Add social sharing and analytics tables
-- This migration adds support for tracking social shares and viral growth

-- Create social_shares table
CREATE TABLE IF NOT EXISTS social_shares (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- References
  design_id UUID REFERENCES designs(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Share details
  platform TEXT NOT NULL CHECK (
    platform IN ('twitter', 'facebook', 'instagram', 'linkedin', 'pinterest', 'clipboard', 'email', 'whatsapp', 'telegram', 'other')
  ),
  share_type TEXT NOT NULL CHECK (
    share_type IN ('design', 'mockup', 'process', 'story')
  ),
  share_data JSONB DEFAULT '{}' NOT NULL,
  
  -- Tracking
  ip_address INET,
  user_agent TEXT,
  referrer TEXT,
  
  -- Analytics
  clicks INTEGER DEFAULT 0,
  conversions INTEGER DEFAULT 0,
  engagement_score DECIMAL(5,2) DEFAULT 0
);

-- Create indexes for social_shares
CREATE INDEX IF NOT EXISTS idx_social_shares_design_id ON social_shares(design_id);
CREATE INDEX IF NOT EXISTS idx_social_shares_user_id ON social_shares(user_id);
CREATE INDEX IF NOT EXISTS idx_social_shares_platform ON social_shares(platform);
CREATE INDEX IF NOT EXISTS idx_social_shares_share_type ON social_shares(share_type);
CREATE INDEX IF NOT EXISTS idx_social_shares_created_at ON social_shares(created_at);

-- Create design_views table for tracking viral metrics
CREATE TABLE IF NOT EXISTS design_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- References
  design_id UUID REFERENCES designs(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- View details
  viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  view_duration INTEGER DEFAULT 0, -- in seconds
  view_source TEXT DEFAULT 'direct', -- direct, share, search, etc.
  
  -- Tracking
  ip_address INET,
  user_agent TEXT,
  referrer TEXT,
  
  -- Device info
  device_type TEXT, -- mobile, desktop, tablet
  browser TEXT,
  operating_system TEXT
);

-- Create indexes for design_views
CREATE INDEX IF NOT EXISTS idx_design_views_design_id ON design_views(design_id);
CREATE INDEX IF NOT EXISTS idx_design_views_user_id ON design_views(user_id);
CREATE INDEX IF NOT EXISTS idx_design_views_viewed_at ON design_views(viewed_at);
CREATE INDEX IF NOT EXISTS idx_design_views_view_source ON design_views(view_source);

-- Add share_count column to designs table
ALTER TABLE designs 
ADD COLUMN IF NOT EXISTS share_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS view_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS viral_score DECIMAL(5,2) DEFAULT 0;

-- Create indexes for new design columns
CREATE INDEX IF NOT EXISTS idx_designs_share_count ON designs(share_count);
CREATE INDEX IF NOT EXISTS idx_designs_view_count ON designs(view_count);
CREATE INDEX IF NOT EXISTS idx_designs_viral_score ON designs(viral_score);

-- Create social_campaigns table for tracking marketing campaigns
CREATE TABLE IF NOT EXISTS social_campaigns (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- Campaign details
  name TEXT NOT NULL,
  description TEXT,
  platform TEXT NOT NULL,
  campaign_type TEXT NOT NULL CHECK (
    campaign_type IN ('hashtag', 'challenge', 'contest', 'collaboration', 'promotion')
  ),
  
  -- Dates
  start_date TIMESTAMP WITH TIME ZONE NOT NULL,
  end_date TIMESTAMP WITH TIME ZONE,
  
  -- Targeting
  target_audience JSONB DEFAULT '{}',
  hashtags TEXT[],
  
  -- Metrics
  impressions INTEGER DEFAULT 0,
  engagements INTEGER DEFAULT 0,
  conversions INTEGER DEFAULT 0,
  cost_per_click DECIMAL(10,2) DEFAULT 0,
  
  -- Status
  status TEXT DEFAULT 'draft' CHECK (
    status IN ('draft', 'active', 'paused', 'completed', 'cancelled')
  ),
  
  -- Budget
  budget DECIMAL(10,2) DEFAULT 0,
  spent DECIMAL(10,2) DEFAULT 0
);

-- Create indexes for social_campaigns
CREATE INDEX IF NOT EXISTS idx_social_campaigns_platform ON social_campaigns(platform);
CREATE INDEX IF NOT EXISTS idx_social_campaigns_status ON social_campaigns(status);
CREATE INDEX IF NOT EXISTS idx_social_campaigns_start_date ON social_campaigns(start_date);

-- Row Level Security
ALTER TABLE social_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_campaigns ENABLE ROW LEVEL SECURITY;

-- RLS Policies for social_shares
CREATE POLICY "Users can view own shares" ON social_shares
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own shares" ON social_shares
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Public can view anonymous shares" ON social_shares
  FOR SELECT USING (user_id IS NULL);

-- RLS Policies for design_views
CREATE POLICY "Users can view own views" ON design_views
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own views" ON design_views
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Public can insert anonymous views" ON design_views
  FOR INSERT WITH CHECK (user_id IS NULL);

-- RLS Policies for social_campaigns (admin only)
CREATE POLICY "Admin can manage campaigns" ON social_campaigns
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- Functions for updating counters
CREATE OR REPLACE FUNCTION update_design_share_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE designs 
    SET share_count = share_count + 1
    WHERE id = NEW.design_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE designs 
    SET share_count = GREATEST(0, share_count - 1)
    WHERE id = OLD.design_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_design_view_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE designs 
    SET view_count = view_count + 1
    WHERE id = NEW.design_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE designs 
    SET view_count = GREATEST(0, view_count - 1)
    WHERE id = OLD.design_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
CREATE TRIGGER social_shares_update_count
  AFTER INSERT OR DELETE ON social_shares
  FOR EACH ROW
  EXECUTE FUNCTION update_design_share_count();

CREATE TRIGGER design_views_update_count
  AFTER INSERT OR DELETE ON design_views
  FOR EACH ROW
  EXECUTE FUNCTION update_design_view_count();

-- Function to calculate viral score
CREATE OR REPLACE FUNCTION calculate_viral_score(design_id UUID)
RETURNS DECIMAL AS $$
DECLARE
  share_count INTEGER;
  view_count INTEGER;
  platform_count INTEGER;
  recent_shares INTEGER;
  viral_score DECIMAL;
BEGIN
  -- Get basic metrics
  SELECT d.share_count, d.view_count 
  INTO share_count, view_count
  FROM designs d 
  WHERE d.id = design_id;

  -- Get platform diversity
  SELECT COUNT(DISTINCT platform)
  INTO platform_count
  FROM social_shares
  WHERE social_shares.design_id = design_id;

  -- Get recent shares (last 24 hours)
  SELECT COUNT(*)
  INTO recent_shares
  FROM social_shares
  WHERE social_shares.design_id = design_id
    AND created_at > NOW() - INTERVAL '24 hours';

  -- Calculate viral score (0-100)
  viral_score = LEAST(100, 
    (share_count * 2) + 
    (platform_count * 5) + 
    (recent_shares * 3) + 
    (view_count * 0.1)
  );

  -- Update the design viral score
  UPDATE designs 
  SET viral_score = viral_score
  WHERE id = design_id;

  RETURN viral_score;
END;
$$ LANGUAGE plpgsql;

-- Create views for analytics
CREATE OR REPLACE VIEW social_analytics AS
SELECT 
  d.id as design_id,
  d.title,
  d.user_id,
  d.share_count,
  d.view_count,
  d.viral_score,
  COUNT(DISTINCT ss.platform) as platforms_shared,
  COUNT(DISTINCT DATE(ss.created_at)) as days_shared,
  MAX(ss.created_at) as last_shared,
  COALESCE(
    json_agg(
      json_build_object(
        'platform', ss.platform,
        'shares', COUNT(ss.id)
      ) ORDER BY COUNT(ss.id) DESC
    ) FILTER (WHERE ss.id IS NOT NULL),
    '[]'::json
  ) as platform_breakdown
FROM designs d
LEFT JOIN social_shares ss ON d.id = ss.design_id
GROUP BY d.id, d.title, d.user_id, d.share_count, d.view_count, d.viral_score;

-- Create trending designs view
CREATE OR REPLACE VIEW trending_designs AS
SELECT 
  d.id,
  d.title,
  d.asset_url,
  d.user_id,
  d.share_count,
  d.view_count,
  d.viral_score,
  -- Calculate trend score based on recent activity
  (
    (d.share_count * 2) + 
    (d.view_count * 0.1) + 
    (d.viral_score * 0.5) +
    (
      SELECT COUNT(*) * 5 
      FROM social_shares ss 
      WHERE ss.design_id = d.id 
        AND ss.created_at > NOW() - INTERVAL '24 hours'
    )
  ) as trend_score,
  d.created_at
FROM designs d
WHERE d.share_count > 0 OR d.view_count > 0
ORDER BY trend_score DESC;

-- Add trigger to update updated_at timestamps
CREATE OR REPLACE FUNCTION update_social_shares_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER social_shares_updated_at
  BEFORE UPDATE ON social_shares
  FOR EACH ROW
  EXECUTE FUNCTION update_social_shares_updated_at();

CREATE OR REPLACE FUNCTION update_social_campaigns_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER social_campaigns_updated_at
  BEFORE UPDATE ON social_campaigns
  FOR EACH ROW
  EXECUTE FUNCTION update_social_campaigns_updated_at();

-- Insert sample social campaign
INSERT INTO social_campaigns (
  name, 
  description, 
  platform, 
  campaign_type, 
  start_date, 
  hashtags, 
  status
) VALUES (
  'AI Art Challenge',
  'Monthly challenge for creators to share their AI-generated designs',
  'instagram',
  'challenge',
  NOW(),
  ARRAY['#AIArtChallenge', '#FashaiBrandForge', '#CreativeAI'],
  'active'
) ON CONFLICT DO NOTHING;

-- Comments for documentation
COMMENT ON TABLE social_shares IS 'Tracks social media shares of designs and mockups';
COMMENT ON TABLE design_views IS 'Tracks views of designs for viral metrics calculation';
COMMENT ON TABLE social_campaigns IS 'Manages social media marketing campaigns';
COMMENT ON VIEW social_analytics IS 'Provides comprehensive social analytics per design';
COMMENT ON VIEW trending_designs IS 'Shows trending designs based on viral metrics';
COMMENT ON FUNCTION calculate_viral_score IS 'Calculates viral score for a design based on shares, views, and engagement';
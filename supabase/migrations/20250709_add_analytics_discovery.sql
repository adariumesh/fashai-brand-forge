-- Add analytics and discovery features to the database

-- Create engagement_events table for tracking user interactions
CREATE TABLE IF NOT EXISTS engagement_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  item_id uuid NOT NULL,
  item_type text NOT NULL CHECK (item_type IN ('design', 'creator', 'collection')),
  event_type text NOT NULL CHECK (event_type IN ('view', 'like', 'share', 'comment', 'purchase', 'download', 'save', 'time_spent')),
  event_data jsonb DEFAULT '{}'::jsonb,
  session_id text,
  source text DEFAULT 'web',
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  ip_address inet,
  user_agent text,
  CONSTRAINT fk_engagement_user FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Create design_analytics table for aggregated design metrics
CREATE TABLE IF NOT EXISTS design_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  design_id uuid NOT NULL,
  views integer DEFAULT 0,
  unique_views integer DEFAULT 0,
  likes integer DEFAULT 0,
  shares integer DEFAULT 0,
  comments integer DEFAULT 0,
  purchases integer DEFAULT 0,
  downloads integer DEFAULT 0,
  saves integer DEFAULT 0,
  avg_time_spent real DEFAULT 0,
  bounce_rate real DEFAULT 0,
  conversion_rate real DEFAULT 0,
  revenue_generated real DEFAULT 0,
  last_updated timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_analytics_design FOREIGN KEY (design_id) REFERENCES published_designs(id) ON DELETE CASCADE,
  UNIQUE(design_id)
);

-- Create creator_analytics table for creator performance metrics
CREATE TABLE IF NOT EXISTS creator_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL,
  period_start timestamp with time zone NOT NULL,
  period_end timestamp with time zone NOT NULL,
  total_views integer DEFAULT 0,
  total_likes integer DEFAULT 0,
  total_shares integer DEFAULT 0,
  total_purchases integer DEFAULT 0,
  total_revenue real DEFAULT 0,
  avg_rating real DEFAULT 0,
  follower_count integer DEFAULT 0,
  follower_growth integer DEFAULT 0,
  engagement_rate real DEFAULT 0,
  trending_score real DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_creator_analytics FOREIGN KEY (creator_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create trending_cache table for performance optimization
CREATE TABLE IF NOT EXISTS trending_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cache_key text NOT NULL,
  cache_data jsonb NOT NULL,
  category text,
  time_window text,
  expires_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(cache_key, category, time_window)
);

-- Create user_preferences table for personalization
CREATE TABLE IF NOT EXISTS user_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  preferred_categories text[] DEFAULT '{}',
  preferred_styles text[] DEFAULT '{}',
  interaction_history jsonb DEFAULT '{}'::jsonb,
  engagement_patterns jsonb DEFAULT '{}'::jsonb,
  similarity_scores jsonb DEFAULT '{}'::jsonb,
  discovery_settings jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_user_preferences FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  UNIQUE(user_id)
);

-- Create user_similarity table for recommendation engine
CREATE TABLE IF NOT EXISTS user_similarity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  similar_user_id uuid NOT NULL,
  similarity_score real NOT NULL,
  similarity_type text DEFAULT 'behavioral',
  calculated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_similarity_user FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT fk_similarity_similar_user FOREIGN KEY (similar_user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  UNIQUE(user_id, similar_user_id)
);

-- Create user_engagement table for tracking user activity
CREATE TABLE IF NOT EXISTS user_engagement (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  item_id uuid NOT NULL,
  engagement_score real NOT NULL,
  engagement_type text NOT NULL,
  session_duration integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_user_engagement FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create design_tags table for improved categorization
CREATE TABLE IF NOT EXISTS design_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  design_id uuid NOT NULL,
  tag text NOT NULL,
  relevance_score real DEFAULT 1.0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_design_tags FOREIGN KEY (design_id) REFERENCES published_designs(id) ON DELETE CASCADE
);

-- Create category_trends table for market intelligence
CREATE TABLE IF NOT EXISTS category_trends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  time_period text NOT NULL,
  growth_rate real NOT NULL,
  velocity real NOT NULL,
  volume integer NOT NULL,
  competition_level real NOT NULL,
  opportunity_score real NOT NULL,
  avg_price real NOT NULL,
  top_tags text[] DEFAULT '{}',
  seasonal_pattern real[] DEFAULT '{}',
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(category, time_period)
);

-- Create market_insights table for intelligence data
CREATE TABLE IF NOT EXISTS market_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  insight_type text NOT NULL CHECK (insight_type IN ('trend', 'opportunity', 'competition', 'seasonal')),
  category text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  impact_level text NOT NULL CHECK (impact_level IN ('high', 'medium', 'low')),
  confidence_score real NOT NULL,
  actionable boolean DEFAULT false,
  insight_data jsonb DEFAULT '{}'::jsonb,
  expires_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create pricing_insights table for pricing optimization
CREATE TABLE IF NOT EXISTS pricing_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  optimal_price_min real NOT NULL,
  optimal_price_max real NOT NULL,
  current_avg_price real NOT NULL,
  pricing_elasticity real NOT NULL,
  profit_margin real NOT NULL,
  competitor_pricing real[] DEFAULT '{}',
  volume_data jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(category)
);

-- Create indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_engagement_events_user_id ON engagement_events(user_id);
CREATE INDEX IF NOT EXISTS idx_engagement_events_item_id ON engagement_events(item_id);
CREATE INDEX IF NOT EXISTS idx_engagement_events_event_type ON engagement_events(event_type);
CREATE INDEX IF NOT EXISTS idx_engagement_events_created_at ON engagement_events(created_at);
CREATE INDEX IF NOT EXISTS idx_engagement_events_item_type ON engagement_events(item_type);

CREATE INDEX IF NOT EXISTS idx_design_analytics_design_id ON design_analytics(design_id);
CREATE INDEX IF NOT EXISTS idx_design_analytics_views ON design_analytics(views);
CREATE INDEX IF NOT EXISTS idx_design_analytics_likes ON design_analytics(likes);
CREATE INDEX IF NOT EXISTS idx_design_analytics_purchases ON design_analytics(purchases);

CREATE INDEX IF NOT EXISTS idx_creator_analytics_creator_id ON creator_analytics(creator_id);
CREATE INDEX IF NOT EXISTS idx_creator_analytics_period ON creator_analytics(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_creator_analytics_trending_score ON creator_analytics(trending_score);

CREATE INDEX IF NOT EXISTS idx_trending_cache_key ON trending_cache(cache_key);
CREATE INDEX IF NOT EXISTS idx_trending_cache_expires ON trending_cache(expires_at);
CREATE INDEX IF NOT EXISTS idx_trending_cache_category ON trending_cache(category);

CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id ON user_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_user_preferences_categories ON user_preferences USING gin(preferred_categories);

CREATE INDEX IF NOT EXISTS idx_user_similarity_user_id ON user_similarity(user_id);
CREATE INDEX IF NOT EXISTS idx_user_similarity_score ON user_similarity(similarity_score);

CREATE INDEX IF NOT EXISTS idx_user_engagement_user_id ON user_engagement(user_id);
CREATE INDEX IF NOT EXISTS idx_user_engagement_item_id ON user_engagement(item_id);
CREATE INDEX IF NOT EXISTS idx_user_engagement_score ON user_engagement(engagement_score);

CREATE INDEX IF NOT EXISTS idx_design_tags_design_id ON design_tags(design_id);
CREATE INDEX IF NOT EXISTS idx_design_tags_tag ON design_tags(tag);

CREATE INDEX IF NOT EXISTS idx_category_trends_category ON category_trends(category);
CREATE INDEX IF NOT EXISTS idx_category_trends_growth ON category_trends(growth_rate);

CREATE INDEX IF NOT EXISTS idx_market_insights_type ON market_insights(insight_type);
CREATE INDEX IF NOT EXISTS idx_market_insights_category ON market_insights(category);
CREATE INDEX IF NOT EXISTS idx_market_insights_impact ON market_insights(impact_level);

-- Create functions for analytics and trending

-- Function to update design analytics
CREATE OR REPLACE FUNCTION update_design_analytics(p_design_id uuid, p_event_type text, p_value integer DEFAULT 1)
RETURNS void AS $$
BEGIN
  INSERT INTO design_analytics (design_id, views, likes, shares, comments, purchases, downloads, saves)
  VALUES (p_design_id, 
    CASE WHEN p_event_type = 'view' THEN p_value ELSE 0 END,
    CASE WHEN p_event_type = 'like' THEN p_value ELSE 0 END,
    CASE WHEN p_event_type = 'share' THEN p_value ELSE 0 END,
    CASE WHEN p_event_type = 'comment' THEN p_value ELSE 0 END,
    CASE WHEN p_event_type = 'purchase' THEN p_value ELSE 0 END,
    CASE WHEN p_event_type = 'download' THEN p_value ELSE 0 END,
    CASE WHEN p_event_type = 'save' THEN p_value ELSE 0 END
  )
  ON CONFLICT (design_id) DO UPDATE SET
    views = design_analytics.views + CASE WHEN p_event_type = 'view' THEN p_value ELSE 0 END,
    likes = design_analytics.likes + CASE WHEN p_event_type = 'like' THEN p_value ELSE 0 END,
    shares = design_analytics.shares + CASE WHEN p_event_type = 'share' THEN p_value ELSE 0 END,
    comments = design_analytics.comments + CASE WHEN p_event_type = 'comment' THEN p_value ELSE 0 END,
    purchases = design_analytics.purchases + CASE WHEN p_event_type = 'purchase' THEN p_value ELSE 0 END,
    downloads = design_analytics.downloads + CASE WHEN p_event_type = 'download' THEN p_value ELSE 0 END,
    saves = design_analytics.saves + CASE WHEN p_event_type = 'save' THEN p_value ELSE 0 END,
    last_updated = timezone('utc'::text, now());
END;
$$ LANGUAGE plpgsql;

-- Function to record engagement event
CREATE OR REPLACE FUNCTION record_engagement_event(
  p_user_id uuid,
  p_item_id uuid,
  p_item_type text,
  p_event_type text,
  p_event_data jsonb DEFAULT '{}'::jsonb
) RETURNS void AS $$
BEGIN
  -- Insert engagement event
  INSERT INTO engagement_events (user_id, item_id, item_type, event_type, event_data)
  VALUES (p_user_id, p_item_id, p_item_type, p_event_type, p_event_data);
  
  -- Update analytics if it's a design
  IF p_item_type = 'design' THEN
    PERFORM update_design_analytics(p_item_id, p_event_type);
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate trending score
CREATE OR REPLACE FUNCTION calculate_trending_score(
  p_design_id uuid,
  p_time_window interval DEFAULT '24 hours'
) RETURNS real AS $$
DECLARE
  v_score real := 0;
  v_recency_factor real := 1;
  v_engagement_data record;
BEGIN
  -- Get design analytics
  SELECT * INTO v_engagement_data
  FROM design_analytics
  WHERE design_id = p_design_id;
  
  IF v_engagement_data IS NULL THEN
    RETURN 0;
  END IF;
  
  -- Calculate base engagement score with weights
  v_score := (
    (v_engagement_data.views * 1.0) +
    (v_engagement_data.likes * 2.5) +
    (v_engagement_data.shares * 4.0) +
    (v_engagement_data.comments * 3.0) +
    (v_engagement_data.purchases * 10.0) +
    (v_engagement_data.downloads * 5.0) +
    (v_engagement_data.saves * 3.5)
  );
  
  -- Apply recency factor
  SELECT 
    CASE 
      WHEN created_at > (now() - p_time_window) THEN 1.0
      ELSE power(0.95, extract(epoch from (now() - created_at)) / 3600)
    END INTO v_recency_factor
  FROM published_designs
  WHERE id = p_design_id;
  
  RETURN v_score * v_recency_factor;
END;
$$ LANGUAGE plpgsql;

-- Function to get trending items
CREATE OR REPLACE FUNCTION get_trending_items(
  p_limit integer DEFAULT 50,
  p_category text DEFAULT NULL,
  p_time_window interval DEFAULT '7 days'
) RETURNS TABLE (
  design_id uuid,
  title text,
  category text,
  trending_score real,
  views integer,
  likes integer,
  purchases integer,
  creator_name text,
  created_at timestamp with time zone
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    pd.id,
    pd.title,
    pd.primary_category,
    calculate_trending_score(pd.id, p_time_window) as trending_score,
    COALESCE(da.views, 0) as views,
    COALESCE(da.likes, 0) as likes,
    COALESCE(da.purchases, 0) as purchases,
    COALESCE(p.display_name, p.username) as creator_name,
    pd.created_at
  FROM published_designs pd
  LEFT JOIN design_analytics da ON pd.id = da.design_id
  LEFT JOIN profiles p ON pd.creator_id = p.id
  WHERE pd.is_published = true
    AND pd.created_at > (now() - p_time_window)
    AND (p_category IS NULL OR pd.primary_category = p_category)
    AND calculate_trending_score(pd.id, p_time_window) > 10
  ORDER BY trending_score DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- Function to update user preferences based on engagement
CREATE OR REPLACE FUNCTION update_user_preferences(p_user_id uuid)
RETURNS void AS $$
DECLARE
  v_category_counts jsonb;
  v_interaction_history jsonb;
BEGIN
  -- Calculate category preferences from engagement
  SELECT jsonb_object_agg(pd.primary_category, COUNT(*))
  INTO v_category_counts
  FROM engagement_events ee
  JOIN published_designs pd ON ee.item_id = pd.id
  WHERE ee.user_id = p_user_id
    AND ee.created_at > (now() - interval '30 days')
    AND ee.event_type IN ('view', 'like', 'save', 'purchase')
  GROUP BY pd.primary_category;
  
  -- Calculate interaction history
  SELECT jsonb_object_agg(
    COALESCE(dt.tag, 'unknown'),
    COUNT(*)
  )
  INTO v_interaction_history
  FROM engagement_events ee
  JOIN published_designs pd ON ee.item_id = pd.id
  LEFT JOIN design_tags dt ON pd.id = dt.design_id
  WHERE ee.user_id = p_user_id
    AND ee.created_at > (now() - interval '30 days')
  GROUP BY dt.tag;
  
  -- Update or insert preferences
  INSERT INTO user_preferences (user_id, interaction_history, engagement_patterns)
  VALUES (p_user_id, v_interaction_history, v_category_counts)
  ON CONFLICT (user_id) DO UPDATE SET
    interaction_history = EXCLUDED.interaction_history,
    engagement_patterns = EXCLUDED.engagement_patterns,
    updated_at = timezone('utc'::text, now());
END;
$$ LANGUAGE plpgsql;

-- Function to clean up old cache entries
CREATE OR REPLACE FUNCTION cleanup_trending_cache()
RETURNS void AS $$
BEGIN
  DELETE FROM trending_cache
  WHERE expires_at < timezone('utc'::text, now());
END;
$$ LANGUAGE plpgsql;

-- Enable RLS on all analytics tables
ALTER TABLE engagement_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_similarity ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_engagement ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for engagement_events
CREATE POLICY "Users can view their own engagement events" ON engagement_events
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create engagement events" ON engagement_events
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create RLS policies for design_analytics
CREATE POLICY "Anyone can view design analytics" ON design_analytics
  FOR SELECT USING (true);

CREATE POLICY "Design owners can update analytics" ON design_analytics
  FOR ALL USING (
    auth.uid() IN (
      SELECT creator_id FROM published_designs
      WHERE id = design_analytics.design_id
    )
  );

-- Create RLS policies for creator_analytics
CREATE POLICY "Creators can view their own analytics" ON creator_analytics
  FOR SELECT USING (auth.uid() = creator_id);

CREATE POLICY "Creators can update their analytics" ON creator_analytics
  FOR ALL USING (auth.uid() = creator_id);

-- Create RLS policies for user_preferences
CREATE POLICY "Users can manage their own preferences" ON user_preferences
  FOR ALL USING (auth.uid() = user_id);

-- Create RLS policies for user_similarity
CREATE POLICY "Users can view their similarity data" ON user_similarity
  FOR SELECT USING (auth.uid() = user_id OR auth.uid() = similar_user_id);

-- Create RLS policies for user_engagement
CREATE POLICY "Users can view their own engagement" ON user_engagement
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create engagement records" ON user_engagement
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create triggers for automatic updates
CREATE OR REPLACE FUNCTION trigger_update_user_preferences()
RETURNS TRIGGER AS $$
BEGIN
  -- Update user preferences asynchronously
  PERFORM pg_notify('update_user_preferences', NEW.user_id::text);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_preferences_trigger
  AFTER INSERT ON engagement_events
  FOR EACH ROW
  EXECUTE FUNCTION trigger_update_user_preferences();

-- Create trigger to update design analytics timestamp
CREATE TRIGGER update_design_analytics_timestamp
  BEFORE UPDATE ON design_analytics
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions to authenticated users
GRANT ALL ON engagement_events TO authenticated;
GRANT ALL ON design_analytics TO authenticated;
GRANT ALL ON creator_analytics TO authenticated;
GRANT ALL ON trending_cache TO authenticated;
GRANT ALL ON user_preferences TO authenticated;
GRANT ALL ON user_similarity TO authenticated;
GRANT ALL ON user_engagement TO authenticated;
GRANT ALL ON design_tags TO authenticated;
GRANT ALL ON category_trends TO authenticated;
GRANT ALL ON market_insights TO authenticated;
GRANT ALL ON pricing_insights TO authenticated;
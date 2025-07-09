-- Add AI generation tracking tables
-- This migration adds support for tracking AI generations, user preferences, and analytics

-- Create ai_generations table
CREATE TABLE IF NOT EXISTS ai_generations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- User reference
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Generation details
  prompt TEXT NOT NULL,
  negative_prompt TEXT,
  service_used TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (
    action_type IN ('surprise-me', 'style-variation', 'enhance-prompt', 'smart-suggestions', 'custom-generation')
  ),
  
  -- Style and variation info
  style_category TEXT,
  variation_type TEXT,
  original_design_id UUID REFERENCES designs(id) ON DELETE SET NULL,
  
  -- Generation metadata
  generation_data JSONB DEFAULT '{}' NOT NULL,
  
  -- Status and results
  status TEXT DEFAULT 'processing' CHECK (
    status IN ('processing', 'completed', 'failed', 'cancelled')
  ),
  result_url TEXT,
  error_message TEXT,
  
  -- Usage tracking
  used_in_design BOOLEAN DEFAULT FALSE,
  design_id UUID REFERENCES designs(id) ON DELETE SET NULL,
  
  -- Performance metrics
  generation_time_ms INTEGER,
  cost_credits DECIMAL(10,4) DEFAULT 0,
  
  -- Analytics
  feedback_rating INTEGER CHECK (feedback_rating >= 1 AND feedback_rating <= 5),
  feedback_comment TEXT
);

-- Create user_ai_preferences table
CREATE TABLE IF NOT EXISTS user_ai_preferences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- User reference
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  
  -- Style preferences
  favorite_styles TEXT[] DEFAULT '{}',
  preferred_colors TEXT[] DEFAULT '{}',
  avoided_themes TEXT[] DEFAULT '{}',
  
  -- AI service preferences
  preferred_ai_service TEXT,
  quality_preference TEXT DEFAULT 'balanced' CHECK (
    quality_preference IN ('fast', 'balanced', 'high_quality')
  ),
  
  -- Generation settings
  default_style_enhancements TEXT[] DEFAULT '{}',
  auto_enhance_prompts BOOLEAN DEFAULT TRUE,
  save_generation_history BOOLEAN DEFAULT TRUE,
  
  -- Usage patterns
  total_generations INTEGER DEFAULT 0,
  successful_generations INTEGER DEFAULT 0,
  favorite_actions TEXT[] DEFAULT '{}',
  
  -- Personalization data
  learning_data JSONB DEFAULT '{}' NOT NULL,
  last_surprise_category TEXT,
  suggestion_feedback JSONB DEFAULT '{}' NOT NULL
);

-- Create ai_style_categories table
CREATE TABLE IF NOT EXISTS ai_style_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- Category details
  name TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  description TEXT,
  
  -- Visual info
  icon_name TEXT,
  preview_image_url TEXT,
  color_scheme TEXT,
  
  -- Prompts and settings
  base_prompts TEXT[] NOT NULL DEFAULT '{}',
  style_modifiers TEXT[] DEFAULT '{}',
  negative_prompts TEXT[] DEFAULT '{}',
  
  -- Metadata
  is_active BOOLEAN DEFAULT TRUE,
  sort_order INTEGER DEFAULT 0,
  popularity_score INTEGER DEFAULT 0,
  
  -- Usage tracking
  usage_count INTEGER DEFAULT 0,
  success_rate DECIMAL(5,2) DEFAULT 0
);

-- Create ai_generation_analytics table
CREATE TABLE IF NOT EXISTS ai_generation_analytics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- Time period
  date_bucket DATE NOT NULL,
  hour_bucket INTEGER CHECK (hour_bucket >= 0 AND hour_bucket <= 23),
  
  -- Metrics
  total_generations INTEGER DEFAULT 0,
  successful_generations INTEGER DEFAULT 0,
  failed_generations INTEGER DEFAULT 0,
  
  -- Breakdown by service
  openai_generations INTEGER DEFAULT 0,
  replicate_generations INTEGER DEFAULT 0,
  stability_generations INTEGER DEFAULT 0,
  
  -- Breakdown by action
  surprise_me_count INTEGER DEFAULT 0,
  style_variation_count INTEGER DEFAULT 0,
  prompt_enhancement_count INTEGER DEFAULT 0,
  
  -- Performance metrics
  avg_generation_time_ms DECIMAL(10,2) DEFAULT 0,
  total_cost_credits DECIMAL(10,4) DEFAULT 0,
  
  -- User satisfaction
  avg_feedback_rating DECIMAL(3,2) DEFAULT 0,
  feedback_count INTEGER DEFAULT 0,
  
  -- Unique constraint for time buckets
  UNIQUE(date_bucket, hour_bucket)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_ai_generations_user_id ON ai_generations(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_generations_created_at ON ai_generations(created_at);
CREATE INDEX IF NOT EXISTS idx_ai_generations_action_type ON ai_generations(action_type);
CREATE INDEX IF NOT EXISTS idx_ai_generations_service_used ON ai_generations(service_used);
CREATE INDEX IF NOT EXISTS idx_ai_generations_style_category ON ai_generations(style_category);
CREATE INDEX IF NOT EXISTS idx_ai_generations_status ON ai_generations(status);

CREATE INDEX IF NOT EXISTS idx_user_ai_preferences_user_id ON user_ai_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_user_ai_preferences_favorite_styles ON user_ai_preferences USING GIN(favorite_styles);

CREATE INDEX IF NOT EXISTS idx_ai_style_categories_name ON ai_style_categories(name);
CREATE INDEX IF NOT EXISTS idx_ai_style_categories_is_active ON ai_style_categories(is_active);
CREATE INDEX IF NOT EXISTS idx_ai_style_categories_sort_order ON ai_style_categories(sort_order);

CREATE INDEX IF NOT EXISTS idx_ai_generation_analytics_date_bucket ON ai_generation_analytics(date_bucket);
CREATE INDEX IF NOT EXISTS idx_ai_generation_analytics_hour_bucket ON ai_generation_analytics(hour_bucket);

-- Row Level Security
ALTER TABLE ai_generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_ai_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_style_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_generation_analytics ENABLE ROW LEVEL SECURITY;

-- RLS Policies for ai_generations
CREATE POLICY "Users can view their own AI generations" ON ai_generations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own AI generations" ON ai_generations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own AI generations" ON ai_generations
  FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for user_ai_preferences
CREATE POLICY "Users can view their own AI preferences" ON user_ai_preferences
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own AI preferences" ON user_ai_preferences
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own AI preferences" ON user_ai_preferences
  FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for ai_style_categories
CREATE POLICY "Style categories are viewable by everyone" ON ai_style_categories
  FOR SELECT USING (is_active = TRUE);

-- RLS Policies for ai_generation_analytics (admin only)
CREATE POLICY "Admin can view generation analytics" ON ai_generation_analytics
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- Functions for updating analytics
CREATE OR REPLACE FUNCTION update_ai_generation_analytics()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Update daily analytics
    INSERT INTO ai_generation_analytics (
      date_bucket, 
      hour_bucket, 
      total_generations,
      successful_generations,
      failed_generations,
      openai_generations,
      replicate_generations,
      stability_generations,
      surprise_me_count,
      style_variation_count,
      prompt_enhancement_count
    ) VALUES (
      DATE(NEW.created_at),
      EXTRACT(HOUR FROM NEW.created_at),
      1,
      CASE WHEN NEW.status = 'completed' THEN 1 ELSE 0 END,
      CASE WHEN NEW.status = 'failed' THEN 1 ELSE 0 END,
      CASE WHEN NEW.service_used LIKE '%openai%' THEN 1 ELSE 0 END,
      CASE WHEN NEW.service_used LIKE '%replicate%' THEN 1 ELSE 0 END,
      CASE WHEN NEW.service_used LIKE '%stability%' THEN 1 ELSE 0 END,
      CASE WHEN NEW.action_type = 'surprise-me' THEN 1 ELSE 0 END,
      CASE WHEN NEW.action_type = 'style-variation' THEN 1 ELSE 0 END,
      CASE WHEN NEW.action_type = 'enhance-prompt' THEN 1 ELSE 0 END
    )
    ON CONFLICT (date_bucket, hour_bucket) DO UPDATE SET
      total_generations = ai_generation_analytics.total_generations + 1,
      successful_generations = ai_generation_analytics.successful_generations + 
        CASE WHEN NEW.status = 'completed' THEN 1 ELSE 0 END,
      failed_generations = ai_generation_analytics.failed_generations + 
        CASE WHEN NEW.status = 'failed' THEN 1 ELSE 0 END,
      openai_generations = ai_generation_analytics.openai_generations + 
        CASE WHEN NEW.service_used LIKE '%openai%' THEN 1 ELSE 0 END,
      replicate_generations = ai_generation_analytics.replicate_generations + 
        CASE WHEN NEW.service_used LIKE '%replicate%' THEN 1 ELSE 0 END,
      stability_generations = ai_generation_analytics.stability_generations + 
        CASE WHEN NEW.service_used LIKE '%stability%' THEN 1 ELSE 0 END,
      surprise_me_count = ai_generation_analytics.surprise_me_count + 
        CASE WHEN NEW.action_type = 'surprise-me' THEN 1 ELSE 0 END,
      style_variation_count = ai_generation_analytics.style_variation_count + 
        CASE WHEN NEW.action_type = 'style-variation' THEN 1 ELSE 0 END,
      prompt_enhancement_count = ai_generation_analytics.prompt_enhancement_count + 
        CASE WHEN NEW.action_type = 'enhance-prompt' THEN 1 ELSE 0 END;

    -- Update user preferences
    INSERT INTO user_ai_preferences (user_id, total_generations, successful_generations)
    VALUES (
      NEW.user_id, 
      1, 
      CASE WHEN NEW.status = 'completed' THEN 1 ELSE 0 END
    )
    ON CONFLICT (user_id) DO UPDATE SET
      total_generations = user_ai_preferences.total_generations + 1,
      successful_generations = user_ai_preferences.successful_generations + 
        CASE WHEN NEW.status = 'completed' THEN 1 ELSE 0 END,
      updated_at = NOW();

    RETURN NEW;
  END IF;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for analytics updates
CREATE TRIGGER ai_generation_analytics_trigger
  AFTER INSERT ON ai_generations
  FOR EACH ROW
  EXECUTE FUNCTION update_ai_generation_analytics();

-- Function to update style category popularity
CREATE OR REPLACE FUNCTION update_style_category_popularity()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.style_category IS NOT NULL THEN
    UPDATE ai_style_categories 
    SET 
      usage_count = usage_count + 1,
      popularity_score = popularity_score + 1
    WHERE name = NEW.style_category;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for style popularity
CREATE TRIGGER style_category_popularity_trigger
  AFTER INSERT ON ai_generations
  FOR EACH ROW
  EXECUTE FUNCTION update_style_category_popularity();

-- Add trigger to update updated_at timestamps
CREATE OR REPLACE FUNCTION update_ai_generations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ai_generations_updated_at
  BEFORE UPDATE ON ai_generations
  FOR EACH ROW
  EXECUTE FUNCTION update_ai_generations_updated_at();

CREATE OR REPLACE FUNCTION update_user_ai_preferences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER user_ai_preferences_updated_at
  BEFORE UPDATE ON user_ai_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_user_ai_preferences_updated_at();

-- Insert default style categories
INSERT INTO ai_style_categories (name, display_name, description, icon_name, base_prompts, style_modifiers) VALUES
('minimal', 'Minimal', 'Clean, simple designs with geometric shapes', 'Minus', 
 ARRAY['minimalist geometric design', 'simple lines, clean aesthetic', 'modern abstract shapes'],
 ARRAY['clean', 'simple', 'geometric', 'modern']),
 
('artistic', 'Artistic', 'Creative and expressive artistic designs', 'Palette', 
 ARRAY['watercolor artistic splashes', 'hand-drawn illustration style', 'abstract expressionist art'],
 ARRAY['artistic', 'creative', 'expressive', 'unique']),
 
('nature', 'Nature', 'Organic and natural-inspired designs', 'Leaf', 
 ARRAY['organic botanical illustration', 'landscape-inspired design', 'wildlife artistic representation'],
 ARRAY['natural', 'organic', 'botanical', 'earthy']),
 
('urban', 'Urban', 'Street art and city-inspired designs', 'Building', 
 ARRAY['street art inspired design', 'city skyline silhouette', 'graffiti-style artistic expression'],
 ARRAY['urban', 'street', 'city', 'metropolitan']),
 
('retro', 'Retro', 'Vintage and nostalgic design elements', 'Clock', 
 ARRAY['vintage 80s aesthetic', 'retro gaming inspired design', 'vintage poster art style'],
 ARRAY['vintage', 'retro', 'nostalgic', 'classic']),
 
('tech', 'Tech', 'Futuristic and technology-inspired designs', 'Cpu', 
 ARRAY['cyberpunk futuristic design', 'digital art composition', 'circuit board pattern design'],
 ARRAY['futuristic', 'tech', 'digital', 'cyberpunk'])
ON CONFLICT (name) DO NOTHING;

-- Comments for documentation
COMMENT ON TABLE ai_generations IS 'Tracks AI-generated designs and user interactions';
COMMENT ON TABLE user_ai_preferences IS 'Stores user preferences for AI generation personalization';
COMMENT ON TABLE ai_style_categories IS 'Defines available AI art styles and their prompts';
COMMENT ON TABLE ai_generation_analytics IS 'Aggregated analytics for AI generation usage and performance';
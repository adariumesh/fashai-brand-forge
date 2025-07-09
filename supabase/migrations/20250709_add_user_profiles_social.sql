-- Add user profiles and social features
-- This migration adds comprehensive user profiles, portfolios, and social networking features

-- Enhance profiles table with social features
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS username TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS display_name TEXT,
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS avatar_url TEXT,
ADD COLUMN IF NOT EXISTS cover_image_url TEXT,
ADD COLUMN IF NOT EXISTS website_url TEXT,
ADD COLUMN IF NOT EXISTS twitter_handle TEXT,
ADD COLUMN IF NOT EXISTS instagram_handle TEXT,
ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
ADD COLUMN IF NOT EXISTS location TEXT,
ADD COLUMN IF NOT EXISTS specialties TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS portfolio_featured_designs TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS is_featured_creator BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS creator_since TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS total_followers INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_following INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_designs INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_sales INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_earnings DECIMAL(12,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS profile_views INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS profile_completion_score INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS privacy_settings JSONB DEFAULT '{"show_earnings": false, "show_sales": true, "show_followers": true, "allow_messages": true}',
ADD COLUMN IF NOT EXISTS social_links JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS achievements JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS creator_stats JSONB DEFAULT '{}';

-- Create user_follows table for social following
CREATE TABLE IF NOT EXISTS user_follows (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- User relationships
  follower_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  following_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Follow metadata
  follow_type TEXT DEFAULT 'follow' CHECK (follow_type IN ('follow', 'block', 'mute')),
  notification_enabled BOOLEAN DEFAULT TRUE,
  
  -- Prevent self-following and duplicate follows
  UNIQUE(follower_id, following_id),
  CHECK (follower_id != following_id)
);

-- Create user_collections table for design collections
CREATE TABLE IF NOT EXISTS user_collections (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- Collection details
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  
  -- Collection settings
  is_public BOOLEAN DEFAULT FALSE,
  is_featured BOOLEAN DEFAULT FALSE,
  cover_design_id UUID REFERENCES published_designs(id) ON DELETE SET NULL,
  
  -- Collection metadata
  design_count INTEGER DEFAULT 0,
  follower_count INTEGER DEFAULT 0,
  tags TEXT[] DEFAULT '{}',
  
  -- Sorting and display
  sort_order INTEGER DEFAULT 0,
  display_style TEXT DEFAULT 'grid' CHECK (display_style IN ('grid', 'list', 'masonry'))
);

-- Create collection_designs table for designs in collections
CREATE TABLE IF NOT EXISTS collection_designs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- References
  collection_id UUID REFERENCES user_collections(id) ON DELETE CASCADE NOT NULL,
  design_id UUID REFERENCES published_designs(id) ON DELETE CASCADE NOT NULL,
  added_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Metadata
  added_note TEXT,
  sort_order INTEGER DEFAULT 0,
  
  -- Prevent duplicates
  UNIQUE(collection_id, design_id)
);

-- Create user_achievements table for gamification
CREATE TABLE IF NOT EXISTS user_achievements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- User and achievement
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  achievement_type TEXT NOT NULL,
  achievement_data JSONB DEFAULT '{}' NOT NULL,
  
  -- Achievement details
  title TEXT NOT NULL,
  description TEXT,
  icon_name TEXT,
  badge_color TEXT DEFAULT '#3b82f6',
  
  -- Progress tracking
  progress_current INTEGER DEFAULT 0,
  progress_target INTEGER DEFAULT 1,
  is_completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMP WITH TIME ZONE,
  
  -- Display settings
  is_public BOOLEAN DEFAULT TRUE,
  is_featured BOOLEAN DEFAULT FALSE,
  
  UNIQUE(user_id, achievement_type)
);

-- Create user_badges table for special recognition
CREATE TABLE IF NOT EXISTS user_badges (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- User and badge
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  badge_type TEXT NOT NULL,
  
  -- Badge details
  title TEXT NOT NULL,
  description TEXT,
  icon_name TEXT,
  badge_color TEXT DEFAULT '#10b981',
  
  -- Badge metadata
  awarded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  awarded_reason TEXT,
  expires_at TIMESTAMP WITH TIME ZONE,
  
  -- Display settings
  is_public BOOLEAN DEFAULT TRUE,
  display_order INTEGER DEFAULT 0
);

-- Create user_activity_feed table for social activity
CREATE TABLE IF NOT EXISTS user_activity_feed (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- Activity details
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  activity_type TEXT NOT NULL CHECK (
    activity_type IN ('design_published', 'design_liked', 'design_purchased', 'user_followed', 'collection_created', 'achievement_earned', 'badge_awarded')
  ),
  activity_data JSONB DEFAULT '{}' NOT NULL,
  
  -- References (optional based on activity type)
  target_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  target_design_id UUID REFERENCES published_designs(id) ON DELETE SET NULL,
  target_collection_id UUID REFERENCES user_collections(id) ON DELETE SET NULL,
  
  -- Privacy and visibility
  is_public BOOLEAN DEFAULT TRUE,
  visibility_scope TEXT DEFAULT 'public' CHECK (visibility_scope IN ('public', 'followers', 'private'))
);

-- Create user_messages table for direct messaging
CREATE TABLE IF NOT EXISTS user_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- Message details
  sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  recipient_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  subject TEXT,
  message TEXT NOT NULL,
  
  -- Message metadata
  message_type TEXT DEFAULT 'direct' CHECK (message_type IN ('direct', 'collaboration', 'commission', 'support')),
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP WITH TIME ZONE,
  
  -- References (optional)
  related_design_id UUID REFERENCES published_designs(id) ON DELETE SET NULL,
  related_order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  
  -- Threading
  thread_id UUID,
  reply_to_id UUID REFERENCES user_messages(id) ON DELETE SET NULL,
  
  -- Status
  is_archived BOOLEAN DEFAULT FALSE,
  is_deleted BOOLEAN DEFAULT FALSE,
  
  CHECK (sender_id != recipient_id)
);

-- Create profile_views table for analytics
CREATE TABLE IF NOT EXISTS profile_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- View details
  profile_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  viewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- View metadata
  view_source TEXT DEFAULT 'direct',
  ip_address INET,
  user_agent TEXT,
  referrer TEXT,
  
  -- Session tracking
  session_id UUID,
  view_duration INTEGER DEFAULT 0
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_is_verified ON profiles(is_verified);
CREATE INDEX IF NOT EXISTS idx_profiles_is_featured_creator ON profiles(is_featured_creator);
CREATE INDEX IF NOT EXISTS idx_profiles_total_followers ON profiles(total_followers);
CREATE INDEX IF NOT EXISTS idx_profiles_total_sales ON profiles(total_sales);
CREATE INDEX IF NOT EXISTS idx_profiles_creator_since ON profiles(creator_since);

CREATE INDEX IF NOT EXISTS idx_user_follows_follower_id ON user_follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_following_id ON user_follows(following_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_created_at ON user_follows(created_at);

CREATE INDEX IF NOT EXISTS idx_user_collections_user_id ON user_collections(user_id);
CREATE INDEX IF NOT EXISTS idx_user_collections_is_public ON user_collections(is_public);
CREATE INDEX IF NOT EXISTS idx_user_collections_is_featured ON user_collections(is_featured);

CREATE INDEX IF NOT EXISTS idx_collection_designs_collection_id ON collection_designs(collection_id);
CREATE INDEX IF NOT EXISTS idx_collection_designs_design_id ON collection_designs(design_id);

CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON user_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_user_achievements_achievement_type ON user_achievements(achievement_type);
CREATE INDEX IF NOT EXISTS idx_user_achievements_is_completed ON user_achievements(is_completed);

CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON user_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_badge_type ON user_badges(badge_type);

CREATE INDEX IF NOT EXISTS idx_user_activity_feed_user_id ON user_activity_feed(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_feed_activity_type ON user_activity_feed(activity_type);
CREATE INDEX IF NOT EXISTS idx_user_activity_feed_created_at ON user_activity_feed(created_at);

CREATE INDEX IF NOT EXISTS idx_user_messages_sender_id ON user_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_user_messages_recipient_id ON user_messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_user_messages_is_read ON user_messages(is_read);
CREATE INDEX IF NOT EXISTS idx_user_messages_thread_id ON user_messages(thread_id);

CREATE INDEX IF NOT EXISTS idx_profile_views_profile_id ON profile_views(profile_id);
CREATE INDEX IF NOT EXISTS idx_profile_views_viewer_id ON profile_views(viewer_id);
CREATE INDEX IF NOT EXISTS idx_profile_views_created_at ON profile_views(created_at);

-- Row Level Security
ALTER TABLE user_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection_designs ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_activity_feed ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_views ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_follows
CREATE POLICY "Users can view public follows" ON user_follows
  FOR SELECT USING (true);

CREATE POLICY "Users can manage their own follows" ON user_follows
  FOR ALL USING (auth.uid() = follower_id);

-- RLS Policies for user_collections
CREATE POLICY "Users can view public collections" ON user_collections
  FOR SELECT USING (is_public = true OR auth.uid() = user_id);

CREATE POLICY "Users can manage their own collections" ON user_collections
  FOR ALL USING (auth.uid() = user_id);

-- RLS Policies for collection_designs
CREATE POLICY "Users can view public collection designs" ON collection_designs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_collections uc
      WHERE uc.id = collection_designs.collection_id
      AND (uc.is_public = true OR uc.user_id = auth.uid())
    )
  );

CREATE POLICY "Users can manage their collection designs" ON collection_designs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_collections uc
      WHERE uc.id = collection_designs.collection_id
      AND uc.user_id = auth.uid()
    )
  );

-- RLS Policies for user_achievements
CREATE POLICY "Users can view public achievements" ON user_achievements
  FOR SELECT USING (is_public = true OR auth.uid() = user_id);

CREATE POLICY "Users can manage their own achievements" ON user_achievements
  FOR ALL USING (auth.uid() = user_id);

-- RLS Policies for user_badges
CREATE POLICY "Users can view public badges" ON user_badges
  FOR SELECT USING (is_public = true OR auth.uid() = user_id);

CREATE POLICY "Users can view their own badges" ON user_badges
  FOR SELECT USING (auth.uid() = user_id);

-- RLS Policies for user_activity_feed
CREATE POLICY "Users can view public activity" ON user_activity_feed
  FOR SELECT USING (
    is_public = true OR
    auth.uid() = user_id OR
    (visibility_scope = 'followers' AND EXISTS (
      SELECT 1 FROM user_follows uf
      WHERE uf.following_id = user_activity_feed.user_id
      AND uf.follower_id = auth.uid()
    ))
  );

CREATE POLICY "Users can create their own activity" ON user_activity_feed
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- RLS Policies for user_messages
CREATE POLICY "Users can view their own messages" ON user_messages
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

CREATE POLICY "Users can send messages" ON user_messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update their own messages" ON user_messages
  FOR UPDATE USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

-- RLS Policies for profile_views
CREATE POLICY "Users can view their own profile views" ON profile_views
  FOR SELECT USING (auth.uid() = profile_id);

CREATE POLICY "Users can create profile views" ON profile_views
  FOR INSERT WITH CHECK (true);

-- Functions for maintaining counts
CREATE OR REPLACE FUNCTION update_user_follow_counts()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Update follower count
    UPDATE profiles 
    SET total_followers = total_followers + 1
    WHERE id = NEW.following_id;
    
    -- Update following count
    UPDATE profiles 
    SET total_following = total_following + 1
    WHERE id = NEW.follower_id;
    
    -- Create activity feed entry
    INSERT INTO user_activity_feed (user_id, activity_type, activity_data, target_user_id)
    VALUES (NEW.follower_id, 'user_followed', '{}', NEW.following_id);
    
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- Update follower count
    UPDATE profiles 
    SET total_followers = GREATEST(0, total_followers - 1)
    WHERE id = OLD.following_id;
    
    -- Update following count
    UPDATE profiles 
    SET total_following = GREATEST(0, total_following - 1)
    WHERE id = OLD.follower_id;
    
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for follow counts
CREATE TRIGGER user_follow_counts_trigger
  AFTER INSERT OR DELETE ON user_follows
  FOR EACH ROW
  EXECUTE FUNCTION update_user_follow_counts();

-- Function to update collection design counts
CREATE OR REPLACE FUNCTION update_collection_design_counts()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE user_collections 
    SET design_count = design_count + 1
    WHERE id = NEW.collection_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE user_collections 
    SET design_count = GREATEST(0, design_count - 1)
    WHERE id = OLD.collection_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for collection design counts
CREATE TRIGGER collection_design_counts_trigger
  AFTER INSERT OR DELETE ON collection_designs
  FOR EACH ROW
  EXECUTE FUNCTION update_collection_design_counts();

-- Function to update profile views count
CREATE OR REPLACE FUNCTION update_profile_views_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE profiles 
    SET profile_views = profile_views + 1
    WHERE id = NEW.profile_id;
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for profile views count
CREATE TRIGGER profile_views_count_trigger
  AFTER INSERT ON profile_views
  FOR EACH ROW
  EXECUTE FUNCTION update_profile_views_count();

-- Function to calculate profile completion score
CREATE OR REPLACE FUNCTION calculate_profile_completion_score(user_id UUID)
RETURNS INTEGER AS $$
DECLARE
  score INTEGER := 0;
  profile_record RECORD;
BEGIN
  SELECT * INTO profile_record
  FROM profiles
  WHERE id = user_id;
  
  IF profile_record IS NULL THEN
    RETURN 0;
  END IF;
  
  -- Basic info (40 points)
  IF profile_record.username IS NOT NULL THEN score := score + 10; END IF;
  IF profile_record.display_name IS NOT NULL THEN score := score + 10; END IF;
  IF profile_record.bio IS NOT NULL THEN score := score + 10; END IF;
  IF profile_record.avatar_url IS NOT NULL THEN score := score + 10; END IF;
  
  -- Additional info (30 points)
  IF profile_record.location IS NOT NULL THEN score := score + 10; END IF;
  IF profile_record.website_url IS NOT NULL THEN score := score + 10; END IF;
  IF profile_record.specialties IS NOT NULL AND array_length(profile_record.specialties, 1) > 0 THEN score := score + 10; END IF;
  
  -- Social links (20 points)
  IF profile_record.twitter_handle IS NOT NULL THEN score := score + 7; END IF;
  IF profile_record.instagram_handle IS NOT NULL THEN score := score + 7; END IF;
  IF profile_record.linkedin_url IS NOT NULL THEN score := score + 6; END IF;
  
  -- Activity (10 points)
  IF profile_record.total_designs > 0 THEN score := score + 5; END IF;
  IF profile_record.total_followers > 0 THEN score := score + 5; END IF;
  
  RETURN score;
END;
$$ LANGUAGE plpgsql;

-- Function to update profile completion scores
CREATE OR REPLACE FUNCTION update_profile_completion_scores()
RETURNS VOID AS $$
BEGIN
  UPDATE profiles 
  SET profile_completion_score = calculate_profile_completion_score(id)
  WHERE id IN (
    SELECT id FROM profiles 
    WHERE profile_completion_score != calculate_profile_completion_score(id)
  );
END;
$$ LANGUAGE plpgsql;

-- Function to get user profile with stats
CREATE OR REPLACE FUNCTION get_user_profile(profile_user_id UUID)
RETURNS TABLE(
  id UUID,
  username TEXT,
  display_name TEXT,
  bio TEXT,
  avatar_url TEXT,
  cover_image_url TEXT,
  website_url TEXT,
  location TEXT,
  specialties TEXT[],
  is_verified BOOLEAN,
  is_featured_creator BOOLEAN,
  creator_since TIMESTAMP WITH TIME ZONE,
  total_followers INTEGER,
  total_following INTEGER,
  total_designs INTEGER,
  total_sales INTEGER,
  profile_views INTEGER,
  profile_completion_score INTEGER,
  social_links JSONB,
  achievements JSONB,
  creator_stats JSONB,
  recent_designs JSONB,
  featured_collections JSONB,
  activity_summary JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.username,
    p.display_name,
    p.bio,
    p.avatar_url,
    p.cover_image_url,
    p.website_url,
    p.location,
    p.specialties,
    p.is_verified,
    p.is_featured_creator,
    p.creator_since,
    p.total_followers,
    p.total_following,
    p.total_designs,
    p.total_sales,
    p.profile_views,
    p.profile_completion_score,
    p.social_links,
    p.achievements,
    p.creator_stats,
    -- Recent designs
    (
      SELECT json_agg(json_build_object(
        'id', pd.id,
        'title', pd.title,
        'asset_url', d.asset_url,
        'view_count', pd.view_count,
        'like_count', pd.like_count,
        'created_at', pd.created_at
      ))
      FROM published_designs pd
      JOIN designs d ON pd.design_id = d.id
      WHERE pd.creator_id = profile_user_id
        AND pd.status = 'approved'
      ORDER BY pd.created_at DESC
      LIMIT 6
    ) as recent_designs,
    -- Featured collections
    (
      SELECT json_agg(json_build_object(
        'id', uc.id,
        'name', uc.name,
        'description', uc.description,
        'design_count', uc.design_count,
        'cover_design_url', d.asset_url
      ))
      FROM user_collections uc
      LEFT JOIN published_designs pd ON uc.cover_design_id = pd.id
      LEFT JOIN designs d ON pd.design_id = d.id
      WHERE uc.user_id = profile_user_id
        AND uc.is_public = true
        AND uc.is_featured = true
      ORDER BY uc.sort_order
      LIMIT 3
    ) as featured_collections,
    -- Activity summary
    (
      SELECT json_build_object(
        'total_activities', COUNT(*),
        'recent_activities', json_agg(json_build_object(
          'activity_type', uaf.activity_type,
          'created_at', uaf.created_at,
          'activity_data', uaf.activity_data
        ) ORDER BY uaf.created_at DESC)
      )
      FROM user_activity_feed uaf
      WHERE uaf.user_id = profile_user_id
        AND uaf.is_public = true
      ORDER BY uaf.created_at DESC
      LIMIT 5
    ) as activity_summary
  FROM profiles p
  WHERE p.id = profile_user_id;
END;
$$ LANGUAGE plpgsql;

-- Insert default achievement types
INSERT INTO user_achievements (user_id, achievement_type, title, description, icon_name, progress_target, is_completed)
SELECT 
  id,
  'first_design',
  'First Design',
  'Published your first design',
  'Palette',
  1,
  total_designs > 0
FROM profiles
WHERE NOT EXISTS (
  SELECT 1 FROM user_achievements ua 
  WHERE ua.user_id = profiles.id 
  AND ua.achievement_type = 'first_design'
)
ON CONFLICT (user_id, achievement_type) DO NOTHING;

-- Add trigger to update updated_at timestamps
CREATE OR REPLACE FUNCTION update_user_collections_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER user_collections_updated_at
  BEFORE UPDATE ON user_collections
  FOR EACH ROW
  EXECUTE FUNCTION update_user_collections_updated_at();

CREATE OR REPLACE FUNCTION update_user_messages_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER user_messages_updated_at
  BEFORE UPDATE ON user_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_user_messages_updated_at();

-- Comments for documentation
COMMENT ON TABLE user_follows IS 'Tracks user following relationships for social features';
COMMENT ON TABLE user_collections IS 'User-created collections of designs for organization and sharing';
COMMENT ON TABLE collection_designs IS 'Designs added to user collections';
COMMENT ON TABLE user_achievements IS 'User achievements and progress tracking for gamification';
COMMENT ON TABLE user_badges IS 'Special badges awarded to users for recognition';
COMMENT ON TABLE user_activity_feed IS 'Social activity feed for user actions and updates';
COMMENT ON TABLE user_messages IS 'Direct messaging system between users';
COMMENT ON TABLE profile_views IS 'Analytics for profile page views and engagement';
COMMENT ON FUNCTION get_user_profile IS 'Comprehensive user profile with stats and recent activity';
COMMENT ON FUNCTION calculate_profile_completion_score IS 'Calculates profile completion percentage for user onboarding';
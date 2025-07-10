-- Add design templates system for professional template management

-- Design templates table
CREATE TABLE IF NOT EXISTS design_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  category text NOT NULL CHECK (category IN ('business', 'social', 'print', 'marketing', 'event', 'personal')),
  subcategory text,
  tags text[] DEFAULT '{}',
  thumbnail_url text NOT NULL,
  preview_url text,
  canvas_data text NOT NULL, -- JSON string of Fabric.js canvas state
  dimensions jsonb NOT NULL DEFAULT '{"width": 400, "height": 500}',
  color_palette text[] DEFAULT '{}',
  fonts_used text[] DEFAULT '{}',
  elements_count integer DEFAULT 0,
  difficulty_level text NOT NULL CHECK (difficulty_level IN ('beginner', 'intermediate', 'advanced')) DEFAULT 'intermediate',
  estimated_time integer DEFAULT 15, -- in minutes
  is_premium boolean DEFAULT false,
  is_featured boolean DEFAULT false,
  usage_count integer DEFAULT 0,
  rating real DEFAULT 0,
  rating_count integer DEFAULT 0,
  created_by uuid,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_template_creator FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Template ratings table for user ratings
CREATE TABLE IF NOT EXISTS template_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL,
  user_id uuid NOT NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_rating_template FOREIGN KEY (template_id) REFERENCES design_templates(id) ON DELETE CASCADE,
  CONSTRAINT fk_rating_user FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  UNIQUE(template_id, user_id)
);

-- Template usage tracking
CREATE TABLE IF NOT EXISTS template_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL,
  user_id uuid,
  session_id text,
  usage_type text DEFAULT 'apply' CHECK (usage_type IN ('view', 'apply', 'download', 'favorite')),
  metadata jsonb DEFAULT '{}',
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_usage_template FOREIGN KEY (template_id) REFERENCES design_templates(id) ON DELETE CASCADE,
  CONSTRAINT fk_usage_user FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Template collections for organizing templates
CREATE TABLE IF NOT EXISTS template_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  category text NOT NULL,
  template_count integer DEFAULT 0,
  thumbnail_url text,
  is_featured boolean DEFAULT false,
  is_public boolean DEFAULT true,
  created_by uuid,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_collection_creator FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Template collection items for many-to-many relationship
CREATE TABLE IF NOT EXISTS template_collection_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL,
  template_id uuid NOT NULL,
  sort_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_collection_item_collection FOREIGN KEY (collection_id) REFERENCES template_collections(id) ON DELETE CASCADE,
  CONSTRAINT fk_collection_item_template FOREIGN KEY (template_id) REFERENCES design_templates(id) ON DELETE CASCADE,
  UNIQUE(collection_id, template_id)
);

-- User template favorites
CREATE TABLE IF NOT EXISTS user_template_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  template_id uuid NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_favorite_user FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT fk_favorite_template FOREIGN KEY (template_id) REFERENCES design_templates(id) ON DELETE CASCADE,
  UNIQUE(user_id, template_id)
);

-- Create indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_design_templates_category ON design_templates(category);
CREATE INDEX IF NOT EXISTS idx_design_templates_subcategory ON design_templates(subcategory);
CREATE INDEX IF NOT EXISTS idx_design_templates_difficulty ON design_templates(difficulty_level);
CREATE INDEX IF NOT EXISTS idx_design_templates_premium ON design_templates(is_premium);
CREATE INDEX IF NOT EXISTS idx_design_templates_featured ON design_templates(is_featured);
CREATE INDEX IF NOT EXISTS idx_design_templates_usage_count ON design_templates(usage_count);
CREATE INDEX IF NOT EXISTS idx_design_templates_rating ON design_templates(rating);
CREATE INDEX IF NOT EXISTS idx_design_templates_created_by ON design_templates(created_by);
CREATE INDEX IF NOT EXISTS idx_design_templates_created_at ON design_templates(created_at);
CREATE INDEX IF NOT EXISTS idx_design_templates_tags ON design_templates USING gin(tags);
CREATE INDEX IF NOT EXISTS idx_design_templates_color_palette ON design_templates USING gin(color_palette);
CREATE INDEX IF NOT EXISTS idx_design_templates_fonts_used ON design_templates USING gin(fonts_used);

CREATE INDEX IF NOT EXISTS idx_template_ratings_template_id ON template_ratings(template_id);
CREATE INDEX IF NOT EXISTS idx_template_ratings_user_id ON template_ratings(user_id);
CREATE INDEX IF NOT EXISTS idx_template_ratings_rating ON template_ratings(rating);

CREATE INDEX IF NOT EXISTS idx_template_usage_template_id ON template_usage(template_id);
CREATE INDEX IF NOT EXISTS idx_template_usage_user_id ON template_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_template_usage_type ON template_usage(usage_type);
CREATE INDEX IF NOT EXISTS idx_template_usage_created_at ON template_usage(created_at);

CREATE INDEX IF NOT EXISTS idx_template_collections_category ON template_collections(category);
CREATE INDEX IF NOT EXISTS idx_template_collections_featured ON template_collections(is_featured);
CREATE INDEX IF NOT EXISTS idx_template_collections_public ON template_collections(is_public);
CREATE INDEX IF NOT EXISTS idx_template_collections_created_by ON template_collections(created_by);

CREATE INDEX IF NOT EXISTS idx_template_collection_items_collection_id ON template_collection_items(collection_id);
CREATE INDEX IF NOT EXISTS idx_template_collection_items_template_id ON template_collection_items(template_id);
CREATE INDEX IF NOT EXISTS idx_template_collection_items_sort_order ON template_collection_items(sort_order);

CREATE INDEX IF NOT EXISTS idx_user_template_favorites_user_id ON user_template_favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_user_template_favorites_template_id ON user_template_favorites(template_id);

-- Enable RLS on all tables
ALTER TABLE design_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_collection_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_template_favorites ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for design_templates
CREATE POLICY "Anyone can view public templates" ON design_templates
  FOR SELECT USING (true);

CREATE POLICY "Users can create templates" ON design_templates
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own templates" ON design_templates
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "Users can delete their own templates" ON design_templates
  FOR DELETE USING (auth.uid() = created_by);

-- Create RLS policies for template_ratings
CREATE POLICY "Anyone can view ratings" ON template_ratings
  FOR SELECT USING (true);

CREATE POLICY "Users can create ratings" ON template_ratings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ratings" ON template_ratings
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own ratings" ON template_ratings
  FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for template_usage
CREATE POLICY "Users can view their own usage" ON template_usage
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create usage records" ON template_usage
  FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Create RLS policies for template_collections
CREATE POLICY "Anyone can view public collections" ON template_collections
  FOR SELECT USING (is_public = true OR auth.uid() = created_by);

CREATE POLICY "Users can create collections" ON template_collections
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own collections" ON template_collections
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "Users can delete their own collections" ON template_collections
  FOR DELETE USING (auth.uid() = created_by);

-- Create RLS policies for template_collection_items
CREATE POLICY "Users can view collection items for accessible collections" ON template_collection_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM template_collections tc 
      WHERE tc.id = collection_id 
      AND (tc.is_public = true OR tc.created_by = auth.uid())
    )
  );

CREATE POLICY "Users can manage items in their own collections" ON template_collection_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM template_collections tc 
      WHERE tc.id = collection_id 
      AND tc.created_by = auth.uid()
    )
  );

-- Create RLS policies for user_template_favorites
CREATE POLICY "Users can manage their own favorites" ON user_template_favorites
  FOR ALL USING (auth.uid() = user_id);

-- Create functions for template management

-- Function to update template rating
CREATE OR REPLACE FUNCTION update_template_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE design_templates 
  SET 
    rating = (
      SELECT COALESCE(AVG(rating), 0) 
      FROM template_ratings 
      WHERE template_id = COALESCE(NEW.template_id, OLD.template_id)
    ),
    rating_count = (
      SELECT COUNT(*) 
      FROM template_ratings 
      WHERE template_id = COALESCE(NEW.template_id, OLD.template_id)
    ),
    updated_at = timezone('utc'::text, now())
  WHERE id = COALESCE(NEW.template_id, OLD.template_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create trigger for template rating updates
CREATE TRIGGER update_template_rating_trigger
  AFTER INSERT OR UPDATE OR DELETE ON template_ratings
  FOR EACH ROW
  EXECUTE FUNCTION update_template_rating();

-- Function to increment template usage count
CREATE OR REPLACE FUNCTION increment_template_usage(template_uuid uuid)
RETURNS void AS $$
BEGIN
  UPDATE design_templates 
  SET 
    usage_count = usage_count + 1,
    updated_at = timezone('utc'::text, now())
  WHERE id = template_uuid;
END;
$$ LANGUAGE plpgsql;

-- Function to update template collection count
CREATE OR REPLACE FUNCTION update_template_collection_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE template_collections 
    SET 
      template_count = template_count + 1,
      updated_at = timezone('utc'::text, now())
    WHERE id = NEW.collection_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE template_collections 
    SET 
      template_count = template_count - 1,
      updated_at = timezone('utc'::text, now())
    WHERE id = OLD.collection_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for template collection count
CREATE TRIGGER update_template_collection_count_trigger
  AFTER INSERT OR DELETE ON template_collection_items
  FOR EACH ROW
  EXECUTE FUNCTION update_template_collection_count();

-- Create triggers for updated_at
CREATE TRIGGER update_design_templates_updated_at
  BEFORE UPDATE ON design_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_template_ratings_updated_at
  BEFORE UPDATE ON template_ratings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_template_collections_updated_at
  BEFORE UPDATE ON template_collections
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert sample template data
INSERT INTO design_templates (
  name, description, category, subcategory, tags, thumbnail_url, preview_url, canvas_data,
  dimensions, color_palette, fonts_used, elements_count, difficulty_level, estimated_time,
  is_featured, rating, usage_count
) VALUES
  (
    'Modern Business Card',
    'Clean and professional business card template',
    'business',
    'business-cards',
    ARRAY['business', 'professional', 'minimal', 'corporate'],
    '/templates/thumbnails/business-card-1.jpg',
    '/templates/previews/business-card-1.jpg',
    '{"version":"5.3.0","objects":[{"type":"rect","version":"5.3.0","originX":"left","originY":"top","left":50,"top":50,"width":300,"height":180,"fill":"#ffffff","stroke":"#cccccc","strokeWidth":1}]}',
    '{"width": 400, "height": 250}',
    ARRAY['#ffffff', '#333333', '#0066cc'],
    ARRAY['Arial', 'Helvetica'],
    5,
    'beginner',
    10,
    true,
    4.8,
    1250
  ),
  (
    'Social Media Post - Instagram',
    'Eye-catching Instagram post template',
    'social',
    'instagram',
    ARRAY['social', 'instagram', 'colorful', 'modern'],
    '/templates/thumbnails/instagram-post-1.jpg',
    '/templates/previews/instagram-post-1.jpg',
    '{"version":"5.3.0","objects":[{"type":"rect","version":"5.3.0","originX":"left","originY":"top","left":0,"top":0,"width":400,"height":400,"fill":"linear-gradient(45deg, #ff6b6b, #4ecdc4)"}]}',
    '{"width": 400, "height": 400}',
    ARRAY['#ff6b6b', '#4ecdc4', '#ffffff'],
    ARRAY['Montserrat', 'Open Sans'],
    8,
    'intermediate',
    15,
    true,
    4.6,
    980
  ),
  (
    'Event Flyer - Concert',
    'Dynamic concert flyer template',
    'event',
    'concerts',
    ARRAY['event', 'concert', 'music', 'dynamic'],
    '/templates/thumbnails/concert-flyer-1.jpg',
    '/templates/previews/concert-flyer-1.jpg',
    '{"version":"5.3.0","objects":[{"type":"rect","version":"5.3.0","originX":"left","originY":"top","left":0,"top":0,"width":400,"height":600,"fill":"#1a1a1a"}]}',
    '{"width": 400, "height": 600}',
    ARRAY['#1a1a1a', '#ff0066', '#00ffff'],
    ARRAY['Bebas Neue', 'Roboto'],
    12,
    'advanced',
    25,
    false,
    4.4,
    750
  ),
  (
    'Marketing Presentation',
    'Professional presentation template',
    'marketing',
    'presentations',
    ARRAY['marketing', 'presentation', 'professional', 'corporate'],
    '/templates/thumbnails/marketing-presentation-1.jpg',
    '/templates/previews/marketing-presentation-1.jpg',
    '{"version":"5.3.0","objects":[{"type":"rect","version":"5.3.0","originX":"left","originY":"top","left":0,"top":0,"width":800,"height":600,"fill":"#f8f9fa"}]}',
    '{"width": 800, "height": 600}',
    ARRAY['#f8f9fa', '#343a40', '#007bff'],
    ARRAY['Source Sans Pro', 'Georgia'],
    15,
    'intermediate',
    30,
    true,
    4.7,
    1100
  ),
  (
    'Print Poster - Minimalist',
    'Clean minimalist poster design',
    'print',
    'posters',
    ARRAY['print', 'poster', 'minimalist', 'clean'],
    '/templates/thumbnails/minimalist-poster-1.jpg',
    '/templates/previews/minimalist-poster-1.jpg',
    '{"version":"5.3.0","objects":[{"type":"rect","version":"5.3.0","originX":"left","originY":"top","left":0,"top":0,"width":400,"height":600,"fill":"#ffffff"}]}',
    '{"width": 400, "height": 600}',
    ARRAY['#ffffff', '#000000', '#ff6b35'],
    ARRAY['Helvetica Neue', 'Times'],
    6,
    'beginner',
    12,
    false,
    4.5,
    680
  ),
  (
    'Personal Blog Header',
    'Creative blog header template',
    'personal',
    'blog',
    ARRAY['personal', 'blog', 'creative', 'header'],
    '/templates/thumbnails/blog-header-1.jpg',
    '/templates/previews/blog-header-1.jpg',
    '{"version":"5.3.0","objects":[{"type":"rect","version":"5.3.0","originX":"left","originY":"top","left":0,"top":0,"width":800,"height":200,"fill":"linear-gradient(135deg, #667eea, #764ba2)"}]}',
    '{"width": 800, "height": 200}',
    ARRAY['#667eea', '#764ba2', '#ffffff'],
    ARRAY['Playfair Display', 'Lato'],
    9,
    'intermediate',
    18,
    false,
    4.3,
    520
  )
ON CONFLICT DO NOTHING;

-- Insert sample template collections
INSERT INTO template_collections (name, description, category, is_featured, template_count) VALUES
  ('Business Essentials', 'Essential templates for business professionals', 'business', true, 0),
  ('Social Media Pack', 'Complete social media template collection', 'social', true, 0),
  ('Event Promotion', 'Templates for promoting events and concerts', 'event', false, 0),
  ('Marketing Materials', 'Professional marketing and presentation templates', 'marketing', true, 0),
  ('Print Ready', 'High-quality templates ready for print', 'print', false, 0),
  ('Personal Branding', 'Templates for personal brand building', 'personal', false, 0)
ON CONFLICT DO NOTHING;

-- Grant permissions to authenticated users
GRANT ALL ON design_templates TO authenticated;
GRANT ALL ON template_ratings TO authenticated;
GRANT ALL ON template_usage TO authenticated;
GRANT ALL ON template_collections TO authenticated;
GRANT ALL ON template_collection_items TO authenticated;
GRANT ALL ON user_template_favorites TO authenticated;

-- Grant permissions for sequences
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
-- Add asset library tables for comprehensive asset management

-- Asset library table for storing all types of assets
CREATE TABLE IF NOT EXISTS asset_library (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('icon', 'graphic', 'shape', 'uploaded', 'vector')),
  category text NOT NULL,
  subcategory text,
  tags text[] DEFAULT '{}',
  file_url text NOT NULL,
  thumbnail_url text NOT NULL,
  preview_url text,
  file_type text NOT NULL CHECK (file_type IN ('svg', 'png', 'jpg', 'webp')),
  file_size integer NOT NULL,
  dimensions jsonb NOT NULL DEFAULT '{"width": 100, "height": 100}',
  metadata jsonb DEFAULT '{}',
  user_id uuid,
  is_public boolean DEFAULT true,
  download_count integer DEFAULT 0,
  like_count integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_asset_user FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Asset collections table for organizing assets
CREATE TABLE IF NOT EXISTS asset_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  category text NOT NULL,
  asset_count integer DEFAULT 0,
  thumbnail_url text,
  user_id uuid,
  is_featured boolean DEFAULT false,
  is_public boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_collection_user FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Asset collection items table for many-to-many relationship
CREATE TABLE IF NOT EXISTS asset_collection_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL,
  asset_id uuid NOT NULL,
  sort_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_collection_item_collection FOREIGN KEY (collection_id) REFERENCES asset_collections(id) ON DELETE CASCADE,
  CONSTRAINT fk_collection_item_asset FOREIGN KEY (asset_id) REFERENCES asset_library(id) ON DELETE CASCADE,
  UNIQUE(collection_id, asset_id)
);

-- Stock photo downloads table for tracking downloads
CREATE TABLE IF NOT EXISTS stock_photo_downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  photo_id text NOT NULL,
  photo_source text NOT NULL,
  photographer text,
  download_url text,
  user_id uuid,
  downloaded_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_stock_download_user FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- App settings table for storing API keys and configuration
CREATE TABLE IF NOT EXISTS app_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value text NOT NULL,
  description text,
  is_public boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_asset_library_type ON asset_library(type);
CREATE INDEX IF NOT EXISTS idx_asset_library_category ON asset_library(category);
CREATE INDEX IF NOT EXISTS idx_asset_library_user_id ON asset_library(user_id);
CREATE INDEX IF NOT EXISTS idx_asset_library_is_public ON asset_library(is_public);
CREATE INDEX IF NOT EXISTS idx_asset_library_download_count ON asset_library(download_count);
CREATE INDEX IF NOT EXISTS idx_asset_library_created_at ON asset_library(created_at);
CREATE INDEX IF NOT EXISTS idx_asset_library_tags ON asset_library USING gin(tags);

CREATE INDEX IF NOT EXISTS idx_asset_collections_category ON asset_collections(category);
CREATE INDEX IF NOT EXISTS idx_asset_collections_user_id ON asset_collections(user_id);
CREATE INDEX IF NOT EXISTS idx_asset_collections_is_featured ON asset_collections(is_featured);
CREATE INDEX IF NOT EXISTS idx_asset_collections_is_public ON asset_collections(is_public);

CREATE INDEX IF NOT EXISTS idx_asset_collection_items_collection_id ON asset_collection_items(collection_id);
CREATE INDEX IF NOT EXISTS idx_asset_collection_items_asset_id ON asset_collection_items(asset_id);
CREATE INDEX IF NOT EXISTS idx_asset_collection_items_sort_order ON asset_collection_items(sort_order);

CREATE INDEX IF NOT EXISTS idx_stock_photo_downloads_user_id ON stock_photo_downloads(user_id);
CREATE INDEX IF NOT EXISTS idx_stock_photo_downloads_photo_id ON stock_photo_downloads(photo_id);
CREATE INDEX IF NOT EXISTS idx_stock_photo_downloads_downloaded_at ON stock_photo_downloads(downloaded_at);

CREATE INDEX IF NOT EXISTS idx_app_settings_key ON app_settings(key);

-- Enable RLS on all tables
ALTER TABLE asset_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE asset_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE asset_collection_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_photo_downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for asset_library
CREATE POLICY "Users can view public assets or their own assets" ON asset_library
  FOR SELECT USING (
    is_public = true OR 
    auth.uid() = user_id
  );

CREATE POLICY "Users can insert their own assets" ON asset_library
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own assets" ON asset_library
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own assets" ON asset_library
  FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for asset_collections
CREATE POLICY "Users can view public collections or their own collections" ON asset_collections
  FOR SELECT USING (
    is_public = true OR 
    auth.uid() = user_id
  );

CREATE POLICY "Users can insert their own collections" ON asset_collections
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own collections" ON asset_collections
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own collections" ON asset_collections
  FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for asset_collection_items
CREATE POLICY "Users can view collection items for accessible collections" ON asset_collection_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM asset_collections ac 
      WHERE ac.id = collection_id 
      AND (ac.is_public = true OR ac.user_id = auth.uid())
    )
  );

CREATE POLICY "Users can manage items in their own collections" ON asset_collection_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM asset_collections ac 
      WHERE ac.id = collection_id 
      AND ac.user_id = auth.uid()
    )
  );

-- Create RLS policies for stock_photo_downloads
CREATE POLICY "Users can view their own downloads" ON stock_photo_downloads
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own downloads" ON stock_photo_downloads
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create RLS policies for app_settings
CREATE POLICY "Anyone can view public settings" ON app_settings
  FOR SELECT USING (is_public = true);

-- Create functions for asset management

-- Function to update asset collection count
CREATE OR REPLACE FUNCTION update_asset_collection_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE asset_collections 
    SET asset_count = asset_count + 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = NEW.collection_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE asset_collections 
    SET asset_count = asset_count - 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = OLD.collection_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for asset collection count
CREATE TRIGGER update_asset_collection_count_trigger
  AFTER INSERT OR DELETE ON asset_collection_items
  FOR EACH ROW
  EXECUTE FUNCTION update_asset_collection_count();

-- Function to update asset download count
CREATE OR REPLACE FUNCTION increment_asset_download_count(asset_uuid uuid)
RETURNS void AS $$
BEGIN
  UPDATE asset_library 
  SET download_count = download_count + 1,
      updated_at = timezone('utc'::text, now())
  WHERE id = asset_uuid;
END;
$$ LANGUAGE plpgsql;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_asset_library_updated_at
  BEFORE UPDATE ON asset_library
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_asset_collections_updated_at
  BEFORE UPDATE ON asset_collections
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_app_settings_updated_at
  BEFORE UPDATE ON app_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert some default app settings
INSERT INTO app_settings (key, value, description, is_public) VALUES
  ('unsplash_access_key', '', 'Unsplash API access key for stock photos', false),
  ('pexels_access_key', '', 'Pexels API access key for stock photos', false),
  ('asset_library_enabled', 'true', 'Enable asset library functionality', true),
  ('max_upload_size', '50000000', 'Maximum file size for asset uploads (50MB)', true),
  ('supported_file_types', 'png,jpg,jpeg,webp,svg', 'Supported file types for asset uploads', true)
ON CONFLICT (key) DO NOTHING;

-- Insert some sample asset categories and featured collections
INSERT INTO asset_collections (name, description, category, is_featured, is_public) VALUES
  ('Essential Icons', 'Basic icons for everyday use', 'icons', true, true),
  ('Business Graphics', 'Professional graphics for business presentations', 'graphics', true, true),
  ('Geometric Shapes', 'Clean geometric shapes and patterns', 'shapes', true, true),
  ('Nature Elements', 'Trees, leaves, and natural design elements', 'nature', true, true),
  ('Technology Icons', 'Modern tech and digital icons', 'technology', true, true),
  ('Social Media Graphics', 'Graphics optimized for social media platforms', 'social', true, true)
ON CONFLICT DO NOTHING;

-- Grant permissions to authenticated users
GRANT ALL ON asset_library TO authenticated;
GRANT ALL ON asset_collections TO authenticated;
GRANT ALL ON asset_collection_items TO authenticated;
GRANT ALL ON stock_photo_downloads TO authenticated;
GRANT SELECT ON app_settings TO authenticated;

-- Grant permissions for sequences
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
-- Create Printify product cache table for instant loading
CREATE TABLE IF NOT EXISTS printify_product_cache (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  printify_id INTEGER NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  brand TEXT,
  model TEXT,
  images JSONB DEFAULT '[]'::jsonb,
  variants JSONB DEFAULT '[]'::jsonb,
  print_areas JSONB DEFAULT '[]'::jsonb,
  print_providers JSONB DEFAULT '[]'::jsonb,
  tags TEXT[] DEFAULT '{}',
  base_price DECIMAL(10,2),
  is_available BOOLEAN DEFAULT true,
  popularity_score INTEGER DEFAULT 0,
  category TEXT,
  blueprint_id INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  cached_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_printify_cache_printify_id ON printify_product_cache(printify_id);
CREATE INDEX IF NOT EXISTS idx_printify_cache_available ON printify_product_cache(is_available);
CREATE INDEX IF NOT EXISTS idx_printify_cache_category ON printify_product_cache(category);
CREATE INDEX IF NOT EXISTS idx_printify_cache_popularity ON printify_product_cache(popularity_score DESC);
CREATE INDEX IF NOT EXISTS idx_printify_cache_cached_at ON printify_product_cache(cached_at);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_printify_cache_updated_at 
    BEFORE UPDATE ON printify_product_cache 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample popular products for immediate use
INSERT INTO printify_product_cache (
  printify_id, title, description, brand, model, category, blueprint_id, 
  base_price, popularity_score, is_available, tags,
  variants, print_areas, images
) VALUES 
(
  5, 
  'Unisex Heavy Cotton Tee', 
  'Classic fit, comfortable cotton t-shirt perfect for custom designs',
  'Gildan',
  '18000',
  'T-Shirts',
  5,
  19.99,
  100,
  true,
  ARRAY['unisex', 'cotton', 'classic', 'bestseller'],
  '[
    {"id": 1, "title": "S / Black", "price": 19.99, "options": {"size": "S", "color": "Black"}},
    {"id": 2, "title": "M / Black", "price": 19.99, "options": {"size": "M", "color": "Black"}},
    {"id": 3, "title": "L / Black", "price": 19.99, "options": {"size": "L", "color": "Black"}},
    {"id": 4, "title": "XL / Black", "price": 19.99, "options": {"size": "XL", "color": "Black"}},
    {"id": 5, "title": "S / White", "price": 19.99, "options": {"size": "S", "color": "White"}},
    {"id": 6, "title": "M / White", "price": 19.99, "options": {"size": "M", "color": "White"}},
    {"id": 7, "title": "L / White", "price": 19.99, "options": {"size": "L", "color": "White"}},
    {"id": 8, "title": "XL / White", "price": 19.99, "options": {"size": "XL", "color": "White"}}
  ]'::jsonb,
  '["front", "back"]'::jsonb,
  '[{"src": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop", "alt": "Black T-Shirt"}]'::jsonb
),
(
  146,
  'Premium Heavyweight Tee',
  'High-quality heavyweight cotton t-shirt with superior durability',
  'Bella+Canvas',
  '3001',
  'T-Shirts', 
  146,
  24.99,
  90,
  true,
  ARRAY['premium', 'heavyweight', 'durable', 'bella-canvas'],
  '[
    {"id": 20, "title": "S / Black", "price": 24.99, "options": {"size": "S", "color": "Black"}},
    {"id": 21, "title": "M / Black", "price": 24.99, "options": {"size": "M", "color": "Black"}},
    {"id": 22, "title": "L / Black", "price": 24.99, "options": {"size": "L", "color": "Black"}},
    {"id": 23, "title": "XL / Black", "price": 24.99, "options": {"size": "XL", "color": "Black"}}
  ]'::jsonb,
  '["front", "back"]'::jsonb,
  '[{"src": "https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop", "alt": "Premium T-Shirt"}]'::jsonb
);

-- Enable Row Level Security
ALTER TABLE printify_product_cache ENABLE ROW LEVEL SECURITY;

-- Create policy for public read access (products are public)
CREATE POLICY "Public read access for product cache" 
ON printify_product_cache FOR SELECT 
TO PUBLIC 
USING (true);

-- Create policy for service role to manage cache
CREATE POLICY "Service role can manage product cache" 
ON printify_product_cache FOR ALL 
TO service_role 
USING (true);
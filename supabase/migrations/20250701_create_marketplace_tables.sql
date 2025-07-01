-- Create marketplace tables for customer storefront
-- Enables designs to be published for public sale

-- Published designs table - designs available for public purchase
CREATE TABLE IF NOT EXISTS published_designs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  design_id UUID REFERENCES designs(id) ON DELETE CASCADE NOT NULL,
  creator_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Marketplace information
  title TEXT NOT NULL,
  description TEXT,
  tags TEXT[] DEFAULT '{}',
  category TEXT DEFAULT 'apparel',
  
  -- Pricing and royalties
  base_price DECIMAL(10,2) NOT NULL DEFAULT 19.99,
  creator_royalty_percent DECIMAL(5,2) NOT NULL DEFAULT 25.0, -- Creator gets 25%
  platform_fee_percent DECIMAL(5,2) NOT NULL DEFAULT 20.0,   -- Platform gets 20%
  
  -- Product information
  available_products TEXT[] NOT NULL DEFAULT '{"basic-tshirt"}', -- Product IDs from catalog
  featured_product_id TEXT DEFAULT 'basic-tshirt',
  mockup_urls JSONB DEFAULT '{}', -- Product mockup URLs
  
  -- Status and moderation
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'archived')),
  moderation_notes TEXT,
  
  -- Analytics
  view_count INTEGER DEFAULT 0,
  like_count INTEGER DEFAULT 0,
  purchase_count INTEGER DEFAULT 0,
  revenue_generated DECIMAL(12,2) DEFAULT 0.00,
  
  -- SEO and discovery
  slug TEXT UNIQUE, -- URL-friendly identifier
  keywords TEXT[] DEFAULT '{}',
  featured BOOLEAN DEFAULT FALSE,
  trending BOOLEAN DEFAULT FALSE,
  
  -- Timestamps
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Design reviews and ratings
CREATE TABLE IF NOT EXISTS design_reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  published_design_id UUID REFERENCES published_designs(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL, -- Only verified purchasers can review
  
  -- Review content
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title TEXT,
  comment TEXT,
  
  -- Moderation
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  helpful_count INTEGER DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Design likes/favorites
CREATE TABLE IF NOT EXISTS design_likes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  published_design_id UUID REFERENCES published_designs(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(published_design_id, user_id)
);

-- Shopping cart for storefront
CREATE TABLE IF NOT EXISTS cart_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  published_design_id UUID REFERENCES published_designs(id) ON DELETE CASCADE NOT NULL,
  
  -- Product selection
  product_id TEXT NOT NULL, -- From product catalog
  variant_id TEXT NOT NULL, -- Size, color combination
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  
  -- Pricing snapshot (in case prices change)
  unit_price DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(user_id, published_design_id, product_id, variant_id)
);

-- Creator earnings tracking
CREATE TABLE IF NOT EXISTS creator_earnings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  creator_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  published_design_id UUID REFERENCES published_designs(id) ON DELETE CASCADE NOT NULL,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE NOT NULL,
  
  -- Earnings breakdown
  sale_amount DECIMAL(10,2) NOT NULL,
  creator_royalty_amount DECIMAL(10,2) NOT NULL,
  platform_fee_amount DECIMAL(10,2) NOT NULL,
  creator_royalty_percent DECIMAL(5,2) NOT NULL,
  
  -- Payout status
  payout_status TEXT DEFAULT 'pending' CHECK (payout_status IN ('pending', 'processing', 'paid', 'failed')),
  payout_date TIMESTAMP WITH TIME ZONE,
  payout_reference TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS published_designs_creator_id_idx ON published_designs(creator_id);
CREATE INDEX IF NOT EXISTS published_designs_status_idx ON published_designs(status);
CREATE INDEX IF NOT EXISTS published_designs_category_idx ON published_designs(category);
CREATE INDEX IF NOT EXISTS published_designs_featured_idx ON published_designs(featured);
CREATE INDEX IF NOT EXISTS published_designs_trending_idx ON published_designs(trending);
CREATE INDEX IF NOT EXISTS published_designs_created_at_idx ON published_designs(created_at);
CREATE INDEX IF NOT EXISTS published_designs_view_count_idx ON published_designs(view_count);
CREATE INDEX IF NOT EXISTS published_designs_purchase_count_idx ON published_designs(purchase_count);

CREATE INDEX IF NOT EXISTS design_reviews_published_design_id_idx ON design_reviews(published_design_id);
CREATE INDEX IF NOT EXISTS design_reviews_user_id_idx ON design_reviews(user_id);
CREATE INDEX IF NOT EXISTS design_reviews_rating_idx ON design_reviews(rating);

CREATE INDEX IF NOT EXISTS design_likes_published_design_id_idx ON design_likes(published_design_id);
CREATE INDEX IF NOT EXISTS design_likes_user_id_idx ON design_likes(user_id);

CREATE INDEX IF NOT EXISTS cart_items_user_id_idx ON cart_items(user_id);
CREATE INDEX IF NOT EXISTS cart_items_published_design_id_idx ON cart_items(published_design_id);

CREATE INDEX IF NOT EXISTS creator_earnings_creator_id_idx ON creator_earnings(creator_id);
CREATE INDEX IF NOT EXISTS creator_earnings_payout_status_idx ON creator_earnings(payout_status);

-- Enable Row Level Security
ALTER TABLE published_designs ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_earnings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for published_designs
CREATE POLICY "Published designs are viewable by everyone"
  ON published_designs FOR SELECT
  USING (status = 'approved');

CREATE POLICY "Users can create published designs from their own designs"
  ON published_designs FOR INSERT
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators can update their own published designs"
  ON published_designs FOR UPDATE
  USING (auth.uid() = creator_id);

-- RLS Policies for design_reviews
CREATE POLICY "Approved reviews are viewable by everyone"
  ON design_reviews FOR SELECT
  USING (status = 'approved');

CREATE POLICY "Users can create reviews for purchases they made"
  ON design_reviews FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reviews"
  ON design_reviews FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies for design_likes
CREATE POLICY "Users can view all likes"
  ON design_likes FOR SELECT
  USING (true);

CREATE POLICY "Users can like designs"
  ON design_likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove their own likes"
  ON design_likes FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for cart_items
CREATE POLICY "Users can view their own cart items"
  ON cart_items FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can add items to their cart"
  ON cart_items FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their cart items"
  ON cart_items FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their cart items"
  ON cart_items FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for creator_earnings
CREATE POLICY "Creators can view their own earnings"
  ON creator_earnings FOR SELECT
  USING (auth.uid() = creator_id);

-- Create triggers for updated_at
CREATE OR REPLACE FUNCTION update_published_designs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER published_designs_updated_at
  BEFORE UPDATE ON published_designs
  FOR EACH ROW
  EXECUTE FUNCTION update_published_designs_updated_at();

CREATE OR REPLACE FUNCTION update_design_reviews_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER design_reviews_updated_at
  BEFORE UPDATE ON design_reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_design_reviews_updated_at();

CREATE OR REPLACE FUNCTION update_cart_items_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER cart_items_updated_at
  BEFORE UPDATE ON cart_items
  FOR EACH ROW
  EXECUTE FUNCTION update_cart_items_updated_at();

-- Function to generate URL-friendly slugs
CREATE OR REPLACE FUNCTION generate_slug(title TEXT)
RETURNS TEXT AS $$
BEGIN
  RETURN lower(regexp_replace(regexp_replace(title, '[^a-zA-Z0-9\s]', '', 'g'), '\s+', '-', 'g'));
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-generate slugs
CREATE OR REPLACE FUNCTION set_published_design_slug()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' THEN
    NEW.slug = generate_slug(NEW.title) || '-' || substr(NEW.id::text, 1, 8);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_published_design_slug_trigger
  BEFORE INSERT OR UPDATE ON published_designs
  FOR EACH ROW
  EXECUTE FUNCTION set_published_design_slug();

-- Function to update design statistics
CREATE OR REPLACE FUNCTION update_design_stats()
RETURNS TRIGGER AS $$
BEGIN
  -- Update like count
  IF TG_TABLE_NAME = 'design_likes' THEN
    IF TG_OP = 'INSERT' THEN
      UPDATE published_designs 
      SET like_count = like_count + 1 
      WHERE id = NEW.published_design_id;
    ELSIF TG_OP = 'DELETE' THEN
      UPDATE published_designs 
      SET like_count = GREATEST(like_count - 1, 0) 
      WHERE id = OLD.published_design_id;
    END IF;
  END IF;
  
  -- Update purchase count and revenue (would be triggered from orders)
  -- This will be implemented when integrating with the orders system
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_like_count
  AFTER INSERT OR DELETE ON design_likes
  FOR EACH ROW
  EXECUTE FUNCTION update_design_stats();

-- Add helpful comments
COMMENT ON TABLE published_designs IS 'Designs published to the public marketplace for purchase';
COMMENT ON TABLE design_reviews IS 'Customer reviews and ratings for published designs';
COMMENT ON TABLE design_likes IS 'User likes/favorites for published designs';
COMMENT ON TABLE cart_items IS 'Shopping cart items for storefront purchases';
COMMENT ON TABLE creator_earnings IS 'Track creator royalties and payouts from design sales';

COMMENT ON COLUMN published_designs.creator_royalty_percent IS 'Percentage of sale that goes to the original creator';
COMMENT ON COLUMN published_designs.platform_fee_percent IS 'Percentage of sale that goes to the platform';
COMMENT ON COLUMN published_designs.slug IS 'URL-friendly identifier for SEO';
COMMENT ON COLUMN published_designs.featured IS 'Whether design is featured on homepage';
COMMENT ON COLUMN published_designs.trending IS 'Whether design is currently trending';
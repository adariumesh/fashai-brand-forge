-- Add search functions for advanced marketplace search
-- This migration adds support for autocomplete, search suggestions, and enhanced search capabilities

-- Create full-text search index for published designs
CREATE INDEX IF NOT EXISTS idx_published_designs_fts ON published_designs 
USING gin(to_tsvector('english', title || ' ' || description || ' ' || array_to_string(tags, ' ')));

-- Create search suggestions function
CREATE OR REPLACE FUNCTION get_search_suggestions(
  search_query TEXT,
  suggestion_limit INTEGER DEFAULT 10
)
RETURNS TABLE(
  suggestion TEXT,
  suggestion_type TEXT,
  frequency INTEGER
) AS $$
BEGIN
  RETURN QUERY
  WITH title_suggestions AS (
    SELECT 
      title as suggestion,
      'title' as suggestion_type,
      view_count as frequency
    FROM published_designs
    WHERE status = 'approved'
      AND title ILIKE '%' || search_query || '%'
    ORDER BY view_count DESC
    LIMIT suggestion_limit / 3
  ),
  tag_suggestions AS (
    SELECT 
      unnest(tags) as suggestion,
      'tag' as suggestion_type,
      COUNT(*)::INTEGER as frequency
    FROM published_designs
    WHERE status = 'approved'
      AND tags && ARRAY[search_query]
      OR EXISTS (
        SELECT 1 FROM unnest(tags) as tag 
        WHERE tag ILIKE '%' || search_query || '%'
      )
    GROUP BY unnest(tags)
    ORDER BY frequency DESC
    LIMIT suggestion_limit / 3
  ),
  category_suggestions AS (
    SELECT 
      category as suggestion,
      'category' as suggestion_type,
      COUNT(*)::INTEGER as frequency
    FROM published_designs
    WHERE status = 'approved'
      AND category ILIKE '%' || search_query || '%'
    GROUP BY category
    ORDER BY frequency DESC
    LIMIT suggestion_limit / 3
  )
  SELECT * FROM title_suggestions
  UNION ALL
  SELECT * FROM tag_suggestions
  UNION ALL
  SELECT * FROM category_suggestions
  ORDER BY frequency DESC
  LIMIT suggestion_limit;
END;
$$ LANGUAGE plpgsql;

-- Create advanced search function with ranking
CREATE OR REPLACE FUNCTION advanced_search_designs(
  search_query TEXT DEFAULT NULL,
  search_category TEXT DEFAULT NULL,
  search_tags TEXT[] DEFAULT NULL,
  min_price DECIMAL DEFAULT NULL,
  max_price DECIMAL DEFAULT NULL,
  min_rating DECIMAL DEFAULT NULL,
  sort_by TEXT DEFAULT 'relevance',
  page_limit INTEGER DEFAULT 12,
  page_offset INTEGER DEFAULT 0
)
RETURNS TABLE(
  design_id UUID,
  title TEXT,
  description TEXT,
  category TEXT,
  tags TEXT[],
  base_price DECIMAL,
  view_count INTEGER,
  like_count INTEGER,
  purchase_count INTEGER,
  avg_rating DECIMAL,
  rating_count INTEGER,
  creator_username TEXT,
  asset_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  relevance_score DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  WITH design_ratings AS (
    SELECT 
      pd.id,
      COALESCE(AVG(dr.rating), 0) as avg_rating,
      COUNT(dr.rating) as rating_count
    FROM published_designs pd
    LEFT JOIN design_reviews dr ON pd.id = dr.published_design_id 
      AND dr.status = 'approved'
    WHERE pd.status = 'approved'
    GROUP BY pd.id
  ),
  design_likes AS (
    SELECT 
      published_design_id,
      COUNT(*) as like_count
    FROM design_likes
    GROUP BY published_design_id
  ),
  scored_designs AS (
    SELECT 
      pd.id as design_id,
      pd.title,
      pd.description,
      pd.category,
      pd.tags,
      pd.base_price,
      pd.view_count,
      COALESCE(dl.like_count, 0)::INTEGER as like_count,
      pd.purchase_count,
      COALESCE(dr.avg_rating, 0)::DECIMAL as avg_rating,
      COALESCE(dr.rating_count, 0)::INTEGER as rating_count,
      COALESCE(p.username, p.email) as creator_username,
      d.asset_url,
      pd.created_at,
      -- Calculate relevance score
      CASE 
        WHEN search_query IS NULL THEN 0
        ELSE (
          -- Title match (highest weight)
          CASE WHEN pd.title ILIKE '%' || search_query || '%' THEN 10 ELSE 0 END +
          -- Description match
          CASE WHEN pd.description ILIKE '%' || search_query || '%' THEN 5 ELSE 0 END +
          -- Tag match
          CASE WHEN pd.tags && ARRAY[search_query] THEN 7 ELSE 0 END +
          -- Partial tag match
          CASE WHEN EXISTS (
            SELECT 1 FROM unnest(pd.tags) as tag 
            WHERE tag ILIKE '%' || search_query || '%'
          ) THEN 3 ELSE 0 END +
          -- Popularity boost
          (LOG(pd.view_count + 1) * 0.1)::DECIMAL +
          (LOG(pd.purchase_count + 1) * 0.2)::DECIMAL +
          (LOG(COALESCE(dl.like_count, 0) + 1) * 0.15)::DECIMAL
        )
      END as relevance_score
    FROM published_designs pd
    JOIN designs d ON pd.design_id = d.id
    JOIN profiles p ON pd.creator_id = p.id
    LEFT JOIN design_ratings dr ON pd.id = dr.id
    LEFT JOIN design_likes dl ON pd.id = dl.published_design_id
    WHERE pd.status = 'approved'
      -- Apply filters
      AND (search_category IS NULL OR pd.category = search_category)
      AND (search_tags IS NULL OR pd.tags && search_tags)
      AND (min_price IS NULL OR pd.base_price >= min_price)
      AND (max_price IS NULL OR pd.base_price <= max_price)
      AND (min_rating IS NULL OR COALESCE(dr.avg_rating, 0) >= min_rating)
      -- Text search filter
      AND (search_query IS NULL OR (
        pd.title ILIKE '%' || search_query || '%' OR
        pd.description ILIKE '%' || search_query || '%' OR
        pd.tags && ARRAY[search_query] OR
        EXISTS (
          SELECT 1 FROM unnest(pd.tags) as tag 
          WHERE tag ILIKE '%' || search_query || '%'
        )
      ))
  )
  SELECT 
    sd.design_id,
    sd.title,
    sd.description,
    sd.category,
    sd.tags,
    sd.base_price,
    sd.view_count,
    sd.like_count,
    sd.purchase_count,
    sd.avg_rating,
    sd.rating_count,
    sd.creator_username,
    sd.asset_url,
    sd.created_at,
    sd.relevance_score
  FROM scored_designs sd
  ORDER BY 
    CASE 
      WHEN sort_by = 'relevance' THEN sd.relevance_score
      WHEN sort_by = 'popular' THEN sd.purchase_count
      WHEN sort_by = 'trending' THEN sd.view_count
      WHEN sort_by = 'rating' THEN sd.avg_rating
      ELSE sd.relevance_score
    END DESC,
    CASE 
      WHEN sort_by = 'price_asc' THEN sd.base_price
      ELSE NULL
    END ASC,
    CASE 
      WHEN sort_by = 'price_desc' THEN sd.base_price
      ELSE NULL
    END DESC,
    CASE 
      WHEN sort_by = 'newest' THEN sd.created_at
      ELSE NULL
    END DESC,
    sd.created_at DESC
  LIMIT page_limit
  OFFSET page_offset;
END;
$$ LANGUAGE plpgsql;

-- Create trending calculation function
CREATE OR REPLACE FUNCTION calculate_trending_score(
  design_id UUID,
  timeframe_hours INTEGER DEFAULT 168 -- 7 days
)
RETURNS DECIMAL AS $$
DECLARE
  recent_views INTEGER;
  recent_shares INTEGER;
  recent_purchases INTEGER;
  design_age_hours INTEGER;
  base_score DECIMAL;
  trending_score DECIMAL;
BEGIN
  -- Get recent activity
  SELECT 
    COUNT(*) INTO recent_views
  FROM design_views dv
  WHERE dv.design_id = design_id
    AND dv.viewed_at > NOW() - INTERVAL '1 hour' * timeframe_hours;

  SELECT 
    COUNT(*) INTO recent_shares
  FROM social_shares ss
  JOIN published_designs pd ON ss.design_id = pd.design_id
  WHERE pd.id = design_id
    AND ss.created_at > NOW() - INTERVAL '1 hour' * timeframe_hours;

  SELECT 
    COUNT(*) INTO recent_purchases
  FROM creator_earnings ce
  WHERE ce.published_design_id = design_id
    AND ce.created_at > NOW() - INTERVAL '1 hour' * timeframe_hours;

  -- Calculate design age
  SELECT 
    EXTRACT(EPOCH FROM (NOW() - pd.created_at)) / 3600 INTO design_age_hours
  FROM published_designs pd
  WHERE pd.id = design_id;

  -- Calculate base score
  base_score := (recent_views * 1.0) + (recent_shares * 3.0) + (recent_purchases * 5.0);

  -- Apply time decay (newer designs get boost)
  IF design_age_hours <= 24 THEN
    trending_score := base_score * 1.5;
  ELSIF design_age_hours <= 168 THEN -- 7 days
    trending_score := base_score * 1.2;
  ELSE
    trending_score := base_score * 0.8;
  END IF;

  -- Apply logarithmic scaling to prevent extreme values
  trending_score := LOG(trending_score + 1) * 10;

  RETURN trending_score;
END;
$$ LANGUAGE plpgsql;

-- Create function to update trending scores
CREATE OR REPLACE FUNCTION update_trending_scores()
RETURNS VOID AS $$
BEGIN
  -- Update trending scores for all published designs
  UPDATE published_designs 
  SET 
    trending = (calculate_trending_score(id, 168) > 10),
    updated_at = NOW()
  WHERE status = 'approved';
  
  -- Update the trending_designs view materialized data if needed
  -- This would be called periodically by a cron job
END;
$$ LANGUAGE plpgsql;

-- Create similarity calculation function
CREATE OR REPLACE FUNCTION calculate_design_similarity(
  design_id_a UUID,
  design_id_b UUID
)
RETURNS DECIMAL AS $$
DECLARE
  similarity_score DECIMAL := 0;
  design_a RECORD;
  design_b RECORD;
  common_tags INTEGER;
  price_diff DECIMAL;
BEGIN
  -- Get design details
  SELECT category, tags, base_price, creator_id
  INTO design_a
  FROM published_designs
  WHERE id = design_id_a;

  SELECT category, tags, base_price, creator_id
  INTO design_b
  FROM published_designs
  WHERE id = design_id_b;

  -- Category match
  IF design_a.category = design_b.category THEN
    similarity_score := similarity_score + 3;
  END IF;

  -- Tag overlap
  SELECT array_length(
    ARRAY(
      SELECT unnest(design_a.tags) 
      INTERSECT 
      SELECT unnest(design_b.tags)
    ), 1
  ) INTO common_tags;
  
  similarity_score := similarity_score + (COALESCE(common_tags, 0) * 2);

  -- Price similarity
  price_diff := ABS(design_a.base_price - design_b.base_price);
  IF price_diff < 10 THEN
    similarity_score := similarity_score + 1;
  END IF;

  -- Same creator bonus
  IF design_a.creator_id = design_b.creator_id THEN
    similarity_score := similarity_score + 1;
  END IF;

  RETURN similarity_score;
END;
$$ LANGUAGE plpgsql;

-- Create function to get similar designs
CREATE OR REPLACE FUNCTION get_similar_designs(
  target_design_id UUID,
  similarity_limit INTEGER DEFAULT 6
)
RETURNS TABLE(
  design_id UUID,
  title TEXT,
  base_price DECIMAL,
  similarity_score DECIMAL,
  asset_url TEXT,
  creator_username TEXT,
  category TEXT,
  avg_rating DECIMAL,
  rating_count INTEGER
) AS $$
BEGIN
  RETURN QUERY
  WITH design_similarities AS (
    SELECT 
      pd.id as design_id,
      pd.title,
      pd.base_price,
      calculate_design_similarity(target_design_id, pd.id) as similarity_score,
      d.asset_url,
      COALESCE(p.username, p.email) as creator_username,
      pd.category,
      COALESCE(AVG(dr.rating), 0) as avg_rating,
      COUNT(dr.rating) as rating_count
    FROM published_designs pd
    JOIN designs d ON pd.design_id = d.id
    JOIN profiles p ON pd.creator_id = p.id
    LEFT JOIN design_reviews dr ON pd.id = dr.published_design_id 
      AND dr.status = 'approved'
    WHERE pd.status = 'approved'
      AND pd.id != target_design_id
    GROUP BY pd.id, pd.title, pd.base_price, d.asset_url, p.username, p.email, pd.category
    HAVING calculate_design_similarity(target_design_id, pd.id) > 0
  )
  SELECT 
    ds.design_id,
    ds.title,
    ds.base_price,
    ds.similarity_score,
    ds.asset_url,
    ds.creator_username,
    ds.category,
    ds.avg_rating,
    ds.rating_count::INTEGER
  FROM design_similarities ds
  ORDER BY ds.similarity_score DESC
  LIMIT similarity_limit;
END;
$$ LANGUAGE plpgsql;

-- Create search analytics function
CREATE OR REPLACE FUNCTION track_search_analytics(
  search_query TEXT,
  search_category TEXT DEFAULT NULL,
  search_tags TEXT[] DEFAULT NULL,
  results_count INTEGER DEFAULT 0,
  user_id UUID DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  -- Insert search analytics
  INSERT INTO search_analytics (
    search_query,
    search_category,
    search_tags,
    results_count,
    user_id,
    search_date
  ) VALUES (
    search_query,
    search_category,
    search_tags,
    results_count,
    user_id,
    NOW()
  );
END;
$$ LANGUAGE plpgsql;

-- Create search analytics table
CREATE TABLE IF NOT EXISTS search_analytics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  search_query TEXT,
  search_category TEXT,
  search_tags TEXT[],
  results_count INTEGER DEFAULT 0,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  search_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for search analytics
CREATE INDEX IF NOT EXISTS idx_search_analytics_query ON search_analytics(search_query);
CREATE INDEX IF NOT EXISTS idx_search_analytics_date ON search_analytics(search_date);
CREATE INDEX IF NOT EXISTS idx_search_analytics_user ON search_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_search_analytics_category ON search_analytics(search_category);

-- Enable RLS for search analytics
ALTER TABLE search_analytics ENABLE ROW LEVEL SECURITY;

-- RLS policy for search analytics (admin only)
CREATE POLICY "Admin can view search analytics" ON search_analytics
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- Create popular searches view
CREATE OR REPLACE VIEW popular_searches AS
SELECT 
  search_query,
  COUNT(*) as search_count,
  AVG(results_count) as avg_results,
  MAX(search_date) as last_searched,
  COUNT(DISTINCT user_id) as unique_users
FROM search_analytics
WHERE search_date > NOW() - INTERVAL '30 days'
  AND search_query IS NOT NULL
  AND search_query != ''
GROUP BY search_query
ORDER BY search_count DESC;

-- Comments for documentation
COMMENT ON FUNCTION get_search_suggestions IS 'Provides autocomplete suggestions for search queries';
COMMENT ON FUNCTION advanced_search_designs IS 'Advanced search with relevance scoring and filtering';
COMMENT ON FUNCTION calculate_trending_score IS 'Calculates trending score based on recent activity';
COMMENT ON FUNCTION calculate_design_similarity IS 'Calculates similarity score between two designs';
COMMENT ON FUNCTION get_similar_designs IS 'Returns similar designs based on content similarity';
COMMENT ON TABLE search_analytics IS 'Tracks search queries and analytics for improving search experience';
COMMENT ON VIEW popular_searches IS 'Shows popular search queries and their statistics';
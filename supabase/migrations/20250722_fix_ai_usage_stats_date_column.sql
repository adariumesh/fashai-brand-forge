-- Fix ai_usage_stats table missing date column
-- The table exists with created_at but code expects a date column

-- Add the missing date column if it doesn't exist
DO $$ 
BEGIN
    -- Check if date column exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ai_usage_stats' 
        AND column_name = 'date'
    ) THEN
        -- Add date column with default value from created_at
        ALTER TABLE ai_usage_stats 
        ADD COLUMN date DATE DEFAULT CURRENT_DATE;
        
        -- Update existing records to have date extracted from created_at
        UPDATE ai_usage_stats 
        SET date = created_at::DATE 
        WHERE date IS NULL;
        
        -- Make date NOT NULL after updating
        ALTER TABLE ai_usage_stats 
        ALTER COLUMN date SET NOT NULL;
        
        -- Add index for performance
        CREATE INDEX IF NOT EXISTS idx_ai_usage_stats_date ON ai_usage_stats(date);
        CREATE INDEX IF NOT EXISTS idx_ai_usage_stats_user_date ON ai_usage_stats(user_id, date);
    END IF;
END $$;

-- Ensure we have the functions that work with the date column
CREATE OR REPLACE FUNCTION get_user_daily_usage(
  p_user_id UUID,
  p_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  requests_today INTEGER,
  cost_today INTEGER,
  total_requests INTEGER,
  total_cost INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::INTEGER as requests_today,
    0::INTEGER as cost_today, -- Cost tracking to be implemented
    COUNT(*)::INTEGER as total_requests,
    0::INTEGER as total_cost
  FROM ai_usage_stats
  WHERE user_id = p_user_id 
    AND date = p_date;
  
  -- If no record found, return zeros
  IF NOT FOUND THEN
    RETURN QUERY SELECT 0, 0, 0, 0;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION get_user_daily_usage(UUID, DATE) TO authenticated, anon;

-- Add comment
COMMENT ON COLUMN ai_usage_stats.date IS 'Date column added for compatibility with usage tracking functions';
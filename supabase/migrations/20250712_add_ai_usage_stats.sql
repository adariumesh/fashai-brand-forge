-- Add AI usage tracking for cost control and daily limits
-- This migration adds a simple table for tracking daily usage and costs per user

-- Create ai_usage_stats table for daily usage tracking
CREATE TABLE IF NOT EXISTS ai_usage_stats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- User and date tracking
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  
  -- Daily usage counters
  requests_count INTEGER DEFAULT 0 NOT NULL,
  cost_cents INTEGER DEFAULT 0 NOT NULL,
  
  -- Cumulative totals
  total_requests INTEGER DEFAULT 0 NOT NULL,
  total_cost_cents INTEGER DEFAULT 0 NOT NULL,
  
  -- Last activity
  last_request_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- Unique constraint for user+date
  UNIQUE(user_id, date)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_ai_usage_stats_user_id ON ai_usage_stats(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_stats_date ON ai_usage_stats(date);
CREATE INDEX IF NOT EXISTS idx_ai_usage_stats_user_date ON ai_usage_stats(user_id, date);

-- Row Level Security
ALTER TABLE ai_usage_stats ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own usage stats" ON ai_usage_stats
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own usage stats" ON ai_usage_stats
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own usage stats" ON ai_usage_stats
  FOR UPDATE USING (auth.uid() = user_id);

-- Function to increment AI usage (called from application)
CREATE OR REPLACE FUNCTION increment_ai_usage(
  p_user_id UUID,
  p_date DATE,
  p_cost_cents INTEGER
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO ai_usage_stats (
    user_id, 
    date, 
    requests_count, 
    cost_cents,
    total_requests,
    total_cost_cents,
    last_request_at
  )
  VALUES (
    p_user_id,
    p_date,
    1,
    p_cost_cents,
    1,
    p_cost_cents,
    NOW()
  )
  ON CONFLICT (user_id, date) DO UPDATE SET
    requests_count = ai_usage_stats.requests_count + 1,
    cost_cents = ai_usage_stats.cost_cents + p_cost_cents,
    total_requests = ai_usage_stats.total_requests + 1,
    total_cost_cents = ai_usage_stats.total_cost_cents + p_cost_cents,
    last_request_at = NOW(),
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user daily usage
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
    COALESCE(requests_count, 0)::INTEGER,
    COALESCE(cost_cents, 0)::INTEGER,
    COALESCE(total_requests, 0)::INTEGER,
    COALESCE(total_cost_cents, 0)::INTEGER
  FROM ai_usage_stats
  WHERE user_id = p_user_id 
    AND date = p_date;
  
  -- If no record found, return zeros
  IF NOT FOUND THEN
    RETURN QUERY SELECT 0, 0, 0, 0;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get system-wide daily usage
CREATE OR REPLACE FUNCTION get_daily_system_usage(
  p_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  total_requests INTEGER,
  total_cost INTEGER,
  active_users INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(SUM(requests_count), 0)::INTEGER,
    COALESCE(SUM(cost_cents), 0)::INTEGER,
    COUNT(DISTINCT user_id)::INTEGER
  FROM ai_usage_stats
  WHERE date = p_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_ai_usage_stats_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ai_usage_stats_updated_at
  BEFORE UPDATE ON ai_usage_stats
  FOR EACH ROW
  EXECUTE FUNCTION update_ai_usage_stats_updated_at();

-- Grant execute permissions for RPC functions
GRANT EXECUTE ON FUNCTION increment_ai_usage(UUID, DATE, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_daily_usage(UUID, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION get_daily_system_usage(DATE) TO authenticated;

-- Comments for documentation
COMMENT ON TABLE ai_usage_stats IS 'Tracks daily AI usage and costs per user for limits and billing';
COMMENT ON FUNCTION increment_ai_usage IS 'Increments user AI usage counters safely';
COMMENT ON FUNCTION get_user_daily_usage IS 'Gets user daily usage statistics';
COMMENT ON FUNCTION get_daily_system_usage IS 'Gets system-wide daily usage statistics';
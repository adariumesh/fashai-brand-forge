-- Create AI cache table for persistent caching
CREATE TABLE ai_cache (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    prompt_hash TEXT NOT NULL,
    enhanced_prompt TEXT NOT NULL,
    result_data JSONB NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    hit_count INTEGER DEFAULT 0,
    last_accessed TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_ai_cache_prompt_hash ON ai_cache(prompt_hash);
CREATE INDEX idx_ai_cache_expires_at ON ai_cache(expires_at);
CREATE INDEX idx_ai_cache_created_at ON ai_cache(created_at);
CREATE INDEX idx_ai_cache_hit_count ON ai_cache(hit_count DESC);

-- Create partial index for active cache entries
CREATE INDEX idx_ai_cache_active ON ai_cache(prompt_hash, expires_at) 
WHERE expires_at > NOW();

-- Enable Row Level Security
ALTER TABLE ai_cache ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users
CREATE POLICY "Users can access their own cache entries" ON ai_cache
    FOR ALL USING (auth.uid() IS NOT NULL);

-- Create policy for service role (for system operations)
CREATE POLICY "Service role can manage all cache entries" ON ai_cache
    FOR ALL USING (auth.role() = 'service_role');

-- Create function to cleanup expired cache entries
CREATE OR REPLACE FUNCTION cleanup_expired_cache()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM ai_cache 
    WHERE expires_at < NOW();
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to update hit count and last accessed
CREATE OR REPLACE FUNCTION update_cache_access(cache_prompt_hash TEXT)
RETURNS VOID AS $$
BEGIN
    UPDATE ai_cache 
    SET hit_count = hit_count + 1,
        last_accessed = NOW()
    WHERE prompt_hash = cache_prompt_hash 
    AND expires_at > NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to get cache statistics
CREATE OR REPLACE FUNCTION get_cache_stats()
RETURNS TABLE (
    total_entries BIGINT,
    active_entries BIGINT,
    expired_entries BIGINT,
    total_hits BIGINT,
    memory_usage_mb NUMERIC,
    hit_rate NUMERIC,
    popular_prompts JSONB
) AS $$
BEGIN
    RETURN QUERY
    WITH stats AS (
        SELECT 
            COUNT(*) as total,
            COUNT(*) FILTER (WHERE expires_at > NOW()) as active,
            COUNT(*) FILTER (WHERE expires_at <= NOW()) as expired,
            SUM(hit_count) as hits,
            SUM(pg_column_size(result_data) + pg_column_size(enhanced_prompt)) / (1024.0 * 1024.0) as mem_mb
        FROM ai_cache
    ),
    popular AS (
        SELECT jsonb_agg(
            jsonb_build_object(
                'prompt', LEFT(enhanced_prompt, 50) || '...',
                'hits', hit_count
            ) ORDER BY hit_count DESC
        ) as prompts
        FROM (
            SELECT enhanced_prompt, hit_count 
            FROM ai_cache 
            WHERE expires_at > NOW() 
            ORDER BY hit_count DESC 
            LIMIT 10
        ) p
    )
    SELECT 
        s.total,
        s.active, 
        s.expired,
        s.hits,
        s.mem_mb,
        CASE 
            WHEN s.total > 0 THEN (s.active::NUMERIC / s.total::NUMERIC) * 100
            ELSE 0
        END as hit_rate,
        COALESCE(p.prompts, '[]'::jsonb)
    FROM stats s
    CROSS JOIN popular p;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Schedule cleanup every hour (if pg_cron is available)
-- SELECT cron.schedule('cleanup-ai-cache', '0 * * * *', 'SELECT cleanup_expired_cache();');

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON ai_cache TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_cache() TO authenticated;
GRANT EXECUTE ON FUNCTION update_cache_access(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_cache_stats() TO authenticated;

-- Add comment
COMMENT ON TABLE ai_cache IS 'Persistent cache for AI generation results to improve performance and reduce costs';
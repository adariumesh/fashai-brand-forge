-- Create ai_usage_stats table for analytics
-- This table is referenced in logger.ts but was missing

CREATE TABLE IF NOT EXISTS public.ai_usage_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    session_id TEXT,
    action_type TEXT NOT NULL,
    service_used TEXT,
    prompt TEXT,
    response_time_ms INTEGER,
    tokens_used INTEGER,
    cost_usd DECIMAL(10,4),
    success BOOLEAN DEFAULT true,
    error_message TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_ai_usage_stats_user_id ON public.ai_usage_stats(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_stats_session_id ON public.ai_usage_stats(session_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_stats_created_at ON public.ai_usage_stats(created_at);
CREATE INDEX IF NOT EXISTS idx_ai_usage_stats_action_type ON public.ai_usage_stats(action_type);

-- Enable RLS (Row Level Security)
ALTER TABLE public.ai_usage_stats ENABLE ROW LEVEL SECURITY;

-- Create policy for users to access their own stats
CREATE POLICY "Users can view their own AI usage stats" 
ON public.ai_usage_stats 
FOR SELECT 
USING (auth.uid() = user_id);

-- Create policy for inserting usage stats
CREATE POLICY "Allow anonymous usage tracking" 
ON public.ai_usage_stats 
FOR INSERT 
WITH CHECK (true);

-- Grant permissions
GRANT SELECT, INSERT ON public.ai_usage_stats TO anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
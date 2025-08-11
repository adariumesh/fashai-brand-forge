-- Web Research System Database Schema
-- Creates tables for domain research caching, vector embeddings, and agent insights

-- Domain intelligence memory cache
CREATE TABLE IF NOT EXISTS domain_research_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  niche TEXT NOT NULL,
  research_data JSONB NOT NULL,
  subcultures JSONB,
  visual_patterns JSONB,
  authenticity_markers JSONB,
  confidence_score DECIMAL(3,2),
  research_sources JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  last_updated TIMESTAMP DEFAULT NOW()
);

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_domain_research_niche ON domain_research_cache(niche);
CREATE INDEX IF NOT EXISTS idx_domain_research_confidence ON domain_research_cache(confidence_score);
CREATE INDEX IF NOT EXISTS idx_domain_research_created_at ON domain_research_cache(created_at);

-- Vector embeddings storage (requires pgvector extension)
-- Enable the vector extension
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS vector_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  embedding VECTOR(1536), -- OpenAI text-embedding-3-small dimensions
  metadata JSONB,
  content_type TEXT, -- 'niche_research', 'design_knowledge', 'community_insight'
  niche TEXT,
  confidence_score DECIMAL(3,2),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for vector similarity search
CREATE INDEX IF NOT EXISTS idx_vector_embeddings_content_type ON vector_embeddings(content_type);
CREATE INDEX IF NOT EXISTS idx_vector_embeddings_niche ON vector_embeddings(niche);
CREATE INDEX IF NOT EXISTS idx_vector_embeddings_embedding ON vector_embeddings USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Multi-agent insights storage
CREATE TABLE IF NOT EXISTS agent_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  agent_type TEXT NOT NULL, -- 'creative_director', 'production_specialist', etc.
  insights JSONB NOT NULL,
  confidence_score DECIMAL(3,2),
  processing_time INTEGER, -- milliseconds
  cost DECIMAL(8,4), -- API cost in dollars
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for agent insights
CREATE INDEX IF NOT EXISTS idx_agent_insights_session ON agent_insights(session_id);
CREATE INDEX IF NOT EXISTS idx_agent_insights_type ON agent_insights(agent_type);
CREATE INDEX IF NOT EXISTS idx_agent_insights_created_at ON agent_insights(created_at);

-- Content generation templates and performance
CREATE TABLE IF NOT EXISTS content_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  niche TEXT NOT NULL,
  content_type TEXT NOT NULL, -- 'instagram_post', 'video_script', 'blog_article'
  template_data JSONB NOT NULL,
  success_rate DECIMAL(3,2),
  user_ratings JSONB,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for content templates
CREATE INDEX IF NOT EXISTS idx_content_templates_niche ON content_templates(niche);
CREATE INDEX IF NOT EXISTS idx_content_templates_type ON content_templates(content_type);
CREATE INDEX IF NOT EXISTS idx_content_templates_success_rate ON content_templates(success_rate);

-- Real-time cost tracking
CREATE TABLE IF NOT EXISTS ai_cost_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  session_id TEXT,
  component TEXT NOT NULL, -- 'conversation_analysis', 'web_research', etc.
  model_used TEXT NOT NULL, -- 'gpt-4-1106-preview', 'gpt-3.5-turbo'
  tokens_used INTEGER,
  cost DECIMAL(8,4),
  processing_time INTEGER,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for cost analytics
CREATE INDEX IF NOT EXISTS idx_ai_cost_analytics_user ON ai_cost_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_cost_analytics_component ON ai_cost_analytics(component);
CREATE INDEX IF NOT EXISTS idx_ai_cost_analytics_created_at ON ai_cost_analytics(created_at);

-- Cross-domain pattern recognition
CREATE TABLE IF NOT EXISTS domain_patterns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pattern_type TEXT NOT NULL, -- 'visual', 'behavioral', 'cultural'
  related_niches TEXT[], -- Array of related niches
  pattern_data JSONB NOT NULL,
  confidence_score DECIMAL(3,2),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for domain patterns
CREATE INDEX IF NOT EXISTS idx_domain_patterns_type ON domain_patterns(pattern_type);
CREATE INDEX IF NOT EXISTS idx_domain_patterns_niches ON domain_patterns USING gin(related_niches);

-- Web research request logs for monitoring
CREATE TABLE IF NOT EXISTS web_research_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  niche TEXT NOT NULL,
  research_depth TEXT, -- 'quick', 'standard', 'deep'
  processing_time INTEGER,
  success BOOLEAN DEFAULT false,
  error_message TEXT,
  sources_used JSONB,
  confidence_achieved DECIMAL(3,2),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for research logs
CREATE INDEX IF NOT EXISTS idx_web_research_logs_user ON web_research_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_web_research_logs_niche ON web_research_logs(niche);
CREATE INDEX IF NOT EXISTS idx_web_research_logs_success ON web_research_logs(success);
CREATE INDEX IF NOT EXISTS idx_web_research_logs_created_at ON web_research_logs(created_at);

-- Row Level Security (RLS) policies
ALTER TABLE domain_research_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE vector_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_cost_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE domain_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE web_research_logs ENABLE ROW LEVEL SECURITY;

-- Public read access for domain research cache (cached research can be shared)
CREATE POLICY "Public read access for domain research" ON domain_research_cache
  FOR SELECT USING (true);

-- Service role can insert/update domain research cache
CREATE POLICY "Service role full access for domain research" ON domain_research_cache
  FOR ALL USING (auth.role() = 'service_role');

-- Public read access for vector embeddings (for similarity search)
CREATE POLICY "Public read access for vector embeddings" ON vector_embeddings
  FOR SELECT USING (true);

-- Service role can manage vector embeddings
CREATE POLICY "Service role full access for vector embeddings" ON vector_embeddings
  FOR ALL USING (auth.role() = 'service_role');

-- Service role can manage agent insights
CREATE POLICY "Service role full access for agent insights" ON agent_insights
  FOR ALL USING (auth.role() = 'service_role');

-- Public read access for content templates
CREATE POLICY "Public read access for content templates" ON content_templates
  FOR SELECT USING (true);

-- Service role can manage content templates
CREATE POLICY "Service role full access for content templates" ON content_templates
  FOR ALL USING (auth.role() = 'service_role');

-- Users can only see their own cost analytics
CREATE POLICY "Users can view own cost analytics" ON ai_cost_analytics
  FOR SELECT USING (auth.uid() = user_id);

-- Service role can manage all cost analytics
CREATE POLICY "Service role full access for cost analytics" ON ai_cost_analytics
  FOR ALL USING (auth.role() = 'service_role');

-- Public read access for domain patterns
CREATE POLICY "Public read access for domain patterns" ON domain_patterns
  FOR SELECT USING (true);

-- Service role can manage domain patterns
CREATE POLICY "Service role full access for domain patterns" ON domain_patterns
  FOR ALL USING (auth.role() = 'service_role');

-- Users can only see their own research logs
CREATE POLICY "Users can view own research logs" ON web_research_logs
  FOR SELECT USING (auth.uid() = user_id);

-- Service role can manage all research logs
CREATE POLICY "Service role full access for research logs" ON web_research_logs
  FOR ALL USING (auth.role() = 'service_role');

-- Helper functions for web research system

-- Function to get cached research
CREATE OR REPLACE FUNCTION get_cached_research(niche_param TEXT, max_age_hours INTEGER DEFAULT 24)
RETURNS TABLE (
  id UUID,
  niche TEXT,
  research_data JSONB,
  confidence_score DECIMAL,
  age_hours INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    drc.id,
    drc.niche,
    drc.research_data,
    drc.confidence_score,
    EXTRACT(EPOCH FROM (NOW() - drc.created_at))/3600 AS age_hours
  FROM domain_research_cache drc
  WHERE drc.niche ILIKE '%' || niche_param || '%'
    AND drc.created_at > (NOW() - INTERVAL '1 hour' * max_age_hours)
  ORDER BY drc.confidence_score DESC, drc.created_at DESC
  LIMIT 5;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to find similar niches using vector search
CREATE OR REPLACE FUNCTION find_similar_niches(query_embedding VECTOR(1536), similarity_threshold FLOAT DEFAULT 0.7, max_results INTEGER DEFAULT 10)
RETURNS TABLE (
  niche TEXT,
  content TEXT,
  similarity FLOAT,
  confidence_score DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ve.niche,
    ve.content,
    1 - (ve.embedding <=> query_embedding) as similarity,
    ve.confidence_score
  FROM vector_embeddings ve
  WHERE ve.content_type = 'niche_research'
    AND 1 - (ve.embedding <=> query_embedding) > similarity_threshold
  ORDER BY ve.embedding <=> query_embedding
  LIMIT max_results;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get research statistics
CREATE OR REPLACE FUNCTION get_research_stats()
RETURNS TABLE (
  total_niches_researched BIGINT,
  total_insights_generated BIGINT,
  avg_confidence_score DECIMAL,
  total_processing_time_hours NUMERIC,
  unique_agents_used BIGINT,
  research_success_rate DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(DISTINCT drc.niche) as total_niches_researched,
    COUNT(ai.id) as total_insights_generated,
    AVG(drc.confidence_score) as avg_confidence_score,
    SUM(ai.processing_time)/1000/3600 as total_processing_time_hours,
    COUNT(DISTINCT ai.agent_type) as unique_agents_used,
    AVG(CASE WHEN wrl.success THEN 1.0 ELSE 0.0 END) as research_success_rate
  FROM domain_research_cache drc
  FULL OUTER JOIN agent_insights ai ON TRUE
  FULL OUTER JOIN web_research_logs wrl ON TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Insert initial system metadata
INSERT INTO domain_patterns (pattern_type, related_niches, pattern_data, confidence_score) VALUES
('system', ARRAY['initialization'], '{"status": "Web Research System Initialized", "version": "1.0", "capabilities": ["google_search", "community_analysis", "vector_similarity", "ai_synthesis"]}', 1.0)
ON CONFLICT DO NOTHING;
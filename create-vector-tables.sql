-- Create Vector Tables for Real AI Intelligence
-- Run this in Supabase SQL Editor

-- Enable vector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create vector embeddings table
CREATE TABLE IF NOT EXISTS vector_embeddings (
  id uuid primary key default gen_random_uuid(),
  content text not null,
  embedding vector(3072), -- OpenAI text-embedding-3-large dimensions
  metadata jsonb,
  content_type text,
  niche text,
  confidence_score decimal(3,2),
  created_at timestamp default now()
);

-- Create index for similarity search
CREATE INDEX IF NOT EXISTS vector_embeddings_embedding_idx 
ON vector_embeddings USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- Create similarity search function
CREATE OR REPLACE FUNCTION match_embeddings (
  query_embedding vector(3072),
  match_threshold float,
  match_count int
)
RETURNS TABLE (
  id uuid,
  content text,
  metadata jsonb,
  similarity float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    vector_embeddings.id,
    vector_embeddings.content,
    vector_embeddings.metadata,
    1 - (vector_embeddings.embedding <=> query_embedding) as similarity
  FROM vector_embeddings
  WHERE 1 - (vector_embeddings.embedding <=> query_embedding) > match_threshold
  ORDER BY vector_embeddings.embedding <=> query_embedding
  LIMIT match_count;
$$;

-- Create domain research cache table
CREATE TABLE IF NOT EXISTS domain_research_cache (
  id uuid primary key default gen_random_uuid(),
  niche text not null,
  research_data jsonb not null,
  subcultures jsonb,
  visual_patterns jsonb,
  authenticity_markers jsonb,
  confidence_score decimal(3,2),
  research_sources jsonb,
  created_at timestamp default now(),
  last_updated timestamp default now()
);

-- Create indexes for domain research cache
CREATE INDEX IF NOT EXISTS domain_research_cache_niche_idx 
ON domain_research_cache(niche);

CREATE INDEX IF NOT EXISTS domain_research_cache_confidence_idx 
ON domain_research_cache(confidence_score);

-- Create AI cost analytics table
CREATE TABLE IF NOT EXISTS ai_cost_analytics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  session_id text,
  component text not null,
  model_used text not null,
  tokens_used integer,
  cost decimal(8,4),
  processing_time integer,
  created_at timestamp default now()
);

-- Create content templates table
CREATE TABLE IF NOT EXISTS content_templates (
  id uuid primary key default gen_random_uuid(),
  niche text not null,
  content_type text not null,
  template_data jsonb not null,
  success_rate decimal(3,2),
  user_ratings jsonb,
  usage_count integer default 0,
  created_at timestamp default now(),
  updated_at timestamp default now()
);

-- Grant permissions (adjust as needed for your setup)
ALTER TABLE vector_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE domain_research_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_cost_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_templates ENABLE ROW LEVEL SECURITY;
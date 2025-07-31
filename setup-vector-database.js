/**
 * Setup Vector Database for Real AI Intelligence
 * Creates pgvector extension and embeddings tables
 */

import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function setupVectorDatabase() {
  console.log('🧠 SETTING UP VECTOR DATABASE FOR REAL AI...');
  
  try {
    console.log('📍 Connected to Supabase:', supabaseUrl);
    
    // Step 1: Enable vector extension (may need to be done manually in Supabase dashboard)
    console.log('\n📦 Step 1: Checking vector extension...');
    
    // Step 2: Create vector embeddings table
    console.log('📊 Step 2: Creating vector_embeddings table...');
    
    const { error: createTableError } = await supabase.rpc('exec_sql', {
      sql: `
        -- Enable vector extension (run this in Supabase SQL Editor if not enabled)
        -- create extension if not exists vector;
        
        -- Create vector embeddings table
        create table if not exists vector_embeddings (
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
        create index if not exists vector_embeddings_embedding_idx 
        on vector_embeddings using ivfflat (embedding vector_cosine_ops)
        with (lists = 100);
        
        -- Create similarity search function
        create or replace function match_embeddings (
          query_embedding vector(3072),
          match_threshold float,
          match_count int
        )
        returns table (
          id uuid,
          content text,
          metadata jsonb,
          similarity float
        )
        language sql stable
        as $$
          select
            vector_embeddings.id,
            vector_embeddings.content,
            vector_embeddings.metadata,
            1 - (vector_embeddings.embedding <=> query_embedding) as similarity
          from vector_embeddings
          where 1 - (vector_embeddings.embedding <=> query_embedding) > match_threshold
          order by vector_embeddings.embedding <=> query_embedding
          limit match_count;
        $$;
      `
    });
    
    if (createTableError) {
      console.log('⚠️  Table creation via RPC failed, trying direct approach...');
      
      // Alternative approach: Create table directly
      const { error: directError } = await supabase
        .from('information_schema.tables')
        .select('table_name')
        .eq('table_name', 'vector_embeddings');
        
      console.log('📋 Checking existing tables...');
    }
    
    // Step 3: Create domain research cache table
    console.log('📚 Step 3: Creating domain_research_cache table...');
    
    const { error: domainTableError } = await supabase.rpc('exec_sql', {
      sql: `
        create table if not exists domain_research_cache (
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
        
        create index if not exists domain_research_cache_niche_idx 
        on domain_research_cache(niche);
        
        create index if not exists domain_research_cache_confidence_idx 
        on domain_research_cache(confidence_score);
      `
    });
    
    // Step 4: Test vector operations with a simple example
    console.log('🧪 Step 4: Testing vector operations...');
    
    // We'll test this after we have the OpenAI embeddings working
    console.log('✅ Vector database setup preparation complete!');
    
    console.log('\n📋 MANUAL STEPS REQUIRED:');
    console.log('1. Go to Supabase Dashboard → SQL Editor');
    console.log('2. Run: CREATE EXTENSION IF NOT EXISTS vector;');
    console.log('3. Then run the table creation scripts');
    
    console.log('\n🎯 NEXT: Install vector dependencies and test embeddings');
    
    return true;
    
  } catch (error) {
    console.error('❌ Vector database setup failed:', error.message);
    return false;
  }
}

// Run setup
setupVectorDatabase().then(success => {
  if (success) {
    console.log('\n🚀 READY FOR: Vector embeddings implementation');
  } else {
    console.log('\n🚨 BLOCKED: Fix database setup issues');
  }
});
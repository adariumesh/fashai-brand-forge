-- Product Bucketing System Migration
-- Creates separate lean table for template bucketing analysis
-- This table is populated by one-time analysis and used for fast template lookups

-- Drop existing table if it exists (for development)
DROP TABLE IF EXISTS product_bucketing CASCADE;

-- Product Bucketing Table
-- Lean structure optimized for template system queries
CREATE TABLE product_bucketing (
    id SERIAL PRIMARY KEY,
    
    -- Core identifiers
    printify_id INTEGER NOT NULL UNIQUE,
    blueprint_id INTEGER,
    
    -- Essential product info for bucketing
    product_name TEXT NOT NULL,
    brand TEXT,
    model TEXT,
    
    -- Categorization fields
    primary_category TEXT NOT NULL, -- e.g., 'tshirt', 'mug', 'phone-case'
    subcategory TEXT,               -- e.g., 'v-neck', 'crew-neck', 'tank'
    fit_type TEXT,                  -- e.g., 'regular', 'slim', 'oversized'
    gender_target TEXT,             -- e.g., 'unisex', 'men', 'women', 'kids'
    
    -- Template mapping
    bucket_id TEXT NOT NULL,        -- Final bucket identifier (e.g., 'tshirt_vneck_women_slim')
    template_category TEXT,         -- Template file category
    
    -- Print characteristics
    surface_types TEXT[],           -- e.g., ['front', 'back', 'sleeve']
    print_area_info JSONB,          -- Simplified print area data
    
    -- Supplier and variant info
    supplier_info TEXT,             -- Primary supplier/provider
    variant_count INTEGER DEFAULT 0,
    size_range TEXT,                -- e.g., 'XS-5XL', 'One Size'
    
    -- Analysis metadata
    confidence_score DECIMAL(3,2),  -- Confidence in categorization (0-1)
    analysis_method TEXT,           -- How this was categorized
    manual_override BOOLEAN DEFAULT FALSE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    analyzed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for fast lookups
CREATE INDEX idx_product_bucketing_printify_id ON product_bucketing(printify_id);
CREATE INDEX idx_product_bucketing_bucket_id ON product_bucketing(bucket_id);
CREATE INDEX idx_product_bucketing_template_category ON product_bucketing(template_category);
CREATE INDEX idx_product_bucketing_primary_category ON product_bucketing(primary_category);
CREATE INDEX idx_product_bucketing_brand_model ON product_bucketing(brand, model);

-- Bucketing Analysis Results Table
-- Stores results from one-time analysis runs
CREATE TABLE bucketing_analysis_runs (
    id SERIAL PRIMARY KEY,
    
    -- Analysis run metadata
    run_name TEXT NOT NULL,
    run_description TEXT,
    analysis_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Source data info
    total_products_analyzed INTEGER,
    source_catalog_version TEXT,
    analysis_parameters JSONB,
    
    -- Results summary
    total_buckets_created INTEGER,
    confidence_distribution JSONB,
    category_breakdown JSONB,
    
    -- Analysis quality metrics
    categorized_products INTEGER,
    uncategorized_products INTEGER,
    manual_review_required INTEGER,
    
    -- Status
    status TEXT DEFAULT 'completed', -- 'running', 'completed', 'failed'
    error_details TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bucket Definitions Table
-- Stores the final bucket definitions and their characteristics
CREATE TABLE bucket_definitions (
    id SERIAL PRIMARY KEY,
    
    -- Bucket identity
    bucket_id TEXT NOT NULL UNIQUE,
    bucket_name TEXT NOT NULL,
    description TEXT,
    
    -- Categorization criteria
    primary_category TEXT NOT NULL,
    subcategory TEXT,
    fit_type TEXT,
    gender_target TEXT,
    
    -- Template information
    template_category TEXT NOT NULL,
    template_file_path TEXT,
    svg_template_exists BOOLEAN DEFAULT FALSE,
    
    -- Bucket characteristics
    typical_print_areas TEXT[],
    aspect_ratio_range TEXT,      -- e.g., '0.7-0.8'
    size_variations TEXT[],
    
    -- Products in this bucket
    product_count INTEGER DEFAULT 0,
    sample_product_ids INTEGER[],
    representative_image_url TEXT,
    
    -- Priority and status
    priority_level INTEGER DEFAULT 3, -- 1=high, 2=medium, 3=low
    template_status TEXT DEFAULT 'needed', -- 'exists', 'needed', 'in_progress'
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for bucket definitions
CREATE INDEX idx_bucket_definitions_bucket_id ON bucket_definitions(bucket_id);
CREATE INDEX idx_bucket_definitions_template_category ON bucket_definitions(template_category);
CREATE INDEX idx_bucket_definitions_priority ON bucket_definitions(priority_level);

-- Template Acquisition Log
-- Tracks template acquisition efforts for each bucket
CREATE TABLE template_acquisition_log (
    id SERIAL PRIMARY KEY,
    
    bucket_id TEXT NOT NULL REFERENCES bucket_definitions(bucket_id),
    
    -- Acquisition attempt info
    acquisition_method TEXT, -- 'manual_creation', 'ai_generation', 'extraction', 'licensed'
    attempt_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Results
    success BOOLEAN DEFAULT FALSE,
    template_file_path TEXT,
    quality_score DECIMAL(3,2),
    
    -- Notes and issues
    notes TEXT,
    issues_encountered TEXT,
    review_status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'needs_revision'
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS Policies (basic access control)
ALTER TABLE product_bucketing ENABLE ROW LEVEL SECURITY;
ALTER TABLE bucketing_analysis_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE bucket_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_acquisition_log ENABLE ROW LEVEL SECURITY;

-- Allow read access for authenticated users
CREATE POLICY "Allow read access for authenticated users" ON product_bucketing
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow read access for authenticated users" ON bucketing_analysis_runs
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow read access for authenticated users" ON bucket_definitions
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow read access for authenticated users" ON template_acquisition_log
    FOR SELECT USING (auth.role() = 'authenticated');

-- Helper function to get products by bucket
CREATE OR REPLACE FUNCTION get_products_by_bucket(bucket_name TEXT)
RETURNS TABLE (
    printify_id INTEGER,
    product_name TEXT,
    bucket_id TEXT,
    template_category TEXT,
    confidence_score DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        pb.printify_id,
        pb.product_name,
        pb.bucket_id,
        pb.template_category,
        pb.confidence_score
    FROM product_bucketing pb
    WHERE pb.bucket_id = bucket_name
    ORDER BY pb.confidence_score DESC;
END;
$$ LANGUAGE plpgsql;

-- Helper function to get bucket statistics
CREATE OR REPLACE FUNCTION get_bucketing_stats()
RETURNS TABLE (
    total_products INTEGER,
    total_buckets INTEGER,
    avg_confidence DECIMAL,
    top_categories TEXT[]
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*)::INTEGER as total_products,
        COUNT(DISTINCT bucket_id)::INTEGER as total_buckets,
        AVG(confidence_score) as avg_confidence,
        ARRAY_AGG(DISTINCT primary_category) as top_categories
    FROM product_bucketing;
END;
$$ LANGUAGE plpgsql;

-- Comments for documentation
COMMENT ON TABLE product_bucketing IS 'Lean table for product template bucketing - populated by one-time analysis';
COMMENT ON TABLE bucketing_analysis_runs IS 'Tracks one-time bucketing analysis runs and their results';
COMMENT ON TABLE bucket_definitions IS 'Defines the final product buckets and their characteristics';
COMMENT ON TABLE template_acquisition_log IS 'Tracks template acquisition efforts for each bucket';

COMMENT ON COLUMN product_bucketing.bucket_id IS 'Final bucket identifier used for template lookup';
COMMENT ON COLUMN product_bucketing.confidence_score IS 'Confidence in categorization accuracy (0-1)';
COMMENT ON COLUMN product_bucketing.analysis_method IS 'Method used for categorization (ai, rule_based, manual)';

COMMENT ON COLUMN bucket_definitions.priority_level IS 'Priority for template creation: 1=high (common products), 3=low (rare products)';
COMMENT ON COLUMN bucket_definitions.template_status IS 'Template availability: exists, needed, in_progress';
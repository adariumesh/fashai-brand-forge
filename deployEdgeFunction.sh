#!/bin/bash

# Deploy the updated edge function
echo "🚀 Deploying updated get-product-catalog edge function..."

# First check if supabase CLI is available
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI not installed. Please install it first:"
    echo "npm install -g supabase"
    exit 1
fi

# Deploy the function
supabase functions deploy get-product-catalog

if [ $? -eq 0 ]; then
    echo "✅ Edge function deployed successfully!"
    echo "🔄 Testing with force refresh..."
    
    # Test the function
    curl -X POST "https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/get-product-catalog" \
         -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA" \
         -H "Content-Type: application/json" \
         -d '{"include_unavailable": true, "force_refresh": true}' \
         | jq '.total_products, .cache_hit, .source'
else
    echo "❌ Edge function deployment failed!"
    exit 1
fi
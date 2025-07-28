#!/bin/bash

echo "🚀 Deploying updated edge function and testing..."

# Check if supabase CLI is available
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI not found. Please install it:"
    echo "npm install -g supabase"
    exit 1
fi

# Deploy the updated edge function
echo "📦 Deploying get-product-catalog function..."
supabase functions deploy get-product-catalog

if [ $? -eq 0 ]; then
    echo "✅ Edge function deployed successfully!"
    
    # Wait a moment for deployment to propagate
    echo "⏳ Waiting 3 seconds for deployment to propagate..."
    sleep 3
    
    # Test the updated function
    echo "🧪 Testing updated function with force refresh..."
    node scripts/forceCacheRefresh.js
    
else
    echo "❌ Edge function deployment failed!"
    echo "💡 Try these steps:"
    echo "1. Make sure you're logged in: supabase login"
    echo "2. Link to your project: supabase link --project-ref nfqvhexieeqbrounrswl"
    echo "3. Deploy manually: supabase functions deploy get-product-catalog"
fi
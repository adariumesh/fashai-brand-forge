#!/bin/bash

# Deploy Printify Image Upload Function
# This script sets up and deploys the Printify integration

echo "🚀 Deploying Printify Image Upload Function..."

# Check if Supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI not found. Please install it first:"
    echo "   npm install -g supabase"
    exit 1
fi

# Check if PRINTIFY_API_TOKEN is set (you need to set this manually)
echo "📋 Checking environment setup..."
echo "   - Make sure you have set your Printify API token:"
echo "   - npx supabase secrets set PRINTIFY_API_TOKEN=your_token_here"
echo ""

# Deploy the function
echo "📤 Deploying printify-image-upload function..."
npx supabase functions deploy printify-image-upload

if [ $? -eq 0 ]; then
    echo "✅ Function deployed successfully!"
    echo ""
    echo "🔧 Next steps:"
    echo "1. Set your Printify API token if you haven't already:"
    echo "   npx supabase secrets set PRINTIFY_API_TOKEN=pat_your_token_here"
    echo ""
    echo "2. Test the function in your app by:"
    echo "   - Generating a design"
    echo "   - Going to Library"
    echo "   - Selecting assets and clicking 'Upload to Printify'"
    echo ""
    echo "3. Check function logs if needed:"
    echo "   npx supabase functions logs printify-image-upload"
else
    echo "❌ Deployment failed. Check the error messages above."
    exit 1
fi
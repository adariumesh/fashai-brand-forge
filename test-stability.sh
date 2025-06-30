#!/bin/bash

# Test Stability AI Integration
echo "🧪 Testing Stability AI Integration"
echo "================================="

# You need to replace these with your actual values
SUPABASE_URL="https://YOUR_PROJECT_ID.supabase.co"
SUPABASE_ANON_KEY="YOUR_ANON_KEY"

echo "
❗ BEFORE RUNNING: Replace these values in test-stability.sh:
   - SUPABASE_URL with your project URL
   - SUPABASE_ANON_KEY with your anon key

Find these in your Supabase dashboard → Settings → API
"

echo "1. Testing Health Check..."
curl -X GET "${SUPABASE_URL}/functions/v1/health-check" \
  -H "Authorization: Bearer ${SUPABASE_ANON_KEY}" \
  -H "Content-Type: application/json" | jq '.'

echo -e "\n2. Testing AI Generation..."
curl -X POST "${SUPABASE_URL}/functions/v1/create-asset" \
  -H "Authorization: Bearer ${SUPABASE_ANON_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "minimalist cat logo design", 
    "mock": false
  }' | jq '.'

echo -e "\n3. Testing Workflow..."
curl -X POST "${SUPABASE_URL}/functions/v1/workflow-test" \
  -H "Authorization: Bearer ${SUPABASE_ANON_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "ai-only", 
    "mock": false
  }' | jq '.'

echo -e "\n🎯 Test Complete!"
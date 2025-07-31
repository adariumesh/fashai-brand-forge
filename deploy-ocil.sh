#!/bin/bash

# OCIL Deployment Script
# This script helps you deploy OCIL with proper environment configuration

set -e  # Exit on any error

echo "🚀 OCIL Deployment Script"
echo "=========================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    print_error "Supabase CLI not found. Please install it first:"
    echo "  npm install -g supabase"
    exit 1
fi

print_success "Supabase CLI found"

# Check if we're in a Supabase project
if [ ! -f "supabase/config.toml" ]; then
    print_error "Not in a Supabase project directory. Please run this from your project root."
    exit 1
fi

print_success "Supabase project detected"

echo ""
echo "🔧 Environment Configuration"
echo "============================="

# Function to set secret with validation
set_secret_safely() {
    local secret_name=$1
    local secret_description=$2
    local is_required=$3
    
    echo ""
    print_status "Setting up $secret_description..."
    
    # Check if secret already exists
    current_value=$(supabase secrets list 2>/dev/null | grep "^$secret_name" | awk '{print $2}' || echo "")
    
    if [ -n "$current_value" ] && [ "$current_value" != "null" ]; then
        print_warning "$secret_name is already set"
        read -p "Do you want to update it? (y/N): " update_secret
        if [[ ! $update_secret =~ ^[Yy]$ ]]; then
            print_status "Keeping existing $secret_name"
            return 0
        fi
    fi
    
    if [ "$is_required" = true ]; then
        while true; do
            read -s -p "Enter your $secret_description: " secret_value
            echo ""
            
            if [ -n "$secret_value" ]; then
                break
            else
                print_error "$secret_description is required. Please enter a value."
            fi
        done
    else
        read -s -p "Enter your $secret_description (optional, press Enter to skip): " secret_value
        echo ""
    fi
    
    if [ -n "$secret_value" ]; then
        supabase secrets set "$secret_name=$secret_value"
        print_success "$secret_name configured"
    else
        print_warning "$secret_name skipped (will use existing or default)"
    fi
}

# Configure API keys
set_secret_safely "HUGGINGFACE_API_KEY" "HuggingFace API key" false
set_secret_safely "OPENAI_API_KEY" "OpenAI API key" false

echo ""
print_status "Setting OCIL configuration..."

# Set OCIL configuration
supabase secrets set "OCIL_ENABLED=true"
supabase secrets set "OCIL_ROLLOUT_PERCENTAGE=10"
supabase secrets set "OCIL_DEBUG=false"

print_success "OCIL configuration set (enabled: true, rollout: 10%)"

echo ""
echo "📦 Function Deployment"
echo "======================"

# Deploy OCIL test function first
print_status "Deploying OCIL test function..."
if supabase functions deploy ocil-test; then
    print_success "ocil-test function deployed"
else
    print_error "Failed to deploy ocil-test function"
    exit 1
fi

# Deploy main OCIL function
print_status "Deploying OCIL generation function..."
if supabase functions deploy quick-generate-ocil; then
    print_success "quick-generate-ocil function deployed"
else
    print_error "Failed to deploy quick-generate-ocil function"
    exit 1
fi

echo ""
echo "🧪 Testing Deployment"
echo "====================="

# Get project URL
project_url=$(supabase status | grep "API URL" | awk '{print $3}' || echo "")

if [ -z "$project_url" ]; then
    print_warning "Could not auto-detect project URL. Please test manually."
else
    print_status "Testing OCIL functions at $project_url..."
    
    # Test the test function
    print_status "Testing compatibility check..."
    
    test_response=$(curl -s -X POST "$project_url/functions/v1/ocil-test" \
        -H "Content-Type: application/json" \
        -d '{"test": "routing_logic", "prompt": "A cute cat", "userTier": "premium"}' \
        2>/dev/null || echo "")
    
    if echo "$test_response" | grep -q "success.*true"; then
        print_success "Compatibility test passed"
    else
        print_warning "Compatibility test may have issues. Check manually with:"
        echo "  curl -X POST $project_url/functions/v1/ocil-test -H 'Content-Type: application/json' -d '{\"test\": \"routing_logic\"}'"
    fi
    
    # Test the main function
    print_status "Testing OCIL generation..."
    
    gen_response=$(curl -s -X POST "$project_url/functions/v1/quick-generate-ocil" \
        -H "Content-Type: application/json" \
        -d '{"prompt": "A test prompt", "userTier": "free"}' \
        2>/dev/null || echo "")
    
    if echo "$gen_response" | grep -q "success"; then
        print_success "OCIL generation test completed"
    else
        print_warning "OCIL generation test may have issues. This is expected if API keys are not configured."
    fi
fi

echo ""
echo "📊 Current Configuration"
echo "========================"

print_status "Current Supabase secrets:"
supabase secrets list | grep -E "(HUGGINGFACE_API_KEY|OPENAI_API_KEY|OCIL_)" || echo "No OCIL secrets found"

echo ""
echo "✅ Deployment Complete!"
echo "======================="

print_success "OCIL has been deployed with the following configuration:"
echo "  • OCIL enabled: true"
echo "  • Rollout percentage: 10% of users"
echo "  • Test function: deployed"
echo "  • Generation function: deployed"

echo ""
echo "🔗 Next Steps:"
echo "1. Test the deployment manually:"
echo "   curl -X POST $project_url/functions/v1/ocil-test \\"
echo "     -H 'Content-Type: application/json' \\"
echo "     -d '{\"test\": \"full_compatibility\"}'"
echo ""
echo "2. Update your frontend to call quick-generate-ocil instead of quick-generate"
echo ""
echo "3. Monitor performance and gradually increase rollout:"
echo "   supabase secrets set OCIL_ROLLOUT_PERCENTAGE=25"
echo "   supabase secrets set OCIL_ROLLOUT_PERCENTAGE=50"
echo "   supabase secrets set OCIL_ROLLOUT_PERCENTAGE=100"
echo ""
echo "4. If issues occur, disable OCIL instantly:"
echo "   supabase secrets set OCIL_ENABLED=false"

echo ""
print_warning "Important: Configure your API keys to enable full functionality!"
echo "Without API keys, the system will use fallback behavior."

echo ""
print_success "OCIL deployment completed successfully! 🎉"
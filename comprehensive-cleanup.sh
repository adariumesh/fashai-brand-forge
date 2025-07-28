#!/bin/bash

# Comprehensive cleanup script for fashai-brand-forge repository
# This script removes all duplicates and redundant files based on the DEFINITIVE_SAFE_DELETE_LIST.md

echo "Starting comprehensive repository cleanup..."

# PHASE 1: Check for duplicate React applications
echo "Phase 1: Checking for duplicate React applications..."
# These might have already been removed or might not exist in this clone
if [ -d "new-canvas" ]; then
  echo "Removing new-canvas directory..."
  rm -rf new-canvas/
fi

if [ -d "promptheos-library-main" ]; then
  echo "Removing promptheos-library-main directory..."
  rm -rf promptheos-library-main/
fi

# PHASE 2: Remove commented out pages
echo "Phase 2: Removing commented out pages..."
# These might have already been removed
for page in AdminDashboard CreatorDashboard UserProfile EditProfile Place Catalog FamousDesigns DesignFeedPage; do
  if [ -f "src/pages/${page}.tsx" ]; then
    echo "Removing src/pages/${page}.tsx..."
    rm -f "src/pages/${page}.tsx"
  fi
done

# PHASE 3: Remove unused components
echo "Phase 3: Removing unused components..."

# Admin Components
if [ -d "src/components/admin" ]; then
  echo "Removing src/components/admin/ directory..."
  rm -rf src/components/admin/
fi

# Enterprise Components
if [ -d "src/components/enterprise" ]; then
  echo "Removing src/components/enterprise/ directory..."
  rm -rf src/components/enterprise/
fi

# Testing Components
if [ -d "src/components/testing" ]; then
  echo "Removing src/components/testing/ directory..."
  rm -rf src/components/testing/
fi

# Unused Design Components
for component in Phase1DesignFlow UnifiedPhase1Flow DesignSuccessFlow PromptForm OnboardingTour StyleExamples DesignPreviewRefine PromptEnhancementDemo InstantPreview; do
  if [ -f "src/components/design/${component}.tsx" ]; then
    echo "Removing src/components/design/${component}.tsx..."
    rm -f "src/components/design/${component}.tsx"
  fi
done

# Gallery/Social Components
for component in DesignFeed FamousDesignsGallery; do
  if [ -f "src/components/gallery/${component}.tsx" ]; then
    echo "Removing src/components/gallery/${component}.tsx..."
    rm -f "src/components/gallery/${component}.tsx"
  fi
done

if [ -f "src/components/social/QuickShare.tsx" ]; then
  echo "Removing src/components/social/QuickShare.tsx..."
  rm -f "src/components/social/QuickShare.tsx"
fi

# Place Page Components
for component in PlacementControls ProductPreview SaveDesignButton; do
  if [ -f "src/components/place/${component}.tsx" ]; then
    echo "Removing src/components/place/${component}.tsx..."
    rm -f "src/components/place/${component}.tsx"
  fi
done

# Creative Components
if [ -f "src/components/creative/CreativeBriefBuilder.tsx" ]; then
  echo "Removing src/components/creative/CreativeBriefBuilder.tsx..."
  rm -f "src/components/creative/CreativeBriefBuilder.tsx"
fi

if [ -f "src/components/design/CreativeBriefSection.tsx" ]; then
  echo "Removing src/components/design/CreativeBriefSection.tsx..."
  rm -f "src/components/design/CreativeBriefSection.tsx"
fi

# Canvas Duplicates
for component in Phase1CanvasEditor; do
  if [ -f "src/components/canvas/${component}.tsx" ]; then
    echo "Removing src/components/canvas/${component}.tsx..."
    rm -f "src/components/canvas/${component}.tsx"
  fi
done

for component in UnifiedCanvasEditor DesignCanvas CanvasAdapter; do
  if [ -f "src/features/canvas/components/${component}.tsx" ]; then
    echo "Removing src/features/canvas/components/${component}.tsx..."
    rm -f "src/features/canvas/components/${component}.tsx"
  fi
done

# PHASE 4: Remove unused services & utilities
echo "Phase 4: Removing unused services and utilities..."

# External Service Integrations
for service in stockPhotoService templateService famousDesignsService; do
  if [ -f "src/services/${service}.ts" ]; then
    echo "Removing src/services/${service}.ts..."
    rm -f "src/services/${service}.ts"
  fi
done

# Utility Services
for util in unsplashService imagekitService replicateService collaborationService abTesting; do
  if [ -f "src/utils/${util}.ts" ]; then
    echo "Removing src/utils/${util}.ts..."
    rm -f "src/utils/${util}.ts"
  fi
done

if [ -f "src/lib/trendingAlgorithm.ts" ]; then
  echo "Removing src/lib/trendingAlgorithm.ts..."
  rm -f "src/lib/trendingAlgorithm.ts"
fi

# Over-Engineered AI Services
for service in advancedPromptEnhancer multiModalAI aiServiceRouter; do
  if [ -f "src/lib/${service}.ts" ]; then
    echo "Removing src/lib/${service}.ts..."
    rm -f "src/lib/${service}.ts"
  fi
done

# Unused Data Files
if [ -f "src/data/famousDesigns.ts" ]; then
  echo "Removing src/data/famousDesigns.ts..."
  rm -f "src/data/famousDesigns.ts"
fi

if [ -f "src/features/canvas/data/products.ts" ]; then
  echo "Removing src/features/canvas/data/products.ts..."
  rm -f "src/features/canvas/data/products.ts"
fi

# PHASE 5: Remove unused Edge Functions
echo "Phase 5: Removing unused Edge Functions..."

for func in advanced-marketplace-search process-creator-payouts 4k-enhancement multi-modal-generate enhanced-background-removal generate-mockups ai-surprise-me test-printify-auth test-product-catalog ai-prompt-analysis platform-health-check; do
  if [ -d "supabase/functions/${func}" ]; then
    echo "Removing supabase/functions/${func}/ directory..."
    rm -rf "supabase/functions/${func}/"
  fi
done

# PHASE 6: Remove unused database migrations
echo "Phase 6: Removing unused database migrations..."

for migration in 20250709_add_social_sharing.sql 20250709_add_user_profiles_social.sql 20250709_add_collaboration_features.sql 20250701_create_marketplace_tables.sql 20250703_add_asset_approval_workflow.sql 20250709_add_search_functions.sql 20250709_add_analytics_discovery.sql 20250710_add_design_templates.sql 20240704000001_create_printify_cache.sql; do
  if [ -f "supabase/migrations/${migration}" ]; then
    echo "Removing supabase/migrations/${migration}..."
    rm -f "supabase/migrations/${migration}"
  fi
done

# PHASE 7: Remove redundant testing
echo "Phase 7: Removing redundant testing..."

# Remove entire test directories
for dir in accessibility user-experience security performance; do
  if [ -d "tests/${dir}" ]; then
    echo "Removing tests/${dir}/ directory..."
    rm -rf "tests/${dir}/"
  fi
done

# Keep specific test files if needed
if [ -d "tests/security" ]; then
  mkdir -p "tests/security"
  if [ -f "tests/security/xss-protection.test.ts" ]; then
    echo "Keeping tests/security/xss-protection.test.ts..."
    cp "tests/security/xss-protection.test.ts" "tests/security/xss-protection.test.ts.keep"
    rm -rf "tests/security/"
    mkdir -p "tests/security"
    mv "tests/security/xss-protection.test.ts.keep" "tests/security/xss-protection.test.ts"
  fi
fi

if [ -d "tests/performance" ]; then
  mkdir -p "tests/performance"
  if [ -f "tests/performance/basics.test.ts" ]; then
    echo "Keeping tests/performance/basics.test.ts..."
    cp "tests/performance/basics.test.ts" "tests/performance/basics.test.ts.keep"
    rm -rf "tests/performance/"
    mkdir -p "tests/performance"
    mv "tests/performance/basics.test.ts.keep" "tests/performance/basics.test.ts"
  fi
fi

# Remove specific test files
for test in enhancementService.test.ts multiModalAI.integration.test.ts aiServiceRouter.test.ts aiCache.test.ts; do
  if [ -f "src/lib/__tests__/${test}" ]; then
    echo "Removing src/lib/__tests__/${test}..."
    rm -f "src/lib/__tests__/${test}"
  fi
  if [ -f "src/utils/__tests__/${test}" ]; then
    echo "Removing src/utils/__tests__/${test}..."
    rm -f "src/utils/__tests__/${test}"
  fi
done

# PHASE 8: Remove development artifacts
echo "Phase 8: Removing development artifacts..."

# Build Analysis Scripts
for script in analyze-dependencies.js measure-bundle-optimization.js measure-bundle-size.js measure-lazy-loading-impact.js measure-real-coverage.js quick-bundle-analysis.js typescript-audit.js independent-validation.js; do
  if [ -f "scripts/${script}" ]; then
    echo "Removing scripts/${script}..."
    rm -f "scripts/${script}"
  fi
done

# Build Artifacts
for artifact in bundle-analysis-results.js bundle-size-analysis.md calculate_bundle_size.py coverage-analyzer.js fix-console-logs.cjs run-preview.sh validate-e2e-journey.js validate-phase1.js test-4k-enhancement.js; do
  if [ -f "${artifact}" ]; then
    echo "Removing ${artifact}..."
    rm -f "${artifact}"
  fi
done

# Stats and Analysis Results
if [ -d "stats" ]; then
  echo "Removing stats/ directory..."
  rm -rf "stats/"
fi

# PHASE 9: Remove redundant documentation
echo "Phase 9: Removing redundant documentation..."

for doc in AI_TRANSFORMATION_SUMMARY.md BUNDLE_OPTIMIZATION_PLAN.md CANVAS_COMPATIBILITY_ANALYSIS.md CANVAS_LAZY_LOADING_IMPLEMENTATION.md CANVAS_MIGRATION_PLAN.md DELETE_THESE_FILES.md DEPLOY_4K_ENHANCEMENT.md E2E_JOURNEY_VALIDATION_REPORT.md PHASE1_COMPLIANCE_SUMMARY.md PHASE1_FINAL_STATUS.md PHASE1_HONEST_STATUS.md POST_RESTRUCTURING_BUNDLE_ANALYSIS.md SECURITY_IMPROVEMENTS.md REPLICATE_SETUP.md PRINTIFY_SETUP.md; do
  if [ -f "${doc}" ]; then
    echo "Removing ${doc}..."
    rm -f "${doc}"
  fi
done

# PHASE 10: Remove backup files and empty directories
echo "Phase 10: Removing backup files and empty directories..."

# Remove backup files
find src -type f -name "*.backup.*" -o -name "*.old.*" -o -name "*.deprecated.*" -o -name "*.bak.*" -delete

# Remove empty directories
find src -type d -empty -delete

echo "Comprehensive cleanup complete!"
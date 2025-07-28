#!/bin/bash

# Cleanup script for fashai-brand-forge repository
# This script removes duplicates and redundant files to streamline the codebase
# Based on DEFINITIVE_SAFE_DELETE_LIST.md

echo "Starting repository cleanup..."

# PHASE 1: Commented out pages (100% SAFE)
echo "Phase 1: Removing commented out pages..."
rm -f src/pages/AdminDashboard.tsx
rm -f src/pages/CreatorDashboard.tsx
rm -f src/pages/UserProfile.tsx
rm -f src/pages/EditProfile.tsx
rm -f src/pages/Place.tsx
rm -f src/pages/Catalog.tsx
rm -f src/pages/FamousDesigns.tsx
rm -f src/pages/DesignFeedPage.tsx

# PHASE 2: Unused components (100% SAFE)
echo "Phase 2: Removing unused components..."
# Admin Components (Entire Folder)
rm -rf src/components/admin/

# Enterprise Components (Entire Folder)
rm -rf src/components/enterprise/

# Unused Design Components
rm -f src/components/design/Phase1DesignFlow.tsx
rm -f src/components/design/UnifiedPhase1Flow.tsx
rm -f src/components/design/DesignSuccessFlow.tsx
rm -f src/components/design/PromptForm.tsx
rm -f src/components/design/OnboardingTour.tsx
rm -f src/components/design/StyleExamples.tsx
rm -f src/components/design/DesignPreviewRefine.tsx
rm -f src/components/design/PromptEnhancementDemo.tsx
rm -f src/components/design/InstantPreview.tsx

# Gallery/Social Components
rm -f src/components/gallery/DesignFeed.tsx
rm -f src/components/gallery/FamousDesignsGallery.tsx
rm -f src/components/social/QuickShare.tsx

# Place Page Components
rm -f src/components/place/PlacementControls.tsx
rm -f src/components/place/ProductPreview.tsx
rm -f src/components/place/SaveDesignButton.tsx

# Creative Components
rm -f src/components/creative/CreativeBriefBuilder.tsx
rm -f src/components/design/CreativeBriefSection.tsx

# Canvas Duplicates
rm -f src/components/canvas/Phase1CanvasEditor.tsx
rm -f src/features/canvas/components/UnifiedCanvasEditor.tsx
rm -f src/features/canvas/components/DesignCanvas.tsx
rm -f src/features/canvas/components/CanvasAdapter.tsx

# Testing Components
rm -rf src/components/testing/

# PHASE 3: Unused services & utilities (100% SAFE)
echo "Phase 3: Removing unused services and utilities..."
# External Service Integrations
rm -f src/services/stockPhotoService.ts
rm -f src/services/templateService.ts
rm -f src/services/famousDesignsService.ts
rm -f src/utils/unsplashService.ts
rm -f src/utils/imagekitService.ts
rm -f src/utils/replicateService.ts

# Enterprise/Social Utilities
rm -f src/utils/collaborationService.ts
rm -f src/utils/abTesting.ts
rm -f src/lib/trendingAlgorithm.ts

# Over-Engineered AI Services
rm -f src/lib/advancedPromptEnhancer.ts
rm -f src/lib/multiModalAI.ts
rm -f src/utils/aiServiceRouter.ts

# Unused Data Files
rm -f src/data/famousDesigns.ts
rm -f src/features/canvas/data/products.ts

# PHASE 4: Unused Edge Functions (100% SAFE)
echo "Phase 4: Removing unused Edge Functions..."
rm -rf supabase/functions/advanced-marketplace-search/
rm -rf supabase/functions/process-creator-payouts/
rm -rf supabase/functions/4k-enhancement/
rm -rf supabase/functions/multi-modal-generate/
rm -rf supabase/functions/enhanced-background-removal/
rm -rf supabase/functions/generate-mockups/
rm -rf supabase/functions/ai-surprise-me/
rm -rf supabase/functions/test-printify-auth/
rm -rf supabase/functions/test-product-catalog/
rm -rf supabase/functions/ai-prompt-analysis/
rm -rf supabase/functions/platform-health-check/

# PHASE 5: Unused database migrations (70% SAFE)
echo "Phase 5: Removing unused database migrations..."
rm -f supabase/migrations/20250709_add_social_sharing.sql
rm -f supabase/migrations/20250709_add_user_profiles_social.sql
rm -f supabase/migrations/20250709_add_collaboration_features.sql
rm -f supabase/migrations/20250701_create_marketplace_tables.sql
rm -f supabase/migrations/20250703_add_asset_approval_workflow.sql
rm -f supabase/migrations/20250709_add_search_functions.sql
rm -f supabase/migrations/20250709_add_analytics_discovery.sql
rm -f supabase/migrations/20250710_add_design_templates.sql
rm -f supabase/migrations/20240704000001_create_printify_cache.sql

# PHASE 6: Redundant testing (90% SAFE)
echo "Phase 6: Removing redundant testing..."
rm -rf tests/accessibility/
rm -rf tests/user-experience/
rm -rf tests/security/
rm -f tests/security/xss-protection.test.ts
rm -rf tests/performance/
rm -f tests/performance/basics.test.ts
rm -f src/lib/__tests__/enhancementService.test.ts
rm -f src/lib/__tests__/multiModalAI.integration.test.ts
rm -f src/utils/__tests__/aiServiceRouter.test.ts
rm -f src/utils/__tests__/aiCache.test.ts

# PHASE 7: Development artifacts (100% SAFE)
echo "Phase 7: Removing development artifacts..."
# Build Analysis Scripts
rm -f scripts/analyze-dependencies.js
rm -f scripts/measure-bundle-optimization.js
rm -f scripts/measure-bundle-size.js
rm -f scripts/measure-lazy-loading-impact.js
rm -f scripts/measure-real-coverage.js
rm -f scripts/quick-bundle-analysis.js
rm -f scripts/typescript-audit.js
rm -f scripts/independent-validation.js

# Build Artifacts
rm -f bundle-analysis-results.js
rm -f bundle-size-analysis.md
rm -f calculate_bundle_size.py
rm -f coverage-analyzer.js
rm -f fix-console-logs.cjs
rm -f run-preview.sh
rm -f validate-e2e-journey.js
rm -f validate-phase1.js
rm -f test-4k-enhancement.js

# Stats and Analysis Results
rm -rf stats/

# PHASE 8: Redundant documentation (100% SAFE)
echo "Phase 8: Removing redundant documentation..."
rm -f AI_TRANSFORMATION_SUMMARY.md
rm -f BUNDLE_OPTIMIZATION_PLAN.md
rm -f CANVAS_COMPATIBILITY_ANALYSIS.md
rm -f CANVAS_LAZY_LOADING_IMPLEMENTATION.md
rm -f CANVAS_MIGRATION_PLAN.md
rm -f DELETE_THESE_FILES.md
rm -f DEPLOY_4K_ENHANCEMENT.md
rm -f E2E_JOURNEY_VALIDATION_REPORT.md
rm -f PHASE1_COMPLIANCE_SUMMARY.md
rm -f PHASE1_FINAL_STATUS.md
rm -f PHASE1_HONEST_STATUS.md
rm -f POST_RESTRUCTURING_BUNDLE_ANALYSIS.md
rm -f SECURITY_IMPROVEMENTS.md
rm -f REPLICATE_SETUP.md
rm -f PRINTIFY_SETUP.md

echo "Cleanup complete! Repository has been streamlined."
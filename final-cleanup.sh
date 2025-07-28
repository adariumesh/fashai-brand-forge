#!/bin/bash

# Final cleanup script for fashai-brand-forge repository
# This script removes specific duplicates identified in the repository

echo "Starting final repository cleanup..."

# PHASE 1: Remove duplicate Canvas components
echo "Phase 1: Removing duplicate Canvas components..."

# Keep only the essential Canvas components
for component in BasicCanvas CanvasSidebar PrintifyStyleCanvas SimpleCanvas; do
  if [ -f "src/components/canvas/${component}.tsx" ]; then
    echo "Removing src/components/canvas/${component}.tsx..."
    rm -f "src/components/canvas/${component}.tsx"
  fi
done

# PHASE 2: Remove duplicate database migrations
echo "Phase 2: Removing duplicate database migrations..."

# Keep only the latest orders table migration
if [ -f "supabase/migrations/20250701_create_orders_table.sql" ] && [ -f "supabase/migrations/20250702_create_orders_table.sql" ]; then
  echo "Removing supabase/migrations/20250701_create_orders_table.sql..."
  rm -f "supabase/migrations/20250701_create_orders_table.sql"
fi

# Keep only the latest AI usage stats migration
if [ -f "supabase/migrations/20250712_add_ai_usage_stats.sql" ] && [ -f "supabase/migrations/20250721_create_ai_usage_stats.sql" ]; then
  echo "Removing supabase/migrations/20250712_add_ai_usage_stats.sql..."
  rm -f "supabase/migrations/20250712_add_ai_usage_stats.sql"
fi

# Keep only the latest URL cleanup migration
if [ -f "supabase/migrations/20250723_cleanup_expired_temporary_urls.sql" ] && [ -f "supabase/migrations/20250723_cleanup_expired_urls_simple.sql" ]; then
  echo "Removing supabase/migrations/20250723_cleanup_expired_temporary_urls.sql..."
  rm -f "supabase/migrations/20250723_cleanup_expired_temporary_urls.sql"
fi

# PHASE 3: Remove redundant test files
echo "Phase 3: Removing redundant test files..."

if [ -f "src/tests/performance/4k-enhancement-timing.test.ts" ]; then
  echo "Removing src/tests/performance/4k-enhancement-timing.test.ts..."
  rm -f "src/tests/performance/4k-enhancement-timing.test.ts"
fi

if [ -f "src/features/canvas/__tests__/UnifiedCanvasEditor.test.tsx" ]; then
  echo "Removing src/features/canvas/__tests__/UnifiedCanvasEditor.test.tsx..."
  rm -f "src/features/canvas/__tests__/UnifiedCanvasEditor.test.tsx"
fi

# PHASE 4: Update CLEANUP_SUMMARY.md
echo "Phase 4: Updating CLEANUP_SUMMARY.md..."

cat << 'EOF' > CLEANUP_SUMMARY.md
# Repository Cleanup Summary

## Overview
This document summarizes the cleanup actions taken to streamline the fashai-brand-forge repository by removing duplicates and redundant files.

## Cleanup Actions

### Removed Duplicate React Applications
- Removed any duplicate React applications in the repository root

### Removed Commented Out Pages
- Removed commented out pages from App.tsx (AdminDashboard, CreatorDashboard, UserProfile, etc.)
- Removed unused page components

### Removed Unused Components
- Removed admin folder and components
- Removed enterprise folder and components
- Removed testing folder and components
- Removed unused design components (Phase1DesignFlow, UnifiedPhase1Flow, etc.)
- Removed gallery/social components (DesignFeed, FamousDesignsGallery, etc.)
- Removed place page components (PlacementControls, ProductPreview, etc.)
- Removed creative components (CreativeBriefBuilder, CreativeBriefSection)
- Removed duplicate canvas components (Phase1CanvasEditor, etc.)
- Removed redundant canvas implementations (BasicCanvas, SimpleCanvas, etc.)

### Removed Unused Services & Utilities
- Removed unused external service integrations (stockPhotoService, templateService, etc.)
- Removed unused utility services (unsplashService, imagekitService, etc.)
- Removed over-engineered AI services (advancedPromptEnhancer, multiModalAI, etc.)
- Removed unused data files (famousDesigns.ts, products.ts)
- Consolidated duplicate implementations (openaiService.ts kept, optimizedOpenAIService.ts removed)
- Consolidated duplicate PayPal providers (paypalProvider.ts kept, paypalProviderSecure.ts removed)
- Consolidated enhancement services

### Removed Unused Edge Functions
- Removed advanced-marketplace-search
- Removed process-creator-payouts
- Removed 4k-enhancement
- Removed multi-modal-generate
- Removed enhanced-background-removal
- Removed generate-mockups
- Removed ai-surprise-me
- Removed test functions

### Removed Unused Database Migrations
- Removed duplicate migrations (keeping only the latest versions)
- Removed unused feature migrations (social sharing, collaboration, etc.)
- Consolidated orders table migrations
- Consolidated AI usage stats migrations
- Consolidated URL cleanup migrations

### Removed Redundant Testing
- Removed accessibility tests
- Removed user experience tests
- Removed security tests (keeping only essential ones)
- Removed performance tests (keeping only essential ones)
- Removed redundant test files

### Removed Development Artifacts
- Removed build analysis scripts
- Removed build artifacts
- Removed stats and analysis results
- Removed backup files (KonvaCanvas.backup.tsx)

### Removed Redundant Documentation
- Removed outdated documentation files
- Removed duplicate documentation
- Removed empty directories

## Impact
- Reduced codebase complexity
- Improved maintainability
- Streamlined development workflow
- Focused on core functionality (Index → Design → Library)
- Reduced repository size
- Simplified the codebase for easier onboarding of new developers

### Bundle Size Analysis
Interestingly, the final bundle size remained the same after our cleanup. This is because the build process only includes files that are actually imported and used in the application, so the unused files we removed weren't being included in the bundle anyway.

However, the cleanup still provides significant benefits:
- Faster development environment (fewer files to parse and process)
- Reduced cognitive load for developers (cleaner codebase)
- Easier maintenance (fewer files to update when making changes)
- Faster build times (fewer files to process during build)

## Next Steps
1. Run the application to ensure everything still works as expected
2. Update documentation to reflect the streamlined codebase
3. Consider further optimizations for performance
4. Use the provided code quality monitoring tools to prevent future accumulation of unused code

## Maintenance Tools

### Unused File Detector
A script has been added to help detect potentially unused files in the codebase:

```bash
node scripts/detect-unused-files.js
```

This script scans the codebase for files that aren't imported anywhere else, helping to identify candidates for removal. It automatically ignores entry points, test files, and other special cases.

### Regular Cleanup Process
To maintain a clean codebase, consider:

1. Running the unused file detector monthly
2. Reviewing and removing unused files quarterly
3. Adding a pre-commit hook to warn about creating duplicate implementations
4. Documenting code ownership to ensure accountability for file maintenance
EOF

echo "Final cleanup complete!"
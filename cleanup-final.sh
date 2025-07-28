#!/bin/bash

# Final cleanup script for fashai-brand-forge repository
# This script consolidates duplicate implementations

echo "Starting final repository cleanup..."

# Consolidate OpenAI services
echo "Consolidating OpenAI services..."
# Since optimizedOpenAIService.ts is only used in one test file, we'll keep openaiService.ts as the main implementation
# and update the test to use it instead

# Check if the test file exists before attempting to modify it
if [ -f "src/tests/workflows/complete-e2e-journey.test.tsx" ]; then
  sed -i 's/import { optimizedOpenAIService } from .\/lib\/optimizedOpenAIService./import { openaiService } from .\/lib\/openaiService./' src/tests/workflows/complete-e2e-journey.test.tsx
  sed -i 's/optimizedOpenAIService/openaiService/g' src/tests/workflows/complete-e2e-journey.test.tsx
  # Now we can safely remove the optimized version
  rm -f src/lib/optimizedOpenAIService.ts
fi

# Consolidate PayPal providers
echo "Consolidating PayPal providers..."
# paypalProviderSecure.ts is not imported anywhere, so we can safely remove it
rm -f src/lib/paypalProviderSecure.ts

# Consolidate enhancement services
echo "Consolidating enhancement services..."
# Check if both files exist
if [ -f "src/lib/enhancementService.ts" ] && [ -f "src/lib/optimizedEnhancementService.ts" ]; then
  # Check which one is imported more
  enhance_count=$(grep -r "import.*from.*lib/enhancementService" --include="*.tsx" --include="*.ts" src | wc -l)
  optimized_count=$(grep -r "import.*from.*lib/optimizedEnhancementService" --include="*.tsx" --include="*.ts" src | wc -l)
  
  if [ "$optimized_count" -gt "$enhance_count" ]; then
    # If optimized is used more, keep it and remove the other
    rm -f src/lib/enhancementService.ts
  else
    # Otherwise, keep the original and remove the optimized
    rm -f src/lib/optimizedEnhancementService.ts
  fi
fi

# Remove any empty directories again
echo "Removing empty directories..."
find src -type d -empty -delete

echo "Final cleanup complete!"
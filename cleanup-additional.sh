#!/bin/bash

# Additional cleanup script for fashai-brand-forge repository
# This script removes additional duplicates and redundant files

echo "Starting additional repository cleanup..."

# Remove backup files
echo "Removing backup files..."
rm -f src/components/canvas/KonvaCanvas.backup.tsx

# Check for duplicate canvas implementations
echo "Analyzing canvas implementations..."
# We'll keep the main canvas components and remove duplicates
# Based on the App.tsx, we need to keep Canvas.tsx and LegacyCanvas.tsx pages

# Let's check for any other backup files
echo "Checking for other backup files..."
find src -type f -name "*.backup.*" -o -name "*.old.*" -o -name "*.deprecated.*" -o -name "*.bak.*" -delete

# Remove any empty directories
echo "Removing empty directories..."
find src -type d -empty -delete

echo "Additional cleanup complete!"
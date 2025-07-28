#!/usr/bin/env node

/**
 * Unused File Detector
 * 
 * This script analyzes the codebase to detect potentially unused files.
 * It works by:
 * 1. Finding all .ts and .tsx files in the src directory
 * 2. For each file, checking if it's imported anywhere else in the codebase
 * 3. Reporting files that aren't imported anywhere (except index files and direct entry points)
 * 
 * Usage: node scripts/detect-unused-files.js
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

// Get __dirname equivalent in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const SRC_DIR = path.resolve(__dirname, '../src');
const EXTENSIONS = ['.ts', '.tsx'];
const IGNORE_PATTERNS = [
  // Entry points
  'index.ts',
  'index.tsx',
  'main.ts',
  'main.tsx',
  'App.tsx',
  // Pages (direct routes)
  '/pages/',
  // Test files
  '.test.ts',
  '.test.tsx',
  '.spec.ts',
  '.spec.tsx',
  '__tests__',
  // Type definitions
  '.d.ts',
  // Vite/environment files
  'vite-env.d.ts',
  // Config files
  '.config.ts',
];

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

/**
 * Find all TypeScript files in the src directory
 */
function findAllTypeScriptFiles() {
  const files = [];
  
  function scanDirectory(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      
      if (entry.isDirectory()) {
        scanDirectory(fullPath);
      } else if (entry.isFile() && EXTENSIONS.includes(path.extname(entry.name))) {
        files.push(fullPath);
      }
    }
  }
  
  scanDirectory(SRC_DIR);
  return files;
}

/**
 * Check if a file should be ignored based on ignore patterns
 */
function shouldIgnoreFile(filePath) {
  const relativePath = path.relative(SRC_DIR, filePath);
  return IGNORE_PATTERNS.some(pattern => relativePath.includes(pattern));
}

/**
 * Check if a file is imported anywhere in the codebase
 */
function isFileImported(filePath) {
  try {
    // Get the file name without extension
    const fileName = path.basename(filePath, path.extname(filePath));
    
    // Create a regex pattern to match imports of this file
    // This handles various import syntaxes and path styles
    const importPatterns = [
      // Standard import
      `import.*from.*['"](.*${fileName})['"]`,
      // Dynamic import
      `import\\(['"].*${fileName}['"]\\)`,
      // Require
      `require\\(['"].*${fileName}['"]\\)`,
    ];
    
    // Join patterns with OR
    const grepPattern = importPatterns.join('|');
    
    // Run grep to find imports
    const result = execSync(`grep -r "${grepPattern}" --include="*.ts" --include="*.tsx" ${SRC_DIR} | grep -v ${filePath}`, { 
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'ignore']
    });
    
    return result.trim().length > 0;
  } catch (error) {
    // grep returns non-zero exit code when no matches are found
    return false;
  }
}

/**
 * Main function
 */
function main() {
  console.log(`${colors.cyan}Scanning for unused files in ${SRC_DIR}...${colors.reset}\n`);
  
  const allFiles = findAllTypeScriptFiles();
  console.log(`${colors.blue}Found ${allFiles.length} TypeScript files${colors.reset}`);
  
  const unusedFiles = [];
  const checkedFiles = [];
  
  // Process each file
  for (const file of allFiles) {
    if (shouldIgnoreFile(file)) {
      continue;
    }
    
    checkedFiles.push(file);
    
    if (!isFileImported(file)) {
      unusedFiles.push(file);
    }
  }
  
  // Report results
  console.log(`\n${colors.blue}Checked ${checkedFiles.length} files (excluding entry points and tests)${colors.reset}`);
  
  if (unusedFiles.length === 0) {
    console.log(`\n${colors.green}✓ No unused files detected!${colors.reset}`);
  } else {
    console.log(`\n${colors.yellow}Found ${unusedFiles.length} potentially unused files:${colors.reset}\n`);
    
    for (const file of unusedFiles) {
      const relativePath = path.relative(process.cwd(), file);
      console.log(`${colors.red}• ${relativePath}${colors.reset}`);
    }
    
    console.log(`\n${colors.yellow}Note: These files might still be used in ways this script cannot detect.${colors.reset}`);
    console.log(`${colors.yellow}Please verify manually before deleting.${colors.reset}`);
  }
}

// Execute main function
main();
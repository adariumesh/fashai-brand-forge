#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

// Read package.json
const packageJsonPath = path.join(projectRoot, 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

// All dependencies to analyze
const allDeps = { ...packageJson.dependencies, ...packageJson.devDependencies };

// Function to recursively find all source files
function findSourceFiles(dir, files = []) {
  const items = fs.readdirSync(dir);
  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules' && item !== 'dist') {
      findSourceFiles(fullPath, files);
    } else if (stat.isFile() && /\.(ts|tsx|js|jsx)$/.test(item)) {
      files.push(fullPath);
    }
  }
  return files;
}

// Find all source files
const sourceFiles = findSourceFiles(path.join(projectRoot, 'src'));

// Read all source file contents
const sourceContent = sourceFiles.map(file => {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (error) {
    return '';
  }
}).join('\n');

// Analyze Radix UI usage
const radixPackages = Object.keys(allDeps).filter(pkg => pkg.startsWith('@radix-ui/'));
const unusedRadixPackages = [];

console.log('🔍 ANALYZING RADIX UI PACKAGE USAGE\n');

radixPackages.forEach(pkg => {
  const isUsed = sourceContent.includes(pkg) || sourceContent.includes(pkg.replace('@radix-ui/react-', ''));
  
  if (!isUsed) {
    unusedRadixPackages.push(pkg);
  }
  
  console.log(`${isUsed ? '✅' : '❌'} ${pkg} - ${isUsed ? 'USED' : 'UNUSED'}`);
});

// Analyze other major dependencies
const majorDeps = [
  'framer-motion',
  'embla-carousel-react',
  'react-day-picker',
  'react-resizable-panels',
  'recharts',
  'cmdk',
  'date-fns',
  'use-debounce',
  'next-themes',
  'node-fetch',
  'unsplash-js',
  'replicate',
  'lovable-tagger'
];

console.log('\n🔍 ANALYZING MAJOR DEPENDENCY USAGE\n');

const unusedMajorDeps = [];
majorDeps.forEach(pkg => {
  if (allDeps[pkg]) {
    const isUsed = sourceContent.includes(`from '${pkg}'`) || 
                   sourceContent.includes(`from "${pkg}"`) ||
                   sourceContent.includes(`import('${pkg}')`) ||
                   sourceContent.includes(`require('${pkg}')`);
    
    if (!isUsed) {
      unusedMajorDeps.push(pkg);
    }
    
    console.log(`${isUsed ? '✅' : '❌'} ${pkg} - ${isUsed ? 'USED' : 'UNUSED'}`);
  }
});

// Calculate potential size savings
const packageSizes = {
  '@radix-ui/react-accordion': 15,
  '@radix-ui/react-alert-dialog': 12,
  '@radix-ui/react-aspect-ratio': 8,
  '@radix-ui/react-collapsible': 10,
  '@radix-ui/react-context-menu': 18,
  '@radix-ui/react-hover-card': 12,
  '@radix-ui/react-menubar': 20,
  '@radix-ui/react-navigation-menu': 25,
  '@radix-ui/react-popover': 15,
  '@radix-ui/react-radio-group': 12,
  '@radix-ui/react-scroll-area': 14,
  '@radix-ui/react-toggle': 8,
  '@radix-ui/react-toggle-group': 12,
  'framer-motion': 65,
  'embla-carousel-react': 30,
  'react-day-picker': 25,
  'react-resizable-panels': 20,
  'recharts': 80,
  'cmdk': 15,
  'date-fns': 35,
  'node-fetch': 20,
  'unsplash-js': 15,
  'replicate': 12,
  'lovable-tagger': 8
};

let totalSavings = 0;
const allUnused = [...unusedRadixPackages, ...unusedMajorDeps];

console.log('\n💾 POTENTIAL BUNDLE SIZE SAVINGS\n');

allUnused.forEach(pkg => {
  const size = packageSizes[pkg] || 10; // default estimate
  totalSavings += size;
  console.log(`📦 ${pkg}: ~${size}KB`);
});

console.log(`\n🎯 TOTAL POTENTIAL SAVINGS: ~${totalSavings}KB`);
console.log(`🎯 TARGET: 70KB reduction`);
console.log(`🎯 STATUS: ${totalSavings >= 70 ? '✅ TARGET ACHIEVABLE' : '⚠️ NEED MORE OPTIMIZATION'}`);

// Generate removal script
console.log('\n📝 REMOVAL COMMANDS:\n');
if (allUnused.length > 0) {
  console.log(`npm uninstall ${allUnused.join(' ')}`);
} else {
  console.log('No unused dependencies found to remove.');
}

// Export results for other scripts
const results = {
  unusedRadixPackages,
  unusedMajorDeps,
  totalPotentialSavings: totalSavings,
  targetAchievable: totalSavings >= 70,
  allUnused
};

fs.writeFileSync(
  path.join(projectRoot, 'dependency-analysis-result.json'),
  JSON.stringify(results, null, 2)
);

console.log('\n✅ Analysis complete! Results saved to dependency-analysis-result.json');
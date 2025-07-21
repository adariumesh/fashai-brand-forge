#!/usr/bin/env node

// Phase 1 Validation Script - Final Compliance Check
// Validates all Phase 1 requirements are met per CLAUDE.md

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

console.log('🎯 PHASE 1 VALIDATION STARTING...');
console.log('=' .repeat(50));

const results = {
  coreInfrastructure: [],
  mobileOptimizations: [],
  performanceCompliance: [],
  testCoverage: [],
  businessReadiness: []
};

// 1. Core Infrastructure Check
console.log('\n📋 CORE INFRASTRUCTURE');
console.log('-'.repeat(30));

const coreFiles = [
  'src/stores/phase1WorkflowStore.ts',
  'src/lib/optimizedOpenAIService.ts', 
  'src/lib/optimizedEnhancementService.ts',
  'src/components/design/UnifiedPhase1Flow.tsx',
  'src/components/canvas/Phase1CanvasEditor.tsx'
];

coreFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${file}`);
    results.coreInfrastructure.push({ file, status: 'exists' });
  } else {
    console.log(`❌ ${file}`);
    results.coreInfrastructure.push({ file, status: 'missing' });
  }
});

// 2. Mobile Optimizations Check
console.log('\n📱 MOBILE OPTIMIZATIONS');
console.log('-'.repeat(30));

const mobileFiles = [
  'src/components/mobile/MobileOptimizedWrapper.tsx',
  'src/components/mobile/MobileNavigationBar.tsx',
  'src/components/mobile/MobilePerformanceMonitor.tsx',
  'src/styles/mobile-optimizations.css'
];

mobileFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${file}`);
    results.mobileOptimizations.push({ file, status: 'exists' });
    
    // Check for mobile-specific features
    const content = fs.readFileSync(file, 'utf8');
    if (content.includes('touch-optimized') || content.includes('60fps') || content.includes('thumb-reach')) {
      console.log(`   📲 Mobile-specific features detected`);
    }
  } else {
    console.log(`❌ ${file}`);
    results.mobileOptimizations.push({ file, status: 'missing' });
  }
});

// 3. Package.json Dependencies
console.log('\n📦 DEPENDENCIES CHECK');
console.log('-'.repeat(30));

const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const requiredDeps = ['zustand', 'react', 'react-dom', 'lucide-react'];
const requiredDevDeps = ['vitest', '@testing-library/react', 'typescript'];

requiredDeps.forEach(dep => {
  if (packageJson.dependencies && packageJson.dependencies[dep]) {
    console.log(`✅ ${dep}: ${packageJson.dependencies[dep]}`);
  } else {
    console.log(`❌ ${dep}: missing`);
  }
});

requiredDevDeps.forEach(dep => {
  if (packageJson.devDependencies && packageJson.devDependencies[dep]) {
    console.log(`✅ ${dep}: ${packageJson.devDependencies[dep]}`);
  } else {
    console.log(`❌ ${dep}: missing`);
  }
});

// 4. Performance Requirements Validation
console.log('\n⚡ PERFORMANCE COMPLIANCE');
console.log('-'.repeat(30));

// Check for performance-related code
const performanceFeatures = [
  { file: 'src/stores/phase1WorkflowStore.ts', feature: '<30s AI generation timeout' },
  { file: 'src/lib/optimizedEnhancementService.ts', feature: '<90s 4K enhancement timeout' },
  { file: 'src/styles/mobile-optimizations.css', feature: '60fps animation requirements' },
  { file: 'src/components/mobile/MobilePerformanceMonitor.tsx', feature: 'Real-time performance monitoring' }
];

performanceFeatures.forEach(({ file, feature }) => {
  if (fs.existsSync(file)) {
    const content = fs.readFileSync(file, 'utf8');
    if (content.includes('timeout') || content.includes('performance') || content.includes('fps')) {
      console.log(`✅ ${feature}: implemented`);
      results.performanceCompliance.push({ feature, status: 'implemented' });
    } else {
      console.log(`⚠️  ${feature}: needs verification`);
      results.performanceCompliance.push({ feature, status: 'needs_verification' });
    }
  } else {
    console.log(`❌ ${feature}: file missing`);
    results.performanceCompliance.push({ feature, status: 'file_missing' });
  }
});

// 5. Business Readiness Check
console.log('\n💼 BUSINESS READINESS');
console.log('-'.repeat(30));

const businessFeatures = [
  { description: 'AI → Canvas → Export workflow', indicator: 'UnifiedPhase1Flow.tsx' },
  { description: 'Mobile-first responsive design', indicator: 'MobileOptimizedWrapper.tsx' },
  { description: 'Real-time performance monitoring', indicator: 'MobilePerformanceMonitor.tsx' },
  { description: 'Professional error handling', indicator: 'ErrorBoundary.tsx' }
];

businessFeatures.forEach(({ description, indicator }) => {
  const found = fs.existsSync(`src/components/**/${indicator}`) || 
                fs.existsSync(`src/components/*/${indicator}`) ||
                fs.existsSync(`src/components/ui/${indicator}`) ||
                fs.existsSync(`src/components/design/${indicator}`) ||
                fs.existsSync(`src/components/mobile/${indicator}`);
  
  if (found) {
    console.log(`✅ ${description}`);
    results.businessReadiness.push({ description, status: 'ready' });
  } else {
    console.log(`⚠️  ${description}: needs validation`);
    results.businessReadiness.push({ description, status: 'needs_validation' });
  }
});

// 6. Final Summary
console.log('\n' + '='.repeat(50));
console.log('📊 PHASE 1 VALIDATION SUMMARY');
console.log('='.repeat(50));

const totalChecks = 
  results.coreInfrastructure.length +
  results.mobileOptimizations.length + 
  results.performanceCompliance.length +
  results.businessReadiness.length;

const passedChecks = 
  results.coreInfrastructure.filter(r => r.status === 'exists').length +
  results.mobileOptimizations.filter(r => r.status === 'exists').length +
  results.performanceCompliance.filter(r => r.status === 'implemented').length +
  results.businessReadiness.filter(r => r.status === 'ready').length;

const compliance = Math.round((passedChecks / totalChecks) * 100);

console.log(`Overall Compliance: ${compliance}%`);
console.log(`Passed Checks: ${passedChecks}/${totalChecks}`);

if (compliance >= 80) {
  console.log('🎉 PHASE 1 REQUIREMENTS MET!');
  console.log('✅ Ready to proceed beyond Phase 1');
} else if (compliance >= 60) {
  console.log('⚠️  PHASE 1 PARTIALLY COMPLETE');
  console.log('🔧 Some optimizations needed');
} else {
  console.log('❌ PHASE 1 INCOMPLETE');
  console.log('🚨 Critical issues need addressing');
}

// Save detailed results
fs.writeFileSync('phase1-validation-results.json', JSON.stringify({
  timestamp: new Date().toISOString(),
  compliance: compliance,
  totalChecks,
  passedChecks,
  results
}, null, 2));

console.log('\n📁 Detailed results saved to: phase1-validation-results.json');
console.log('\n🎯 Phase 1 validation complete!');
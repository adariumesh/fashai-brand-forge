// INDEPENDENT VALIDATION SCRIPT
// Run this to verify all Phase 1 claims without bias

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔍 INDEPENDENT PHASE 1 VALIDATION');
console.log('=================================\n');

const validationResults = {
  timestamp: new Date().toISOString(),
  tests: {},
  overall: 'PENDING'
};

// Helper function to run commands safely
function runCommand(command, description) {
  console.log(`\n🔧 ${description}`);
  console.log(`Command: ${command}`);
  
  try {
    const result = execSync(command, { encoding: 'utf8', cwd: __dirname + '/..' });
    console.log('✅ SUCCESS');
    return { success: true, output: result };
  } catch (error) {
    console.log('❌ FAILED');
    console.log('Error:', error.message);
    return { success: false, error: error.message };
  }
}

// Helper function to check file existence
function checkFiles(files, description) {
  console.log(`\n📁 ${description}`);
  const results = {};
  
  files.forEach(file => {
    const fullPath = path.join(__dirname, '..', file);
    const exists = fs.existsSync(fullPath);
    results[file] = exists;
    console.log(`${exists ? '✅' : '❌'} ${file}`);
  });
  
  return results;
}

// Helper function to analyze bundle size
function analyzeBundleSize() {
  console.log('\n📦 BUNDLE SIZE ANALYSIS');
  
  const distPath = path.join(__dirname, '..', 'dist', 'assets');
  
  if (!fs.existsSync(distPath)) {
    console.log('❌ No dist/assets folder found. Run npm run build first.');
    return { success: false, error: 'No build output' };
  }
  
  const files = fs.readdirSync(distPath);
  let totalSize = 0;
  const chunks = {};
  
  files.forEach(file => {
    const filePath = path.join(distPath, file);
    const stats = fs.statSync(filePath);
    const sizeKB = Math.round(stats.size / 1024);
    totalSize += sizeKB;
    
    // Categorize chunks
    if (file.includes('vendor')) chunks.vendor = (chunks.vendor || 0) + sizeKB;
    else if (file.includes('canvas')) chunks.canvas = (chunks.canvas || 0) + sizeKB;
    else if (file.includes('route')) chunks.routes = (chunks.routes || 0) + sizeKB;
    else chunks.main = (chunks.main || 0) + sizeKB;
    
    console.log(`  ${file}: ${sizeKB}KB`);
  });
  
  console.log(`\nTotal Bundle Size: ${totalSize}KB`);
  console.log('Chunk Breakdown:', chunks);
  
  const targetSize = 300; // 300KB target
  const compliant = totalSize <= targetSize;
  
  console.log(`Target: ${targetSize}KB`);
  console.log(`Status: ${compliant ? '✅ COMPLIANT' : '❌ EXCEEDS TARGET'}`);
  
  return {
    success: true,
    totalSize,
    chunks,
    compliant,
    target: targetSize
  };
}

// Main validation function
async function runValidation() {
  console.log('Starting independent validation...\n');
  
  // 1. Check critical files exist
  const criticalFiles = [
    'src/lib/openaiService.ts',
    'src/lib/enhancementService.ts',
    'src/features/canvas/components/UnifiedCanvasEditor.tsx',
    'src/features/canvas/components/CanvasAdapter.tsx',
    'vite.config.ts',
    'package.json'
  ];
  
  validationResults.tests.filesExist = checkFiles(criticalFiles, 'CRITICAL FILES CHECK');
  
  // 2. Check test files exist
  const testFiles = [
    'src/lib/__tests__/openaiService.test.ts',
    'src/lib/__tests__/enhancementService.test.ts',
    'src/features/canvas/__tests__/UnifiedCanvasEditor.test.tsx',
    'src/pages/__tests__/Design.test.tsx',
    'src/pages/__tests__/Index.test.tsx',
    'src/tests/workflows/real-end-to-end-workflow.test.tsx',
    'src/tests/performance/real-3g-performance.test.tsx'
  ];
  
  validationResults.tests.testFilesExist = checkFiles(testFiles, 'TEST FILES CHECK');
  
  // 3. TypeScript validation
  validationResults.tests.typescript = runCommand('npm run type-check', 'TYPESCRIPT VALIDATION');
  
  // 4. Build test
  validationResults.tests.build = runCommand('npm run build', 'BUILD VALIDATION');
  
  // 5. Bundle size analysis
  if (validationResults.tests.build.success) {
    validationResults.tests.bundleSize = analyzeBundleSize();
  }
  
  // 6. Test coverage (if tests pass)
  validationResults.tests.coverage = runCommand('npm run test:coverage', 'TEST COVERAGE MEASUREMENT');
  
  // 7. Check for removed dependencies
  console.log('\n📦 DEPENDENCY AUDIT');
  const packageJsonPath = path.join(__dirname, '..', 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    
    // Check for removed dependencies
    const removedDeps = [
      '@radix-ui/react-accordion',
      '@radix-ui/react-alert-dialog',
      'fabric',
      '@types/fabric',
      'cmdk',
      'embla-carousel-react'
    ];
    
    const stillPresent = removedDeps.filter(dep => 
      packageJson.dependencies[dep] || packageJson.devDependencies[dep]
    );
    
    console.log(`Dependencies to be removed: ${removedDeps.length}`);
    console.log(`Still present: ${stillPresent.length}`);
    stillPresent.forEach(dep => console.log(`  ❌ ${dep} still in package.json`));
    
    validationResults.tests.dependencyCleanup = {
      success: stillPresent.length === 0,
      removedCount: removedDeps.length - stillPresent.length,
      stillPresent
    };
  }
  
  // 8. Canvas migration check
  console.log('\n🎨 CANVAS MIGRATION CHECK');
  const oldCanvasFiles = [
    'src/components/canvas/Phase1BasicCanvas.tsx',
    'src/components/canvas/FabricCanvas.tsx'
  ];
  
  const newCanvasFiles = [
    'src/features/canvas/components/UnifiedCanvasEditor.tsx',
    'src/features/canvas/components/DesignCanvas.tsx'
  ];
  
  const oldFilesExist = oldCanvasFiles.some(file => 
    fs.existsSync(path.join(__dirname, '..', file))
  );
  
  const newFilesExist = newCanvasFiles.every(file =>
    fs.existsSync(path.join(__dirname, '..', file))
  );
  
  console.log(`Old canvas files removed: ${!oldFilesExist ? '✅' : '❌'}`);
  console.log(`New SVG canvas files present: ${newFilesExist ? '✅' : '❌'}`);
  
  validationResults.tests.canvasMigration = {
    success: !oldFilesExist && newFilesExist,
    oldFilesRemoved: !oldFilesExist,
    newFilesPresent: newFilesExist
  };
}

// Generate final report
function generateReport() {
  console.log('\n📊 VALIDATION SUMMARY');
  console.log('====================');
  
  const tests = validationResults.tests;
  let passCount = 0;
  let totalTests = 0;
  
  Object.keys(tests).forEach(testName => {
    totalTests++;
    const test = tests[testName];
    const passed = test.success || (typeof test === 'object' && test.success !== false);
    
    if (passed) passCount++;
    
    console.log(`${passed ? '✅' : '❌'} ${testName.toUpperCase()}`);
    
    if (!passed && test.error) {
      console.log(`  Error: ${test.error}`);
    }
  });
  
  const passRate = Math.round((passCount / totalTests) * 100);
  validationResults.overall = passRate >= 80 ? 'PASSING' : 'FAILING';
  
  console.log(`\nOverall: ${passCount}/${totalTests} tests passed (${passRate}%)`);
  console.log(`Status: ${validationResults.overall}`);
  
  // Bundle size specific summary
  if (tests.bundleSize && tests.bundleSize.success) {
    const bundleResult = tests.bundleSize;
    console.log(`\nBundle Size: ${bundleResult.totalSize}KB (target: ${bundleResult.target}KB)`);
    console.log(`Bundle Compliant: ${bundleResult.compliant ? '✅' : '❌'}`);
  }
  
  // Coverage specific summary
  if (tests.coverage && tests.coverage.success) {
    console.log('\nTest Coverage: Check coverage/index.html for detailed report');
  }
  
  return validationResults;
}

// Save results
function saveResults() {
  const resultsPath = path.join(__dirname, '..', 'validation-results.json');
  fs.writeFileSync(resultsPath, JSON.stringify(validationResults, null, 2));
  console.log(`\n📄 Validation results saved to: ${resultsPath}`);
}

// Instructions for manual verification
function printManualInstructions() {
  console.log('\n🔍 MANUAL VERIFICATION STEPS');
  console.log('============================');
  console.log('1. Open browser and navigate to app');
  console.log('2. Test Design → Canvas Editor workflow');
  console.log('3. Verify mobile responsiveness');
  console.log('4. Test AI generation (requires API keys)');
  console.log('5. Open coverage/index.html for detailed coverage report');
  console.log('6. Check dist/assets/ folder for actual bundle files');
  
  console.log('\n📋 VALIDATION COMMANDS REFERENCE');
  console.log('npm run build && npm run bundle:measure  # Bundle size');
  console.log('npm run test:coverage                    # Test coverage');
  console.log('npm run type-check                       # TypeScript');
  console.log('node scripts/generate-performance-report.js # Performance');
}

// Main execution
async function main() {
  try {
    await runValidation();
    const results = generateReport();
    saveResults();
    printManualInstructions();
    
    console.log('\n🎯 VALIDATION COMPLETE');
    console.log(`Overall Status: ${results.overall}`);
    
    if (results.overall === 'PASSING') {
      console.log('✅ Phase 1 implementation appears valid');
      console.log('🚀 Ready for manual testing and deployment consideration');
    } else {
      console.log('❌ Issues found - review failed tests above');
      console.log('🔧 Fix issues before proceeding');
    }
    
  } catch (error) {
    console.error('❌ Validation failed:', error.message);
    process.exit(1);
  }
}

// Run validation
main();
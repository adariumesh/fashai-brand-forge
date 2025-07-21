#!/usr/bin/env node

/**
 * AGENT 5: Coverage & Quality Engineer
 * Real Coverage Analysis and Gap Identification
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 AGENT 5: Real Coverage Analysis');
console.log('==================================');

class CoverageAnalyzer {
  constructor() {
    this.projectRoot = process.cwd();
    this.srcDir = path.join(this.projectRoot, 'src');
    this.testDir = path.join(this.projectRoot, 'tests');
    this.results = {
      sourceFiles: [],
      testFiles: [],
      coverage: {},
      gaps: [],
      criticalPaths: []
    };
  }

  analyze() {
    console.log('1. Scanning source files...');
    this.scanDirectory(this.srcDir, 'source');
    
    console.log('2. Scanning test files...');
    this.scanDirectory(this.testDir, 'test');
    this.scanDirectory(path.join(this.srcDir, 'tests'), 'test');
    this.scanDirectory(path.join(this.srcDir, 'utils', '__tests__'), 'test');
    this.scanDirectory(path.join(this.srcDir, 'lib', '__tests__'), 'test');
    
    console.log('3. Identifying critical user paths...');
    this.identifyCriticalPaths();
    
    console.log('4. Analyzing coverage gaps...');
    this.analyzeCoverageGaps();
    
    console.log('5. Generating coverage report...');
    this.generateReport();
    
    return this.results;
  }

  scanDirectory(dir, type) {
    if (!fs.existsSync(dir)) {
      return;
    }

    const files = fs.readdirSync(dir);
    
    for (const file of files) {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      
      if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
        this.scanDirectory(filePath, type);
      } else if (this.isRelevantFile(file, type)) {
        const relativeFile = path.relative(this.projectRoot, filePath);
        
        if (type === 'source') {
          this.results.sourceFiles.push(relativeFile);
        } else if (type === 'test') {
          this.results.testFiles.push(relativeFile);
        }
      }
    }
  }

  isRelevantFile(file, type) {
    if (type === 'source') {
      return (file.endsWith('.ts') || file.endsWith('.tsx')) && 
             !file.includes('.test.') && 
             !file.includes('.spec.') &&
             !file.includes('.d.ts') &&
             file !== 'vite-env.d.ts';
    } else if (type === 'test') {
      return file.includes('.test.') || file.includes('.spec.');
    }
    return false;
  }

  identifyCriticalPaths() {
    // Define critical user journey paths
    const criticalPatterns = [
      // Core user flows
      'src/pages/Design.tsx',
      'src/pages/Checkout.tsx', 
      'src/pages/Place.tsx',
      'src/pages/Index.tsx',
      
      // Payment processing
      'src/lib/paymentService.ts',
      'src/components/payment/',
      'src/utils/printifyAPI.ts',
      
      // Design generation
      'src/lib/designService.ts',
      'src/lib/multiModalAI.ts',
      'src/components/design/PromptForm.tsx',
      
      // Authentication
      'src/hooks/useAuth.tsx',
      'src/lib/api.ts',
      
      // Core utilities
      'src/utils/performance.ts',
      'src/utils/security.ts'
    ];

    this.results.criticalPaths = this.results.sourceFiles.filter(file => {
      return criticalPatterns.some(pattern => {
        if (pattern.endsWith('/')) {
          return file.startsWith(pattern);
        }
        return file === pattern;
      });
    });
  }

  analyzeCoverageGaps() {
    // Identify source files without corresponding tests
    this.results.gaps = [];
    
    for (const sourceFile of this.results.sourceFiles) {
      const hasTest = this.hasCorrespondingTest(sourceFile);
      const isCritical = this.results.criticalPaths.includes(sourceFile);
      
      if (!hasTest) {
        this.results.gaps.push({
          file: sourceFile,
          type: 'missing_test',
          critical: isCritical,
          priority: isCritical ? 'high' : 'medium'
        });
      }
    }

    // Calculate basic coverage metrics
    const totalFiles = this.results.sourceFiles.length;
    const testedFiles = totalFiles - this.results.gaps.length;
    const criticalTotal = this.results.criticalPaths.length;
    const criticalTested = this.results.criticalPaths.filter(file => 
      this.hasCorrespondingTest(file)
    ).length;

    this.results.coverage = {
      totalFiles,
      testedFiles,
      overallCoverage: (testedFiles / totalFiles) * 100,
      criticalTotal,
      criticalTested,
      criticalCoverage: criticalTotal > 0 ? (criticalTested / criticalTotal) * 100 : 0
    };
  }

  hasCorrespondingTest(sourceFile) {
    const baseName = path.basename(sourceFile, path.extname(sourceFile));
    const dirName = path.dirname(sourceFile);
    
    // Common test patterns
    const testPatterns = [
      `${baseName}.test.ts`,
      `${baseName}.test.tsx`,
      `${baseName}.spec.ts`,
      `${baseName}.spec.tsx`
    ];

    return this.results.testFiles.some(testFile => {
      const testBaseName = path.basename(testFile);
      const testDirName = path.dirname(testFile);
      
      // Direct match
      if (testPatterns.includes(testBaseName)) {
        return true;
      }
      
      // Check if test is in same directory or test subdirectory
      const relativePath = path.relative(dirName, testDirName);
      if (relativePath === '' || relativePath === '__tests__' || relativePath.includes('test')) {
        return testPatterns.includes(testBaseName);
      }
      
      return false;
    });
  }

  generateReport() {
    const { coverage, gaps, criticalPaths, sourceFiles, testFiles } = this.results;
    
    console.log('\n📊 REAL COVERAGE ANALYSIS RESULTS');
    console.log('=================================');
    console.log(`Total Source Files: ${sourceFiles.length}`);
    console.log(`Total Test Files: ${testFiles.length}`);
    console.log(`Test Coverage Ratio: ${testFiles.length}/${sourceFiles.length}`);
    
    console.log('\n🎯 COVERAGE METRICS');
    console.log('==================');
    console.log(`Overall Coverage: ${coverage.overallCoverage.toFixed(1)}%`);
    console.log(`Critical Path Coverage: ${coverage.criticalCoverage.toFixed(1)}%`);
    console.log(`Files with Tests: ${coverage.testedFiles}/${coverage.totalFiles}`);
    console.log(`Critical Files with Tests: ${coverage.criticalTested}/${coverage.criticalTotal}`);
    
    const meets80Percent = coverage.overallCoverage >= 80 && coverage.criticalCoverage >= 80;
    console.log(`\n${meets80Percent ? '✅' : '❌'} 80% Coverage Target: ${meets80Percent ? 'MET' : 'NOT MET'}`);
    
    if (!meets80Percent) {
      console.log('\n🚨 CRITICAL GAPS (High Priority)');
      console.log('===============================');
      
      const criticalGaps = gaps.filter(gap => gap.critical);
      criticalGaps.forEach((gap, index) => {
        console.log(`${index + 1}. ${gap.file} - Missing test coverage`);
      });
      
      console.log('\n📝 MISSING TESTS (Medium Priority)');
      console.log('=================================');
      
      const nonCriticalGaps = gaps.filter(gap => !gap.critical).slice(0, 10);
      nonCriticalGaps.forEach((gap, index) => {
        console.log(`${index + 1}. ${gap.file} - Missing test coverage`);
      });
      
      if (gaps.length > criticalGaps.length + 10) {
        console.log(`... and ${gaps.length - criticalGaps.length - 10} more files`);
      }
    }
    
    console.log('\n🎯 CRITICAL USER PATHS');
    console.log('=====================');
    criticalPaths.forEach((file, index) => {
      const hasTest = this.hasCorrespondingTest(file);
      console.log(`${index + 1}. ${file} ${hasTest ? '✅' : '❌'}`);
    });
    
    console.log('\n📋 NEXT ACTIONS');
    console.log('===============');
    console.log('1. Write tests for critical paths without coverage');
    console.log('2. Add integration tests for user workflows');
    console.log('3. Implement proper assertions in existing tests');
    console.log('4. Run actual vitest coverage measurement');
    console.log('5. Achieve genuine 80% line/function/branch coverage');
    
    // Save detailed results
    const reportPath = path.join(this.projectRoot, 'coverage-analysis.json');
    fs.writeFileSync(reportPath, JSON.stringify({
      timestamp: new Date().toISOString(),
      ...this.results,
      meets80Percent
    }, null, 2));
    
    console.log(`\n💾 Detailed analysis saved to: ${reportPath}`);
    
    return meets80Percent;
  }
}

// Execute analysis
const analyzer = new CoverageAnalyzer();
const success = analyzer.analyze();

process.exit(success ? 0 : 1);
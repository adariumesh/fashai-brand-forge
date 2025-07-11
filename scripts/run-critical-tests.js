#!/usr/bin/env node

/**
 * Critical Testing Suite Runner
 * Executes all 4 parallel tracks for comprehensive testing
 */

import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m'
};

// Test configuration
const testConfig = {
  track1: {
    name: 'Background Removal Service',
    command: 'npm',
    args: ['run', 'test', '--', 'tests/services/background-removal.test.ts'],
    color: colors.red,
    icon: '🔧'
  },
  track2: {
    name: 'Critical Webpage Functionality',
    command: 'npm',
    args: ['run', 'test', '--', 'tests/workflows/critical-functionality.test.tsx'],
    color: colors.green,
    icon: '🌐'
  },
  track3: {
    name: 'Security & Compliance',
    command: 'npm',
    args: ['run', 'test', '--', 'tests/security/security-compliance.test.tsx'],
    color: colors.yellow,
    icon: '🔒'
  },
  track4: {
    name: 'Performance & Production',
    command: 'npm',
    args: ['run', 'test', '--', 'tests/performance/performance-production.test.tsx'],
    color: colors.blue,
    icon: '⚡'
  }
};

// Additional validation tests
const validationTests = {
  lint: {
    name: 'ESLint Validation',
    command: 'npm',
    args: ['run', 'lint'],
    color: colors.magenta,
    icon: '📋'
  },
  typecheck: {
    name: 'TypeScript Validation',
    command: 'npm',
    args: ['run', 'type-check'],
    color: colors.cyan,
    icon: '🔍'
  },
  build: {
    name: 'Build Validation',
    command: 'npm',
    args: ['run', 'build'],
    color: colors.white,
    icon: '🏗️'
  }
};

// Results tracking
const results = {
  track1: null,
  track2: null,
  track3: null,
  track4: null,
  lint: null,
  typecheck: null,
  build: null
};

// Utility functions
function log(message, color = colors.white) {
  console.log(`${color}${message}${colors.reset}`);
}

function logTrack(track, message, color) {
  const timestamp = new Date().toLocaleTimeString();
  console.log(`${color}[${timestamp}] ${track}: ${message}${colors.reset}`);
}

function runCommand(key, config) {
  return new Promise((resolve) => {
    const { name, command, args, color, icon } = config;
    
    logTrack(name, `${icon} Starting...`, color);
    
    const child = spawn(command, args, {
      stdio: 'pipe',
      shell: true
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      const success = code === 0;
      const status = success ? 'PASSED' : 'FAILED';
      const statusColor = success ? colors.green : colors.red;
      
      logTrack(name, `${icon} ${status}`, statusColor);
      
      if (!success) {
        logTrack(name, `Error output: ${stderr}`, colors.red);
      }

      results[key] = {
        name,
        success,
        code,
        stdout,
        stderr,
        icon
      };

      resolve(success);
    });

    child.on('error', (error) => {
      logTrack(name, `${icon} ERROR: ${error.message}`, colors.red);
      results[key] = {
        name,
        success: false,
        code: -1,
        stdout: '',
        stderr: error.message,
        icon
      };
      resolve(false);
    });
  });
}

function generateReport() {
  const reportPath = path.join(__dirname, '..', 'test-results', 'critical-tests-report.json');
  const reportDir = path.dirname(reportPath);
  
  // Ensure directory exists
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }

  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      total: Object.keys(results).length,
      passed: Object.values(results).filter(r => r && r.success).length,
      failed: Object.values(results).filter(r => r && !r.success).length
    },
    results: results
  };

  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  
  return report;
}

function printSummary(report) {
  log('\n' + '='.repeat(60), colors.cyan);
  log('🎯 CRITICAL TESTING SUMMARY', colors.cyan);
  log('='.repeat(60), colors.cyan);
  
  log(`\n📊 Overall Results: ${report.summary.passed}/${report.summary.total} tests passed\n`);

  // Print individual results
  Object.entries(results).forEach(([key, result]) => {
    if (result) {
      const statusColor = result.success ? colors.green : colors.red;
      const status = result.success ? 'PASSED' : 'FAILED';
      log(`${result.icon} ${result.name}: ${status}`, statusColor);
    }
  });

  // Print recommendations
  log('\n📋 Recommendations:', colors.yellow);
  
  const failedTests = Object.values(results).filter(r => r && !r.success);
  if (failedTests.length === 0) {
    log('✅ All tests passed! Platform is ready for production.', colors.green);
  } else {
    log(`❌ ${failedTests.length} test(s) failed. Please address the following:`, colors.red);
    failedTests.forEach(test => {
      log(`  • ${test.name}: Check logs for specific issues`, colors.red);
    });
  }

  log('\n🔧 Next Steps:', colors.cyan);
  if (report.summary.passed === report.summary.total) {
    log('1. Deploy to staging environment', colors.green);
    log('2. Run end-to-end tests', colors.green);
    log('3. Perform load testing', colors.green);
    log('4. Deploy to production', colors.green);
  } else {
    log('1. Fix failing tests', colors.red);
    log('2. Re-run critical test suite', colors.red);
    log('3. Review error logs and resolve issues', colors.red);
    log('4. Ensure all services are properly configured', colors.red);
  }

  log('\n📄 Detailed report saved to: test-results/critical-tests-report.json', colors.cyan);
  log('='.repeat(60), colors.cyan);
}

// Main execution function
async function runCriticalTests() {
  log('🚀 PROMPTHEUS CRITICAL TESTING SUITE', colors.cyan);
  log('Running 4 parallel tracks for comprehensive validation\n', colors.cyan);

  const startTime = Date.now();

  try {
    // Run all tracks in parallel
    log('🔄 Starting parallel test execution...', colors.cyan);
    
    const trackPromises = Object.entries(testConfig).map(([key, config]) => 
      runCommand(key, config)
    );

    await Promise.all(trackPromises);

    // Run validation tests sequentially
    log('\n🔍 Running validation tests...', colors.cyan);
    
    for (const [key, config] of Object.entries(validationTests)) {
      await runCommand(key, config);
    }

    // Generate and display report
    const report = generateReport();
    const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);
    
    log(`\n⏱️  Total execution time: ${totalTime}s`, colors.cyan);
    printSummary(report);

    // Exit with appropriate code
    const hasFailures = report.summary.failed > 0;
    process.exit(hasFailures ? 1 : 0);

  } catch (error) {
    log(`\n❌ Critical error during test execution: ${error.message}`, colors.red);
    process.exit(1);
  }
}

// Handle process signals
process.on('SIGINT', () => {
  log('\n🛑 Test execution interrupted by user', colors.yellow);
  process.exit(130);
});

process.on('SIGTERM', () => {
  log('\n🛑 Test execution terminated', colors.yellow);
  process.exit(143);
});

// Run the tests
if (import.meta.url === `file://${process.argv[1]}`) {
  runCriticalTests().catch(error => {
    log(`\n💥 Unhandled error: ${error.message}`, colors.red);
    process.exit(1);
  });
}

export {
  runCriticalTests,
  testConfig,
  validationTests
};
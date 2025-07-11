const https = require('https');

// Configuration
const SUPABASE_URL = 'nfqvhexieeqbrounrswl.supabase.co';
const FUNCTIONS_BASE_PATH = '/functions/v1';

// Color codes
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

// Core functionality tests - these should all work for a functional platform
const CORE_TESTS = [
  {
    name: 'Health Check',
    endpoint: 'health-check',
    method: 'GET',
    description: 'Basic API connectivity',
    expected: 'Should return 200 OK'
  },
  {
    name: 'Environment Check',
    endpoint: 'env-diagnostic',
    method: 'GET',
    description: 'Environment variables status',
    expected: 'Should show API keys configured'
  },
  {
    name: 'Product Catalog (Fixed)',
    endpoint: 'printify-products-standalone',
    method: 'GET',
    description: 'Updated blueprints endpoint',
    expected: 'Should return 1000+ products instead of 2 fallbacks'
  },
  {
    name: 'Background Removal',
    endpoint: 'enhanced-background-removal',
    method: 'POST',
    description: 'AI background removal',
    expected: 'Should process image successfully',
    payload: {
      imageUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop',
      service: 'remove-bg'
    }
  },
  {
    name: 'AI Image Generation',
    endpoint: 'multi-modal-generate',
    method: 'POST',
    description: 'AI image generation',
    expected: 'Should generate AI image',
    payload: {
      prompt: 'A simple black cat silhouette',
      style: 'minimalist',
      model: 'dall-e-3'
    }
  }
];

class CoreFunctionalityTester {
  constructor() {
    this.results = [];
    this.criticalIssues = [];
    this.workingFeatures = [];
  }

  async runCoreTests() {
    console.log(`${colors.cyan}${colors.bright}🎯 CORE FUNCTIONALITY TESTING${colors.reset}`);
    console.log(`${colors.blue}Testing essential features that should work for a 2/10 → 8/10 transformation${colors.reset}\n`);

    for (const test of CORE_TESTS) {
      await this.runTest(test);
      await this.delay(1000); // Longer delay for thorough testing
    }

    this.analyzeResults();
    this.providePlatformAssessment();
  }

  async runTest(test) {
    console.log(`${colors.yellow}🧪 ${test.name}${colors.reset}`);
    console.log(`   📋 ${test.description}`);
    console.log(`   🎯 Expected: ${test.expected}`);
    
    try {
      const startTime = Date.now();
      const result = await this.makeRequest(test);
      const duration = Date.now() - startTime;
      
      const testResult = {
        name: test.name,
        endpoint: test.endpoint,
        success: result.success,
        status: result.status,
        duration: duration,
        data: result.data,
        error: result.error,
        analysis: this.analyzeTestResult(test, result)
      };
      
      this.results.push(testResult);
      
      if (result.success) {
        console.log(`   ${colors.green}✅ SUCCESS${colors.reset} (${duration}ms)`);
        console.log(`   ${colors.green}📊 ${testResult.analysis}${colors.reset}`);
        this.workingFeatures.push(testResult);
      } else {
        console.log(`   ${colors.red}❌ FAILED${colors.reset} (${duration}ms) - Status: ${result.status || 'Error'}`);
        if (result.error) {
          console.log(`   ${colors.red}🔍 Error: ${result.error.substring(0, 150)}${colors.reset}`);
        }
        this.criticalIssues.push(testResult);
      }
      
    } catch (error) {
      console.log(`   ${colors.red}❌ CRITICAL ERROR${colors.reset} - ${error.message}`);
      this.criticalIssues.push({
        name: test.name,
        endpoint: test.endpoint,
        success: false,
        error: error.message,
        critical: true
      });
    }
    
    console.log(''); // Empty line between tests
  }

  analyzeTestResult(test, result) {
    if (!result.success) return 'Failed to execute';
    
    switch (test.endpoint) {
      case 'health-check':
        return 'API is responding correctly';
        
      case 'env-diagnostic':
        if (result.data?.environment_variables) {
          const envVars = Object.keys(result.data.environment_variables).length;
          return `${envVars} environment variables configured`;
        }
        return 'Environment diagnostic completed';
        
      case 'printify-products-standalone':
        if (result.data?.products) {
          const count = result.data.products.length;
          if (count >= 10) {
            return `🎉 MAJOR FIX SUCCESSFUL! ${count} products (vs 2 fallbacks before)`;
          } else if (count > 2) {
            return `Improvement: ${count} products (was 2 fallbacks)`;
          } else {
            return `Still limited: ${count} products`;
          }
        }
        return 'Product catalog response received';
        
      case 'enhanced-background-removal':
        if (result.data?.processedImageUrl || result.data?.success) {
          return 'Background removal AI is working';
        }
        return 'Background removal completed';
        
      case 'multi-modal-generate':
        if (result.data?.imageUrl || result.data?.url) {
          return 'AI image generation is working';
        }
        return 'AI generation completed';
        
      default:
        return 'Test completed successfully';
    }
  }

  async makeRequest(test) {
    return new Promise((resolve, reject) => {
      const postData = test.payload ? JSON.stringify(test.payload) : null;
      
      const options = {
        hostname: SUPABASE_URL,
        port: 443,
        path: `${FUNCTIONS_BASE_PATH}/${test.endpoint}`,
        method: test.method,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Promptheos-Core-Tester/1.0'
        }
      };

      if (postData) {
        options.headers['Content-Length'] = Buffer.byteLength(postData);
      }

      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          try {
            const jsonData = data ? JSON.parse(data) : null;
            resolve({
              success: res.statusCode >= 200 && res.statusCode < 300,
              status: res.statusCode,
              data: jsonData
            });
          } catch (e) {
            resolve({
              success: res.statusCode >= 200 && res.statusCode < 300,
              status: res.statusCode,
              data: null,
              error: `JSON parse error: ${data.substring(0, 200)}`
            });
          }
        });
      });

      req.on('error', (error) => {
        reject(error);
      });

      req.setTimeout(45000, () => {
        req.abort();
        reject(new Error('Request timeout (45s)'));
      });

      if (postData) {
        req.write(postData);
      }
      
      req.end();
    });
  }

  analyzeResults() {
    console.log(`${colors.cyan}${colors.bright}📊 CORE FUNCTIONALITY ANALYSIS${colors.reset}\n`);
    
    const totalTests = this.results.length;
    const passedTests = this.workingFeatures.length;
    const failedTests = this.criticalIssues.length;
    const successRate = ((passedTests / totalTests) * 100).toFixed(1);
    
    console.log(`${colors.bright}Test Results:${colors.reset}`);
    console.log(`   Total Core Tests: ${totalTests}`);
    console.log(`   ${colors.green}Passed: ${passedTests}${colors.reset}`);
    console.log(`   ${colors.red}Failed: ${failedTests}${colors.reset}`);
    console.log(`   ${colors.blue}Success Rate: ${successRate}%${colors.reset}\n`);
    
    if (this.workingFeatures.length > 0) {
      console.log(`${colors.green}${colors.bright}✅ WORKING CORE FEATURES:${colors.reset}`);
      this.workingFeatures.forEach(feature => {
        console.log(`   ${colors.green}✅ ${feature.name}${colors.reset}`);
        console.log(`      📊 ${feature.analysis}`);
      });
      console.log('');
    }
    
    if (this.criticalIssues.length > 0) {
      console.log(`${colors.red}${colors.bright}🚨 CRITICAL ISSUES:${colors.reset}`);
      this.criticalIssues.forEach(issue => {
        console.log(`   ${colors.red}❌ ${issue.name}${colors.reset}`);
        if (issue.error) {
          console.log(`      🔍 ${issue.error.substring(0, 100)}...`);
        }
      });
      console.log('');
    }
  }

  providePlatformAssessment() {
    console.log(`${colors.cyan}${colors.bright}🎯 PLATFORM ASSESSMENT${colors.reset}\n`);
    
    const workingCount = this.workingFeatures.length;
    const totalCount = this.results.length;
    
    if (workingCount === totalCount) {
      console.log(`${colors.green}🎉 EXCELLENT! ALL CORE FEATURES WORKING${colors.reset}`);
      console.log(`${colors.green}✅ Platform Quality: 8/10 → 9/10${colors.reset}`);
      console.log(`${colors.green}✅ Ready for user testing and production${colors.reset}`);
      console.log(`${colors.blue}🚀 Next: Test advanced features and UI components${colors.reset}`);
      
    } else if (workingCount >= 4) {
      console.log(`${colors.yellow}⚡ GOOD! Most core features working${colors.reset}`);
      console.log(`${colors.yellow}📈 Platform Quality: 2/10 → 6/10${colors.reset}`);
      console.log(`${colors.blue}🔧 Focus: Fix remaining ${totalCount - workingCount} critical issues${colors.reset}`);
      
    } else if (workingCount >= 2) {
      console.log(`${colors.yellow}⚠️  PARTIAL SUCCESS${colors.reset}`);
      console.log(`${colors.yellow}📈 Platform Quality: 2/10 → 4/10${colors.reset}`);
      console.log(`${colors.blue}🔧 Priority: Fix API connectivity and environment setup${colors.reset}`);
      
    } else {
      console.log(`${colors.red}🚨 CRITICAL ISSUES DETECTED${colors.reset}`);
      console.log(`${colors.red}📉 Platform Quality: Still 2/10${colors.reset}`);
      console.log(`${colors.blue}🔧 Urgent: Check Supabase deployment and environment variables${colors.reset}`);
    }
    
    console.log(`\n${colors.cyan}${colors.bright}💡 NEXT STEPS:${colors.reset}`);
    
    if (workingCount >= 3) {
      console.log(`   1. ${colors.green}✅ Core functionality is working!${colors.reset}`);
      console.log(`   2. ${colors.blue}🧪 Run comprehensive API tests: node test-all-apis.cjs${colors.reset}`);
      console.log(`   3. ${colors.blue}🎨 Test frontend components and UI${colors.reset}`);
      console.log(`   4. ${colors.blue}📱 Test mobile responsiveness${colors.reset}`);
      console.log(`   5. ${colors.blue}🎯 Focus on user experience optimization${colors.reset}`);
    } else {
      console.log(`   1. ${colors.red}🚨 Fix critical API issues first${colors.reset}`);
      console.log(`   2. ${colors.blue}🔧 Check Supabase function deployment${colors.reset}`);
      console.log(`   3. ${colors.blue}🔍 Verify environment variables are set${colors.reset}`);
      console.log(`   4. ${colors.blue}📡 Test API connectivity manually${colors.reset}`);
    }
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Run the core functionality test
console.log(`${colors.cyan}🚀 Starting Core Functionality Assessment...${colors.reset}\n`);
const tester = new CoreFunctionalityTester();
tester.runCoreTests().catch(console.error);
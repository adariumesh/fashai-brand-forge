const https = require('https');

// Configuration
const SUPABASE_URL = 'nfqvhexieeqbrounrswl.supabase.co';
const FUNCTIONS_BASE_PATH = '/functions/v1';

// Color codes for better output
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

// Test configuration for all 11 production functions
const API_TESTS = [
  {
    name: 'Product Catalog',
    endpoint: 'get-product-catalog',
    method: 'GET',
    description: 'Get Printify product catalog - should return 1000+ products',
    priority: 'critical',
    category: 'catalog'
  },
  {
    name: 'Generate Mockups',
    endpoint: 'generate-mockups',
    method: 'POST',
    description: 'Generate product mockups with real Printify integration',
    priority: 'critical',
    category: 'design'
  },
  {
    name: 'Enhanced Background Removal',
    endpoint: 'enhanced-background-removal',
    method: 'POST',
    description: 'Test Remove.bg and ClipDrop APIs',
    priority: 'high',
    category: 'ai',
    payload: {
      imageUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400',
      service: 'remove-bg'
    }
  },
  {
    name: 'Multi-Modal AI Generation',
    endpoint: 'multi-modal-generate',
    method: 'POST',
    description: 'Test AI image generation (DALL-E, Replicate)',
    priority: 'high',
    category: 'ai',
    payload: {
      prompt: 'A cute cat wearing a t-shirt',
      style: 'modern',
      model: 'dall-e-3'
    }
  },
  {
    name: 'AI Surprise Me',
    endpoint: 'ai-surprise-me',
    method: 'POST',
    description: 'Test AI surprise generation feature',
    priority: 'medium',
    category: 'ai',
    payload: {
      category: 'animals',
      style: 'cartoon'
    }
  },
  {
    name: 'Quick Generate',
    endpoint: 'quick-generate',
    method: 'POST',
    description: 'Test quick AI generation',
    priority: 'medium',
    category: 'ai',
    payload: {
      prompt: 'Simple geometric pattern'
    }
  },
  {
    name: 'Create Order',
    endpoint: 'create-order',
    method: 'POST',
    description: 'Test order creation workflow',
    priority: 'high',
    category: 'ecommerce',
    payload: {
      productId: 5,
      variantId: 1,
      designUrl: 'https://example.com/design.png',
      quantity: 1
    }
  },
  {
    name: 'Track Order',
    endpoint: 'track-order',
    method: 'GET',
    description: 'Test order tracking functionality',
    priority: 'high',
    category: 'ecommerce'
  },
  {
    name: 'Creator Payouts',
    endpoint: 'process-creator-payouts',
    method: 'POST',
    description: 'Test creator economy payout system',
    priority: 'medium',
    category: 'economy',
    payload: {
      creatorId: 'test-creator',
      amount: 10.00
    }
  },
  {
    name: 'Advanced Marketplace Search',
    endpoint: 'advanced-marketplace-search',
    method: 'POST',
    description: 'Test advanced search functionality',
    priority: 'medium',
    category: 'discovery',
    payload: {
      query: 'cat t-shirt',
      filters: {
        category: 'apparel',
        priceRange: [10, 50]
      }
    }
  },
  {
    name: 'PayPal Webhook',
    endpoint: 'paypal-webhook',
    method: 'POST',
    description: 'Test PayPal webhook processing',
    priority: 'medium',
    category: 'payments',
    payload: {
      event_type: 'PAYMENT.CAPTURE.COMPLETED',
      resource: { id: 'test-payment' }
    }
  }
];

class ComprehensiveAPITester {
  constructor() {
    this.results = [];
    this.stats = {
      total: 0,
      passed: 0,
      failed: 0,
      skipped: 0,
      categories: {}
    };
  }

  async runAllTests() {
    console.log(`${colors.cyan}${colors.bright}🚀 COMPREHENSIVE API TESTING SUITE${colors.reset}`);
    console.log(`${colors.blue}Testing ${API_TESTS.length} API endpoints across multiple categories${colors.reset}\n`);

    // Group tests by category
    const testsByCategory = {};
    API_TESTS.forEach(test => {
      if (!testsByCategory[test.category]) {
        testsByCategory[test.category] = [];
      }
      testsByCategory[test.category].push(test);
    });

    // Run tests by category
    for (const [category, tests] of Object.entries(testsByCategory)) {
      console.log(`${colors.magenta}${colors.bright}📂 ${category.toUpperCase()} CATEGORY${colors.reset}`);
      
      for (const test of tests) {
        await this.runSingleTest(test);
        await this.delay(500); // Small delay between tests
      }
      
      console.log(''); // Empty line between categories
    }

    this.printSummary();
  }

  async runSingleTest(test) {
    console.log(`${colors.yellow}🧪 Testing: ${test.name}${colors.reset}`);
    
    try {
      const startTime = Date.now();
      const result = await this.makeRequest(test);
      const duration = Date.now() - startTime;
      
      const testResult = {
        name: test.name,
        endpoint: test.endpoint,
        category: test.category,
        priority: test.priority,
        success: result.success,
        status: result.status,
        duration: duration,
        data: result.data,
        error: result.error
      };
      
      this.results.push(testResult);
      this.updateStats(testResult);
      
      if (result.success) {
        console.log(`   ${colors.green}✅ PASSED${colors.reset} (${duration}ms) - Status: ${result.status}`);
        
        // Log specific success details
        if (result.data) {
          if (test.endpoint === 'printify-products-standalone' && result.data.products) {
            console.log(`   ${colors.green}📦 Found ${result.data.products.length} products${colors.reset}`);
          } else if (test.endpoint === 'enhanced-background-removal' && result.data.processedImageUrl) {
            console.log(`   ${colors.green}🎨 Background removed successfully${colors.reset}`);
          } else if (test.endpoint === 'multi-modal-generate' && result.data.imageUrl) {
            console.log(`   ${colors.green}🎨 AI image generated successfully${colors.reset}`);
          }
        }
      } else {
        console.log(`   ${colors.red}❌ FAILED${colors.reset} (${duration}ms) - Status: ${result.status || 'Error'}`);
        if (result.error) {
          console.log(`   ${colors.red}   Error: ${result.error.substring(0, 100)}...${colors.reset}`);
        }
      }
      
    } catch (error) {
      console.log(`   ${colors.red}❌ ERROR${colors.reset} - ${error.message}`);
      this.results.push({
        name: test.name,
        endpoint: test.endpoint,
        category: test.category,
        priority: test.priority,
        success: false,
        error: error.message
      });
      this.updateStats({ success: false, category: test.category });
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
          'User-Agent': 'Promptheos-API-Tester/1.0'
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
              error: `JSON parse error: ${data.substring(0, 100)}`
            });
          }
        });
      });

      req.on('error', (error) => {
        reject(error);
      });

      req.setTimeout(30000, () => {
        req.abort();
        reject(new Error('Request timeout'));
      });

      if (postData) {
        req.write(postData);
      }
      
      req.end();
    });
  }

  updateStats(result) {
    this.stats.total++;
    if (result.success) {
      this.stats.passed++;
    } else {
      this.stats.failed++;
    }
    
    if (!this.stats.categories[result.category]) {
      this.stats.categories[result.category] = { passed: 0, failed: 0, total: 0 };
    }
    
    this.stats.categories[result.category].total++;
    if (result.success) {
      this.stats.categories[result.category].passed++;
    } else {
      this.stats.categories[result.category].failed++;
    }
  }

  printSummary() {
    console.log(`${colors.cyan}${colors.bright}📊 COMPREHENSIVE TEST RESULTS${colors.reset}\n`);
    
    // Overall stats
    const successRate = ((this.stats.passed / this.stats.total) * 100).toFixed(1);
    console.log(`${colors.bright}Overall Results:${colors.reset}`);
    console.log(`   Total Tests: ${this.stats.total}`);
    console.log(`   ${colors.green}Passed: ${this.stats.passed}${colors.reset}`);
    console.log(`   ${colors.red}Failed: ${this.stats.failed}${colors.reset}`);
    console.log(`   ${colors.blue}Success Rate: ${successRate}%${colors.reset}\n`);
    
    // Category breakdown
    console.log(`${colors.bright}Results by Category:${colors.reset}`);
    for (const [category, stats] of Object.entries(this.stats.categories)) {
      const categorySuccessRate = ((stats.passed / stats.total) * 100).toFixed(1);
      console.log(`   ${category}: ${stats.passed}/${stats.total} (${categorySuccessRate}%)`);
    }
    
    // Critical failures
    const criticalFailures = this.results.filter(r => !r.success && r.priority === 'high');
    if (criticalFailures.length > 0) {
      console.log(`\n${colors.red}${colors.bright}🚨 CRITICAL FAILURES:${colors.reset}`);
      criticalFailures.forEach(failure => {
        console.log(`   ${colors.red}❌ ${failure.name} (${failure.endpoint})${colors.reset}`);
        if (failure.error) {
          console.log(`      Error: ${failure.error.substring(0, 80)}...`);
        }
      });
    }
    
    // Successful APIs
    const successfulApis = this.results.filter(r => r.success);
    if (successfulApis.length > 0) {
      console.log(`\n${colors.green}${colors.bright}✅ WORKING APIS:${colors.reset}`);
      successfulApis.forEach(success => {
        console.log(`   ${colors.green}✅ ${success.name} (${success.endpoint})${colors.reset}`);
      });
    }
    
    // Recommendations
    console.log(`\n${colors.cyan}${colors.bright}💡 RECOMMENDATIONS:${colors.reset}`);
    
    if (this.stats.passed === this.stats.total) {
      console.log(`   ${colors.green}🎉 ALL TESTS PASSED! Your platform is fully functional.${colors.reset}`);
      console.log(`   ${colors.green}✅ Ready for production deployment${colors.reset}`);
    } else if (successRate >= 80) {
      console.log(`   ${colors.yellow}⚠️  Most APIs working - focus on fixing failed endpoints${colors.reset}`);
      console.log(`   ${colors.blue}🔧 Priority: Fix critical failures first${colors.reset}`);
    } else if (successRate >= 50) {
      console.log(`   ${colors.yellow}⚠️  Mixed results - significant work needed${colors.reset}`);
      console.log(`   ${colors.blue}🔧 Focus on infrastructure and environment setup${colors.reset}`);
    } else {
      console.log(`   ${colors.red}🚨 Major issues detected - check environment variables${colors.reset}`);
      console.log(`   ${colors.blue}🔧 Start with health-check and env-diagnostic${colors.reset}`);
    }
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Run the comprehensive test suite
const tester = new ComprehensiveAPITester();
tester.runAllTests().catch(console.error);
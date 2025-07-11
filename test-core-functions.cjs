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

// Test configuration for 11 core functions
const CORE_FUNCTION_TESTS = [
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
    description: 'Generate product mockups with designs',
    priority: 'critical',
    category: 'design',
    payload: {
      asset_url: 'https://example.com/design.png',
      product_id: 5,
      placements: ['front']
    }
  },
  {
    name: 'Enhanced Background Removal',
    endpoint: 'enhanced-background-removal',
    method: 'POST',
    description: 'Remove backgrounds from images using AI',
    priority: 'critical',
    category: 'ai',
    payload: {
      image_url: 'https://example.com/image.jpg',
      service: 'auto'
    }
  },
  {
    name: 'Multi-Modal AI Generation',
    endpoint: 'multi-modal-generate',
    method: 'POST',
    description: 'Generate AI images with multi-modal input',
    priority: 'critical',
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
    description: 'AI-powered surprise design generation',
    priority: 'high',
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
    description: 'Quick AI design generation',
    priority: 'high',
    category: 'ai',
    payload: {
      prompt: 'Simple geometric pattern'
    }
  },
  {
    name: 'Create Order',
    endpoint: 'create-order',
    method: 'POST',
    description: 'Create and process customer orders',
    priority: 'critical',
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
    description: 'Track order status and shipping',
    priority: 'critical',
    category: 'ecommerce'
  },
  {
    name: 'Process Creator Payouts',
    endpoint: 'process-creator-payouts',
    method: 'POST',
    description: 'Process PayPal mass payments for creators',
    priority: 'high',
    category: 'economy',
    payload: {
      payouts: [
        {
          recipient: 'creator@example.com',
          amount: 10.00,
          currency: 'USD'
        }
      ]
    }
  },
  {
    name: 'Advanced Marketplace Search',
    endpoint: 'advanced-marketplace-search',
    method: 'POST',
    description: 'Advanced search with filters and recommendations',
    priority: 'high',
    category: 'discovery',
    payload: {
      query: 'cat t-shirt',
      filters: {
        category: 'apparel',
        price_range: [10, 50]
      }
    }
  },
  {
    name: 'PayPal Webhook',
    endpoint: 'paypal-webhook',
    method: 'POST',
    description: 'Handle PayPal payment webhooks',
    priority: 'critical',
    category: 'payments',
    payload: {
      event_type: 'PAYMENT.CAPTURE.COMPLETED',
      resource: {
        id: 'test-payment-123'
      }
    }
  }
];

// Test helper function
function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (postData) {
      req.write(postData);
    }

    req.end();
  });
}

// Test individual function
async function testFunction(test) {
  const startTime = Date.now();
  
  try {
    const options = {
      hostname: SUPABASE_URL,
      path: `${FUNCTIONS_BASE_PATH}/${test.endpoint}`,
      method: test.method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY || 'test-key'}`
      }
    };

    const postData = test.payload ? JSON.stringify(test.payload) : null;
    const response = await makeRequest(options, postData);
    const duration = Date.now() - startTime;

    let result = {
      name: test.name,
      endpoint: test.endpoint,
      status: response.statusCode,
      duration: duration,
      category: test.category,
      priority: test.priority,
      success: response.statusCode === 200,
      details: {}
    };

    try {
      const responseData = JSON.parse(response.body);
      result.details = responseData;
      
      // Special handling for product catalog
      if (test.endpoint === 'get-product-catalog' && responseData.products) {
        result.productCount = responseData.products.length;
      }
    } catch (e) {
      result.details = { raw: response.body };
    }

    return result;
  } catch (error) {
    return {
      name: test.name,
      endpoint: test.endpoint,
      status: 'ERROR',
      duration: Date.now() - startTime,
      category: test.category,
      priority: test.priority,
      success: false,
      error: error.message
    };
  }
}

// Main test runner
async function runCoreTests() {
  console.log(`${colors.cyan}${colors.bright}🚀 CORE FUNCTION TESTING SUITE${colors.reset}`);
  console.log(`${colors.blue}Testing 11 essential functions for the cleaned architecture${colors.reset}\n`);

  const results = [];
  
  for (const test of CORE_FUNCTION_TESTS) {
    console.log(`${colors.magenta}${colors.bright}📂 ${test.category.toUpperCase()} CATEGORY${colors.reset}`);
    console.log(`${colors.yellow}🧪 Testing: ${test.name}${colors.reset}`);
    
    const result = await testFunction(test);
    results.push(result);
    
    if (result.success) {
      console.log(`   ${colors.green}✅ PASSED${colors.reset} (${result.duration}ms) - Status: ${result.status}`);
      
      // Special output for product catalog
      if (result.productCount) {
        console.log(`   ${colors.green}📦 Found ${result.productCount} products${colors.reset}`);
      }
    } else {
      console.log(`   ${colors.red}❌ FAILED${colors.reset} (${result.duration}ms) - Status: ${result.status}`);
      if (result.error) {
        console.log(`   ${colors.red}Error: ${result.error}${colors.reset}`);
      }
    }
    console.log('');
  }

  // Summary
  const passed = results.filter(r => r.success).length;
  const failed = results.filter(r => r.success === false).length;
  const successRate = ((passed / results.length) * 100).toFixed(1);

  console.log(`${colors.cyan}${colors.bright}📊 CORE FUNCTION TEST RESULTS${colors.reset}\n`);
  
  console.log(`${colors.bright}Overall Results:${colors.reset}`);
  console.log(`   Total Tests: ${results.length}`);
  console.log(`   ${colors.green}Passed: ${passed}${colors.reset}`);
  console.log(`   ${colors.red}Failed: ${failed}${colors.reset}`);
  console.log(`   ${colors.blue}Success Rate: ${successRate}%${colors.reset}\n`);

  // Results by category
  console.log(`${colors.bright}Results by Category:${colors.reset}`);
  const categories = [...new Set(results.map(r => r.category))];
  categories.forEach(category => {
    const categoryResults = results.filter(r => r.category === category);
    const categoryPassed = categoryResults.filter(r => r.success).length;
    const categoryRate = ((categoryPassed / categoryResults.length) * 100).toFixed(1);
    console.log(`   ${category}: ${categoryPassed}/${categoryResults.length} (${categoryRate}%)`);
  });

  // Critical failures
  const criticalFailures = results.filter(r => r.priority === 'critical' && !r.success);
  if (criticalFailures.length > 0) {
    console.log(`\n${colors.red}${colors.bright}🚨 CRITICAL FAILURES:${colors.reset}`);
    criticalFailures.forEach(failure => {
      console.log(`   ${colors.red}❌ ${failure.name} (${failure.endpoint})${colors.reset}`);
    });
  }

  // Working functions
  const workingFunctions = results.filter(r => r.success);
  if (workingFunctions.length > 0) {
    console.log(`\n${colors.green}${colors.bright}✅ WORKING FUNCTIONS:${colors.reset}`);
    workingFunctions.forEach(working => {
      console.log(`   ${colors.green}✅ ${working.name} (${working.endpoint})${colors.reset}`);
    });
  }

  // Recommendations
  console.log(`\n${colors.cyan}${colors.bright}💡 RECOMMENDATIONS:${colors.reset}`);
  if (successRate >= 80) {
    console.log(`   ${colors.green}🎉 Excellent! Core architecture is working well${colors.reset}`);
  } else if (successRate >= 60) {
    console.log(`   ${colors.yellow}⚠️ Good progress - focus on fixing critical failures${colors.reset}`);
  } else {
    console.log(`   ${colors.red}🚨 Major issues detected - check deployment and environment${colors.reset}`);
  }

  return {
    totalTests: results.length,
    passed: passed,
    failed: failed,
    successRate: successRate,
    results: results
  };
}

// Run the tests
if (require.main === module) {
  runCoreTests().then(summary => {
    console.log(`\n${colors.bright}Test run completed. Success rate: ${summary.successRate}%${colors.reset}`);
    process.exit(summary.failed === 0 ? 0 : 1);
  }).catch(error => {
    console.error(`${colors.red}Test runner error: ${error.message}${colors.reset}`);
    process.exit(1);
  });
}

module.exports = { runCoreTests, CORE_FUNCTION_TESTS };
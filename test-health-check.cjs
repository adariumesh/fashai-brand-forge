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

// Quick health check tests for critical functions
const HEALTH_CHECKS = [
  {
    name: 'Product Catalog',
    endpoint: 'get-product-catalog',
    method: 'GET',
    description: 'Core product catalog functionality',
    timeout: 10000
  },
  {
    name: 'AI Generation',
    endpoint: 'multi-modal-generate',
    method: 'POST',
    description: 'AI image generation capability',
    payload: {
      prompt: 'simple test design',
      model: 'dall-e-3'
    },
    timeout: 15000
  },
  {
    name: 'Background Removal',
    endpoint: 'enhanced-background-removal',
    method: 'POST',
    description: 'Background removal service',
    payload: {
      image_url: 'https://example.com/test.jpg',
      service: 'auto'
    },
    timeout: 10000
  },
  {
    name: 'Marketplace Search',
    endpoint: 'advanced-marketplace-search',
    method: 'POST',
    description: 'Advanced search functionality',
    payload: {
      action: 'advanced-search',
      filters: {
        query: 'cat',
        limit: 5
      }
    },
    timeout: 8000
  }
];

// Test helper function
function makeRequest(options, postData = null, timeout = 5000) {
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

    // Set timeout
    req.setTimeout(timeout, () => {
      req.destroy();
      reject(new Error(`Request timeout after ${timeout}ms`));
    });

    if (postData) {
      req.write(postData);
    }

    req.end();
  });
}

// Test individual function health
async function testFunctionHealth(test) {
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
    const response = await makeRequest(options, postData, test.timeout);
    const duration = Date.now() - startTime;

    const isHealthy = response.statusCode >= 200 && response.statusCode < 500;
    
    return {
      name: test.name,
      endpoint: test.endpoint,
      status: response.statusCode,
      duration: duration,
      healthy: isHealthy,
      responseSize: response.body.length
    };
  } catch (error) {
    return {
      name: test.name,
      endpoint: test.endpoint,
      status: 'ERROR',
      duration: Date.now() - startTime,
      healthy: false,
      error: error.message
    };
  }
}

// Main health check runner
async function runHealthChecks() {
  console.log(`${colors.cyan}${colors.bright}🏥 HEALTH CHECK - PRODUCTION FUNCTIONS${colors.reset}`);
  console.log(`${colors.blue}Quick smoke test for critical platform functionality${colors.reset}\n`);

  const results = [];
  const startTime = Date.now();
  
  for (const test of HEALTH_CHECKS) {
    console.log(`${colors.yellow}⚡ Testing: ${test.name}${colors.reset}`);
    
    const result = await testFunctionHealth(test);
    results.push(result);
    
    if (result.healthy) {
      console.log(`   ${colors.green}✅ HEALTHY${colors.reset} (${result.duration}ms) - Status: ${result.status}`);
    } else {
      console.log(`   ${colors.red}❌ UNHEALTHY${colors.reset} (${result.duration}ms) - Status: ${result.status}`);
      if (result.error) {
        console.log(`   ${colors.red}Error: ${result.error}${colors.reset}`);
      }
    }
  }

  const totalTime = Date.now() - startTime;
  const healthy = results.filter(r => r.healthy).length;
  const unhealthy = results.filter(r => !r.healthy).length;
  const healthScore = ((healthy / results.length) * 100).toFixed(1);

  console.log(`\n${colors.cyan}${colors.bright}📊 HEALTH CHECK RESULTS${colors.reset}`);
  console.log(`${colors.bright}Overall Health Score: ${healthScore}%${colors.reset}`);
  console.log(`${colors.green}Healthy: ${healthy}${colors.reset}`);
  console.log(`${colors.red}Unhealthy: ${unhealthy}${colors.reset}`);
  console.log(`${colors.blue}Total Time: ${totalTime}ms${colors.reset}`);

  // Health assessment
  if (healthScore >= 75) {
    console.log(`\n${colors.green}${colors.bright}🎉 SYSTEM HEALTHY${colors.reset}`);
    console.log(`${colors.green}Platform is ready for production use${colors.reset}`);
  } else if (healthScore >= 50) {
    console.log(`\n${colors.yellow}${colors.bright}⚠️ SYSTEM DEGRADED${colors.reset}`);
    console.log(`${colors.yellow}Some functions may need attention${colors.reset}`);
  } else {
    console.log(`\n${colors.red}${colors.bright}🚨 SYSTEM UNHEALTHY${colors.reset}`);
    console.log(`${colors.red}Critical functions are not responding${colors.reset}`);
  }

  // Detailed results
  console.log(`\n${colors.bright}Function Status:${colors.reset}`);
  results.forEach(result => {
    const statusColor = result.healthy ? colors.green : colors.red;
    const statusIcon = result.healthy ? '✅' : '❌';
    console.log(`  ${statusIcon} ${result.name}: ${statusColor}${result.status}${colors.reset} (${result.duration}ms)`);
  });

  return {
    healthScore: parseFloat(healthScore),
    healthy: healthy,
    unhealthy: unhealthy,
    totalTime: totalTime,
    results: results
  };
}

// Run the health checks
if (require.main === module) {
  runHealthChecks().then(summary => {
    console.log(`\n${colors.bright}Health check completed. Score: ${summary.healthScore}%${colors.reset}`);
    process.exit(summary.unhealthy === 0 ? 0 : 1);
  }).catch(error => {
    console.error(`${colors.red}Health check error: ${error.message}${colors.reset}`);
    process.exit(1);
  });
}

module.exports = { runHealthChecks, HEALTH_CHECKS };
module.exports = {
  ci: {
    collect: {
      numberOfRuns: 3,
      startServerCommand: 'npm run preview',
      startServerReadyPattern: 'Local:',
      url: ['http://localhost:4173'],
      settings: {
        preset: 'desktop',
        chromeFlags: '--no-sandbox --headless',
        // Business-critical performance requirements from CLAUDE.md
        throttling: {
          rttMs: 40,
          throughputKbps: 10240,
          cpuSlowdownMultiplier: 1,
          requestLatencyMs: 0,
          downloadThroughputKbps: 0,
          uploadThroughputKbps: 0
        }
      }
    },
    assert: {
      assertions: {
        // Business requirements from CLAUDE.md
        'categories:performance': ['error', { minScore: 0.9 }],  // 90% minimum for conversion
        'categories:accessibility': ['error', { minScore: 0.95 }], // High accessibility for trust
        'categories:best-practices': ['error', { minScore: 0.9 }],
        'categories:seo': ['error', { minScore: 0.9 }],
        
        // Core Web Vitals - critical for impulse buying
        'largest-contentful-paint': ['error', { maxNumericValue: 2500 }], // <2.5s
        'first-contentful-paint': ['error', { maxNumericValue: 1800 }],   // <1.8s
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],   // <0.1
        'total-blocking-time': ['error', { maxNumericValue: 300 }],       // <300ms
        
        // Business-critical metrics
        'speed-index': ['error', { maxNumericValue: 3000 }],              // <3s total
        'interactive': ['error', { maxNumericValue: 3000 }],              // <3s interactive
        
        // Bundle size compliance
        'resource-summary:script:size': ['error', { maxNumericValue: 500000 }], // <500KB total JS
        'unused-javascript': ['warn', { maxNumericValue: 0.2 }],         // <20% unused
        
        // Mobile optimization (70% of traffic per CLAUDE.md)
        'viewport': 'error',
        'tap-targets': 'error',
        'content-width': 'error'
      }
    },
    upload: {
      target: 'temporary-public-storage'
    }
  }
};
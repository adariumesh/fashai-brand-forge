#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.join(__dirname, '..', 'dist', 'assets');

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function analyzeBundles() {
  if (!fs.existsSync(distPath)) {
    console.error('❌ Dist folder not found. Run npm run build first.');
    return;
  }

  const files = fs.readdirSync(distPath);
  const jsFiles = files.filter(f => f.endsWith('.js'));
  const cssFiles = files.filter(f => f.endsWith('.css'));

  console.log('\n📊 ROUTE SPLITTING OPTIMIZATION RESULTS\n');
  console.log('=' .repeat(60));

  // Categorize chunks
  const chunks = {
    main: [],
    routes: [],
    vendor: [],
    canvas: [],
    features: []
  };

  let totalSize = 0;
  let initialLoadSize = 0;

  jsFiles.forEach(file => {
    const filePath = path.join(distPath, file);
    const size = fs.statSync(filePath).size;
    totalSize += size;

    if (file.includes('index-') || file.includes('main-')) {
      chunks.main.push({ file, size });
      initialLoadSize += size;
    } else if (file.includes('route-')) {
      chunks.routes.push({ file, size });
    } else if (file.includes('vendor-')) {
      chunks.vendor.push({ file, size });
      // Only include critical vendor chunks in initial load
      if (file.includes('vendor-react') || file.includes('vendor-router')) {
        initialLoadSize += size;
      }
    } else if (file.includes('canvas')) {
      chunks.canvas.push({ file, size });
    } else {
      chunks.features.push({ file, size });
    }
  });

  // Add CSS to initial load
  cssFiles.forEach(file => {
    const filePath = path.join(distPath, file);
    const size = fs.statSync(filePath).size;
    totalSize += size;
    initialLoadSize += size;
  });

  console.log('🎯 INITIAL LOAD ANALYSIS');
  console.log('-'.repeat(40));
  console.log(`Initial Bundle Size: ${formatBytes(initialLoadSize)}`);
  console.log(`Total Bundle Size: ${formatBytes(totalSize)}`);
  console.log(`Lazy Loaded: ${formatBytes(totalSize - initialLoadSize)} (${((totalSize - initialLoadSize) / totalSize * 100).toFixed(1)}%)`);
  console.log(`Initial Load Ratio: ${(initialLoadSize / totalSize * 100).toFixed(1)}%`);

  // Goal assessment
  const targetInitialSize = 300 * 1024; // 300KB target
  const reductionFromTarget = targetInitialSize - initialLoadSize;
  
  if (initialLoadSize <= targetInitialSize) {
    console.log(`✅ TARGET ACHIEVED! ${formatBytes(reductionFromTarget)} under 300KB target`);
  } else {
    console.log(`⚠️ TARGET MISSED by ${formatBytes(-reductionFromTarget)}`);
  }

  console.log('\n📦 CHUNK BREAKDOWN');
  console.log('-'.repeat(40));

  // Main chunks
  console.log('\n🏠 MAIN CHUNKS (Initial Load):');
  chunks.main.forEach(chunk => {
    console.log(`  ${chunk.file}: ${formatBytes(chunk.size)}`);
  });

  // Vendor chunks
  console.log('\n📚 VENDOR CHUNKS:');
  chunks.vendor.forEach(chunk => {
    const isInitial = chunk.file.includes('vendor-react') || chunk.file.includes('vendor-router');
    const marker = isInitial ? '🔴' : '🟡';
    console.log(`  ${marker} ${chunk.file}: ${formatBytes(chunk.size)} ${isInitial ? '(Initial)' : '(Lazy)'}`);
  });

  // Route chunks
  console.log('\n🛣️ ROUTE CHUNKS (Lazy Loaded):');
  chunks.routes.forEach(chunk => {
    console.log(`  🟢 ${chunk.file}: ${formatBytes(chunk.size)}`);
  });

  // Canvas chunks
  if (chunks.canvas.length > 0) {
    console.log('\n🎨 CANVAS CHUNKS (Lazy Loaded):');
    chunks.canvas.forEach(chunk => {
      console.log(`  🟣 ${chunk.file}: ${formatBytes(chunk.size)}`);
    });
  }

  // Feature chunks
  if (chunks.features.length > 0) {
    console.log('\n⚡ FEATURE CHUNKS (Lazy Loaded):');
    chunks.features.forEach(chunk => {
      console.log(`  🔵 ${chunk.file}: ${formatBytes(chunk.size)}`);
    });
  }

  console.log('\n📈 OPTIMIZATION RECOMMENDATIONS');
  console.log('-'.repeat(40));

  if (initialLoadSize > targetInitialSize) {
    console.log('🔧 Further optimizations needed:');
    console.log('  • Consider moving more vendor libraries to lazy loading');
    console.log('  • Implement tree shaking for unused exports');
    console.log('  • Use dynamic imports for heavy components');
  } else {
    console.log('✨ Great job! Route splitting is working effectively:');
    console.log('  • Initial load is optimized for fast startup');
    console.log('  • Heavy features load on demand');
    console.log('  • Bundle is well-structured for caching');
  }

  console.log('\n💡 NEXT STEPS');
  console.log('-'.repeat(40));
  console.log('1. Monitor Core Web Vitals in production');
  console.log('2. A/B test loading performance impact');
  console.log('3. Consider prefetching critical routes');
  console.log('4. Implement service worker for advanced caching');

  console.log('\n' + '='.repeat(60));
}

analyzeBundles();
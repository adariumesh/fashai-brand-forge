#!/usr/bin/env node

/**
 * Bundle Size Measurement Script
 * Analyzes built bundle and provides metrics
 */

const fs = require('fs');
const path = require('path');

const projectRoot = path.join(__dirname, '..');
const distDir = path.join(projectRoot, 'dist');
const assetsDir = path.join(distDir, 'assets');
const statsDir = path.join(projectRoot, 'stats');

console.log('🔍 Analyzing bundle size...\n');

try {
  // Ensure stats directory exists
  if (!fs.existsSync(statsDir)) {
    fs.mkdirSync(statsDir, { recursive: true });
    console.log('📁 Created stats directory');
  }

  // Check if dist directory exists
  if (!fs.existsSync(distDir)) {
    console.log('❌ Dist directory not found. Run "npm run build" first.');
    process.exit(1);
  }

  if (!fs.existsSync(assetsDir)) {
    console.log('❌ Assets directory not found in dist.');
    process.exit(1);
  }

  // Analyze bundle files
  const assets = fs.readdirSync(assetsDir);
  const jsFiles = assets.filter(file => file.endsWith('.js'));
  const cssFiles = assets.filter(file => file.endsWith('.css'));
  const otherFiles = assets.filter(file => !file.endsWith('.js') && !file.endsWith('.css'));

  console.log('📊 Bundle Analysis Results:');
  console.log('================================');

  // Calculate sizes
  let totalSize = 0;
  let jsSize = 0;
  let cssSize = 0;

  const fileDetails = assets.map(file => {
    const filePath = path.join(assetsDir, file);
    const stats = fs.statSync(filePath);
    const size = stats.size;
    totalSize += size;

    if (file.endsWith('.js')) jsSize += size;
    if (file.endsWith('.css')) cssSize += size;

    return {
      name: file,
      size: size,
      sizeKB: Math.round(size / 1024 * 100) / 100,
      type: file.split('.').pop()
    };
  });

  // Sort by size (largest first)
  fileDetails.sort((a, b) => b.size - a.size);

  console.log(`📦 Total Files: ${assets.length}`);
  console.log(`   JavaScript: ${jsFiles.length} files (${Math.round(jsSize / 1024)} KB)`);
  console.log(`   CSS: ${cssFiles.length} files (${Math.round(cssSize / 1024)} KB)`);
  console.log(`   Other: ${otherFiles.length} files`);
  console.log('');

  console.log(`📏 Total Bundle Size: ${Math.round(totalSize / 1024)} KB (${(totalSize / 1024 / 1024).toFixed(2)} MB)`);
  console.log('');

  // Show largest files
  console.log('🔍 Largest Files:');
  fileDetails.slice(0, 5).forEach((file, i) => {
    console.log(`   ${i + 1}. ${file.name} - ${file.sizeKB} KB`);
  });
  console.log('');

  // Compare with Phase 1 target (300KB)
  const targetSizeKB = 300;
  const actualSizeKB = Math.round(totalSize / 1024);
  const difference = actualSizeKB - targetSizeKB;

  if (actualSizeKB <= targetSizeKB) {
    console.log(`✅ Bundle size (${actualSizeKB} KB) is within Phase 1 target of ${targetSizeKB} KB`);
  } else {
    console.log(`⚠️  Bundle size (${actualSizeKB} KB) exceeds Phase 1 target by ${difference} KB`);
    console.log(`   Need to reduce by ${Math.round((difference / actualSizeKB) * 100)}% to meet target`);
  }
  console.log('');

  // Generate metrics report
  const results = {
    timestamp: new Date().toISOString(),
    summary: {
      totalSizeBytes: totalSize,
      totalSizeKB: actualSizeKB,
      totalSizeMB: parseFloat((totalSize / 1024 / 1024).toFixed(2)),
      targetSizeKB: targetSizeKB,
      exceedsTarget: actualSizeKB > targetSizeKB,
      reductionNeeded: Math.max(0, difference)
    },
    breakdown: {
      jsFiles: jsFiles.length,
      jsSize: Math.round(jsSize / 1024),
      cssFiles: cssFiles.length,
      cssSize: Math.round(cssSize / 1024),
      otherFiles: otherFiles.length
    },
    largestFiles: fileDetails.slice(0, 10),
    recommendations: generateRecommendations(fileDetails, actualSizeKB, targetSizeKB)
  };

  // Save detailed report
  fs.writeFileSync(
    path.join(statsDir, 'bundle-metrics.json'), 
    JSON.stringify(results, null, 2)
  );

  console.log('📄 Detailed metrics saved to stats/bundle-metrics.json');
  
  if (fs.existsSync(path.join(statsDir, 'bundle-analysis.html'))) {
    console.log('📈 Visual analysis available at stats/bundle-analysis.html');
  } else {
    console.log('💡 Run "npm run bundle:analyze" for visual analysis');
  }

} catch (error) {
  console.error('❌ Bundle analysis failed:', error.message);
  process.exit(1);
}

function generateRecommendations(files, actualSize, targetSize) {
  const recommendations = [];
  
  if (actualSize > targetSize) {
    const jsFiles = files.filter(f => f.type === 'js');
    const largestJS = jsFiles[0];
    
    if (largestJS && largestJS.sizeKB > 100) {
      recommendations.push(`Consider code splitting for ${largestJS.name} (${largestJS.sizeKB} KB)`);
    }
    
    if (jsFiles.some(f => f.name.includes('vendor'))) {
      recommendations.push('Split vendor bundle into smaller chunks');
    }
    
    if (files.some(f => f.name.includes('fabric'))) {
      recommendations.push('Implement lazy loading for fabric.js canvas library');
    }
    
    recommendations.push('Enable tree shaking for unused exports');
    recommendations.push('Consider dynamic imports for large features');
  }
  
  return recommendations;
}
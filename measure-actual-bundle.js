#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, 'dist');
const assetsDir = path.join(distDir, 'assets');

console.log('🔍 Measuring actual bundle size after restructuring...\n');

if (!fs.existsSync(assetsDir)) {
  console.log('❌ Assets directory not found. Run build first.');
  process.exit(1);
}

const files = fs.readdirSync(assetsDir);
let totalSize = 0;
let jsSize = 0;
let cssSize = 0;

const fileDetails = files.map(file => {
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

// Sort by size
fileDetails.sort((a, b) => b.size - a.size);

const totalKB = Math.round(totalSize / 1024);
const jsKB = Math.round(jsSize / 1024);
const cssKB = Math.round(cssSize / 1024);

console.log('📊 ACTUAL Bundle Analysis Results:');
console.log('==================================');
console.log(`📦 Total Files: ${files.length}`);
console.log(`   JavaScript: ${files.filter(f => f.endsWith('.js')).length} files (${jsKB} KB)`);
console.log(`   CSS: ${files.filter(f => f.endsWith('.css')).length} files (${cssKB} KB)`);
console.log('');
console.log(`📏 Total Bundle Size: ${totalKB} KB (${(totalSize / 1024 / 1024).toFixed(2)} MB)`);
console.log('');

console.log('🔍 Largest Files:');
fileDetails.slice(0, 8).forEach((file, i) => {
  console.log(`   ${i + 1}. ${file.name} - ${file.sizeKB} KB`);
});
console.log('');

// Compare with targets
const targetKB = 300;
const previousKB = 650; // from our estimate
const difference = totalKB - targetKB;
const improvement = previousKB - totalKB;

console.log('📈 Performance Analysis:');
console.log(`   Phase 1 Target: ${targetKB} KB`);
console.log(`   Previous Size: ${previousKB} KB (estimated)`);
console.log(`   Current Size: ${totalKB} KB (actual)`);

if (improvement > 0) {
  console.log(`   ✅ Improvement: ${improvement} KB reduction (${Math.round((improvement/previousKB)*100)}%)`);
} else if (improvement < 0) {
  console.log(`   ⚠️  Size increased by ${Math.abs(improvement)} KB`);
} else {
  console.log(`   ➖ No change in size`);
}

if (totalKB <= targetKB) {
  console.log(`   🎯 MEETS Phase 1 target!`);
} else {
  console.log(`   ❌ Exceeds target by ${difference} KB (${Math.round((difference/targetKB)*100)}%)`);
}

// Create updated metrics
const results = {
  timestamp: new Date().toISOString(),
  analysis_method: "Actual file measurement post-restructuring",
  summary: {
    actualSizeKB: totalKB,
    actualSizeMB: parseFloat((totalSize / 1024 / 1024).toFixed(2)),
    previousEstimateKB: previousKB,
    targetSizeKB: targetKB,
    meetsTarget: totalKB <= targetKB,
    improvementKB: improvement,
    improvementPercent: Math.round((improvement/previousKB)*100),
    exceedsTargetBy: totalKB > targetKB ? `${Math.round((difference/targetKB)*100)}%` : "0%"
  },
  breakdown: {
    totalFiles: files.length,
    jsFiles: files.filter(f => f.endsWith('.js')).length,
    cssFiles: files.filter(f => f.endsWith('.css')).length,
    jsSizeKB: jsKB,
    cssSizeKB: cssKB
  },
  largestFiles: fileDetails.slice(0, 10).map(f => ({
    name: f.name,
    actualSizeKB: f.sizeKB,
    percentage: Math.round((f.size / totalSize) * 100)
  })),
  restructuringImpact: {
    featureBasedSplitting: "Completed",
    componentCoLocation: "Completed", 
    dependencyConsolidation: "Completed",
    estimatedVsActual: `Estimated ${previousKB}KB vs Actual ${totalKB}KB`
  }
};

console.log('\n💾 Saving updated metrics...');
fs.writeFileSync(
  path.join(__dirname, 'stats', 'post-restructuring-metrics.json'),
  JSON.stringify(results, null, 2)
);

console.log('✅ Analysis complete! Updated metrics saved to stats/post-restructuring-metrics.json');
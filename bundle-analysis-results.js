const fs = require('fs');
const path = require('path');

const assetsDir = '/Users/adariprasad/weapon/Promptheos/fashai-brand-forge/dist/assets';
const statsDir = '/Users/adariprasad/weapon/Promptheos/fashai-brand-forge/stats';

console.log('🔍 Analyzing Promptheos Bundle Size...\n');

try {
  // Ensure stats directory exists
  if (!fs.existsSync(statsDir)) {
    fs.mkdirSync(statsDir, { recursive: true });
  }

  // Read all assets
  const assets = fs.readdirSync(assetsDir);
  const jsFiles = assets.filter(file => file.endsWith('.js'));
  const cssFiles = assets.filter(file => file.endsWith('.css'));

  console.log('📊 REAL BUNDLE ANALYSIS RESULTS');
  console.log('=====================================\n');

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

  // File breakdown
  console.log(`📦 Bundle Composition:`);
  console.log(`   Total Files: ${assets.length}`);
  console.log(`   JavaScript Files: ${jsFiles.length} (${Math.round(jsSize / 1024)} KB)`);
  console.log(`   CSS Files: ${cssFiles.length} (${Math.round(cssSize / 1024)} KB)\n`);

  // Total size comparison
  const totalSizeKB = Math.round(totalSize / 1024);
  const totalSizeMB = (totalSize / 1024 / 1024).toFixed(2);
  const targetSizeKB = 300; // Phase 1 target from CLAUDE.md

  console.log(`📏 ACTUAL BUNDLE SIZE: ${totalSizeKB} KB (${totalSizeMB} MB)`);
  console.log(`📏 ESTIMATED SIZE WAS: 280 KB`);
  console.log(`🎯 PHASE 1 TARGET: ${targetSizeKB} KB\n`);

  // Compare with target
  const difference = totalSizeKB - targetSizeKB;
  if (totalSizeKB <= targetSizeKB) {
    console.log(`✅ SUCCESS: Bundle is ${targetSizeKB - totalSizeKB} KB under target!`);
  } else {
    console.log(`⚠️  OVER TARGET: Bundle exceeds target by ${difference} KB (${Math.round((difference / targetSizeKB) * 100)}%)`);
  }

  // Compare with estimate
  const estimateDiff = totalSizeKB - 280;
  if (estimateDiff > 0) {
    console.log(`📈 ESTIMATE ERROR: Actual size is ${estimateDiff} KB (${Math.round((estimateDiff / 280) * 100)}%) larger than estimated`);
  } else {
    console.log(`📉 ESTIMATE ERROR: Actual size is ${Math.abs(estimateDiff)} KB smaller than estimated`);
  }

  console.log('\n🔍 LARGEST FILES:');
  fileDetails.slice(0, 8).forEach((file, i) => {
    const percentage = ((file.size / totalSize) * 100).toFixed(1);
    console.log(`   ${i + 1}. ${file.name} - ${file.sizeKB} KB (${percentage}%)`);
  });

  // Key insights
  const vendorFile = fileDetails.find(f => f.name.includes('vendor'));
  const canvasFile = fileDetails.find(f => f.name.includes('canvas'));
  const indexFile = fileDetails.find(f => f.name.includes('index-NEMFT'));

  console.log('\n💡 KEY INSIGHTS:');
  if (vendorFile) {
    console.log(`   • Vendor bundle: ${vendorFile.sizeKB} KB (${((vendorFile.size / totalSize) * 100).toFixed(1)}% of total)`);
  }
  if (canvasFile) {
    console.log(`   • Canvas/Fabric.js: ${canvasFile.sizeKB} KB (${((canvasFile.size / totalSize) * 100).toFixed(1)}% of total)`);
  }
  if (indexFile) {
    console.log(`   • Main app bundle: ${indexFile.sizeKB} KB (${((indexFile.size / totalSize) * 100).toFixed(1)}% of total)`);
  }

  // Performance implications
  console.log('\n⚡ PERFORMANCE IMPACT:');
  console.log(`   • Download time on 3G (~400 KB/s): ${Math.round(totalSize / 400)} seconds`);
  console.log(`   • Download time on Fast 3G (~1.5 MB/s): ${(totalSize / (1500 * 1024)).toFixed(1)} seconds`);
  console.log(`   • Parse time estimate: ${Math.round(jsSize / 1024 / 100)} seconds (rough)`);

  // Optimization recommendations
  console.log('\n🚀 OPTIMIZATION RECOMMENDATIONS:');
  if (totalSizeKB > targetSizeKB) {
    console.log(`   1. Need to reduce bundle by ${difference} KB to meet Phase 1 target`);
    
    if (canvasFile && canvasFile.sizeKB > 100) {
      console.log(`   2. Implement lazy loading for fabric.js canvas (${canvasFile.sizeKB} KB)`);
    }
    
    if (vendorFile && vendorFile.sizeKB > 150) {
      console.log(`   3. Split vendor bundle - currently ${vendorFile.sizeKB} KB`);
    }
    
    console.log(`   4. Enable aggressive tree shaking for unused dependencies`);
    console.log(`   5. Consider dynamic imports for route-based code splitting`);
  } else {
    console.log(`   ✅ Bundle size meets Phase 1 requirements!`);
    console.log(`   • Consider further optimization for better performance`);
    console.log(`   • Monitor bundle size as features are added`);
  }

  // Save detailed results
  const results = {
    timestamp: new Date().toISOString(),
    summary: {
      actualSizeKB: totalSizeKB,
      actualSizeMB: parseFloat(totalSizeMB),
      estimatedSizeKB: 280,
      targetSizeKB: targetSizeKB,
      meetsTarget: totalSizeKB <= targetSizeKB,
      estimateAccuracy: Math.round(((280 - totalSizeKB) / 280) * 100),
      reductionNeeded: Math.max(0, difference)
    },
    breakdown: {
      totalFiles: assets.length,
      jsFiles: jsFiles.length,
      cssFiles: cssFiles.length,
      jsSizeKB: Math.round(jsSize / 1024),
      cssSizeKB: Math.round(cssSize / 1024)
    },
    largestFiles: fileDetails.slice(0, 10),
    performance: {
      downloadTime3G: Math.round(totalSize / 400),
      downloadTimeFast3G: parseFloat((totalSize / (1500 * 1024)).toFixed(1)),
      estimatedParseTime: Math.round(jsSize / 1024 / 100)
    }
  };

  fs.writeFileSync(
    path.join(statsDir, 'real-bundle-metrics.json'),
    JSON.stringify(results, null, 2)
  );

  console.log('\n📄 Detailed metrics saved to stats/real-bundle-metrics.json');
  console.log('\n===========================================');
  console.log(`🎯 FINAL RESULT: ${totalSizeKB} KB (${totalSizeKB <= targetSizeKB ? 'MEETS' : 'EXCEEDS'} Phase 1 target)`);

} catch (error) {
  console.error('❌ Analysis failed:', error.message);
}
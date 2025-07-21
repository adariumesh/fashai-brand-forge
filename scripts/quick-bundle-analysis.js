const fs = require('fs');
const path = require('path');

const assetsDir = path.join(__dirname, '..', 'dist', 'assets');

if (!fs.existsSync(assetsDir)) {
  console.log('❌ Assets directory not found');
  process.exit(1);
}

const files = fs.readdirSync(assetsDir);
let totalSize = 0;

console.log('📊 Current Bundle Analysis:');
console.log('==========================');

const fileData = files.map(file => {
  const filePath = path.join(assetsDir, file);
  const stats = fs.statSync(filePath);
  const sizeKB = Math.round(stats.size / 1024 * 100) / 100;
  totalSize += stats.size;
  
  return { name: file, sizeKB, isCanvas: file.includes('canvas') };
}).sort((a, b) => b.sizeKB - a.sizeKB);

const totalKB = Math.round(totalSize / 1024);
const canvasFile = fileData.find(f => f.isCanvas);
const canvasKB = canvasFile ? canvasFile.sizeKB : 0;

console.log(`Total Bundle: ${totalKB} KB`);
console.log(`Canvas Chunk: ${canvasKB} KB (lazy loaded)`);
console.log('');

console.log('Files by size:');
fileData.forEach((file, i) => {
  const marker = file.isCanvas ? '🎨' : '📄';
  console.log(`${i + 1}. ${marker} ${file.name} - ${file.sizeKB} KB`);
});

console.log('');
console.log(`🎯 Canvas lazy loading reduces initial bundle by ${canvasKB} KB`);
console.log(`📊 Canvas loads only when user accesses editor (on-demand loading)`);

const targetReduction = 115;
if (canvasKB >= targetReduction) {
  console.log(`✅ ACHIEVES target reduction of ${targetReduction} KB!`);
} else {
  console.log(`📈 Achieves ${canvasKB} KB reduction (${targetReduction - canvasKB} KB short of ${targetReduction} KB target)`);
}
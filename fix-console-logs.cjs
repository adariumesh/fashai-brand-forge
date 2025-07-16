#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Find all TypeScript/TSX files with console.log
const files = execSync('find src -name "*.ts" -o -name "*.tsx" | xargs grep -l "console.log"', { encoding: 'utf8' })
  .trim()
  .split('\n')
  .filter(f => f.length > 0);

console.log(`Found ${files.length} files with console.log statements`);

const loggerImportPattern = /import.*logger.*from.*['"]@\/utils\/logger['"];?/;

function hasLoggerImport(content) {
  return loggerImportPattern.test(content);
}

function addLoggerImport(content) {
  // Check if there are existing imports
  const importLines = content.split('\n').filter(line => line.trim().startsWith('import'));
  if (importLines.length === 0) {
    return `import { logger } from '@/utils/logger';\n${content}`;
  }
  
  // Add after the last import
  const lines = content.split('\n');
  let lastImportIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith('import')) {
      lastImportIndex = i;
    }
  }
  
  if (lastImportIndex >= 0) {
    lines.splice(lastImportIndex + 1, 0, "import { logger } from '@/utils/logger';");
    return lines.join('\n');
  }
  
  return `import { logger } from '@/utils/logger';\n${content}`;
}

function replaceConsoleLogs(content) {
  // Replace different types of console.log calls
  content = content.replace(/console\.log\s*\(\s*'([^']+)'\s*,?\s*([^)]*)\s*\)/g, (match, message, data) => {
    if (data.trim()) {
      return `logger.info('${message}', ${data})`;
    } else {
      return `logger.info('${message}')`;
    }
  });
  
  content = content.replace(/console\.log\s*\(\s*"([^"]+)"\s*,?\s*([^)]*)\s*\)/g, (match, message, data) => {
    if (data.trim()) {
      return `logger.info("${message}", ${data})`;
    } else {
      return `logger.info("${message}")`;
    }
  });
  
  content = content.replace(/console\.log\s*\(\s*`([^`]+)`\s*,?\s*([^)]*)\s*\)/g, (match, message, data) => {
    if (data.trim()) {
      return `logger.info(\`${message}\`, ${data})`;
    } else {
      return `logger.info(\`${message}\`)`;
    }
  });
  
  // Handle complex console.log calls
  content = content.replace(/console\.log\s*\(\s*([^)]+)\s*\)/g, (match, args) => {
    // Skip if it's already been converted or contains logger
    if (args.includes('logger.')) {
      return match;
    }
    
    // If it's a simple string or variable
    if (args.match(/^['"`][^'"`]*['"`]$/) || args.match(/^[a-zA-Z_$][a-zA-Z0-9_$]*$/)) {
      return `logger.info(${args})`;
    }
    
    // If it's multiple arguments, treat first as message and rest as data
    const argParts = args.split(',').map(s => s.trim());
    if (argParts.length === 1) {
      return `logger.info(${args})`;
    } else {
      const [message, ...data] = argParts;
      return `logger.info(${message}, { ${data.join(', ')} })`;
    }
  });
  
  return content;
}

let totalReplaced = 0;
let filesModified = 0;

files.forEach(file => {
  try {
    const content = fs.readFileSync(file, 'utf8');
    const originalConsoleCount = (content.match(/console\.log/g) || []).length;
    
    if (originalConsoleCount === 0) return;
    
    let newContent = content;
    
    // Add logger import if not present
    if (!hasLoggerImport(newContent)) {
      newContent = addLoggerImport(newContent);
    }
    
    // Replace console.log calls
    newContent = replaceConsoleLogs(newContent);
    
    const newConsoleCount = (newContent.match(/console\.log/g) || []).length;
    const replaced = originalConsoleCount - newConsoleCount;
    
    if (replaced > 0) {
      fs.writeFileSync(file, newContent);
      console.log(`${file}: ${replaced} console.log statements replaced`);
      totalReplaced += replaced;
      filesModified++;
    }
    
  } catch (error) {
    console.error(`Error processing ${file}:`, error.message);
  }
});

console.log(`\nSummary:`);
console.log(`Files modified: ${filesModified}`);
console.log(`Total console.log statements replaced: ${totalReplaced}`);
console.log(`\nRemaining files with console.log (may need manual review):`);

// Check remaining
try {
  const remaining = execSync('find src -name "*.ts" -o -name "*.tsx" | xargs grep -l "console.log"', { encoding: 'utf8' })
    .trim()
    .split('\n')
    .filter(f => f.length > 0);
  
  remaining.forEach(file => {
    const count = execSync(`grep -c "console.log" "${file}"`, { encoding: 'utf8' }).trim();
    console.log(`${file}: ${count} remaining`);
  });
} catch (e) {
  console.log("No remaining console.log statements found!");
}
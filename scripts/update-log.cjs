#!/usr/bin/env node

/**
 * PROJECT LOG UPDATER
 * 
 * Usage: node scripts/update-log.js [type] [title] [description]
 * Types: problem-solved, decision, blocker, change
 * 
 * Examples:
 * node scripts/update-log.js problem-solved "Payment Integration" "Connected Stripe API successfully"
 * node scripts/update-log.js blocker "AI Service Down" "OpenAI API returning 500 errors"
 * node scripts/update-log.js decision "Mobile First" "Prioritizing mobile experience for impulse buying"
 */

const fs = require('fs');
const path = require('path');

const LOG_FILE = path.join(__dirname, '..', 'PROJECT_LOG.md');

function getCurrentDate() {
  return new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
}

function updateLog(type, title, description, nextSteps = '') {
  const date = getCurrentDate();
  
  // Read current log
  let logContent = '';
  if (fs.existsSync(LOG_FILE)) {
    logContent = fs.readFileSync(LOG_FILE, 'utf8');
  }
  
  // Generate entry based on type
  let newEntry = '';
  
  switch (type) {
    case 'problem-solved':
      newEntry = `
### **${date}: ${title}**
- **Problem**: ${description}
- **Solution**: [Solution details]
- **Status**: ✅ SOLVED
- **Never Repeat**: [Prevention method]
`;
      break;
      
    case 'blocker':
      newEntry = `
### **${date}: ${title} (ACTIVE BLOCKER)**
- **Issue**: ${description}
- **Impact**: [Business impact]
- **Next Step**: ${nextSteps || '[Action required]'}
- **Priority**: CRITICAL
`;
      break;
      
    case 'decision':
      newEntry = `
### **${date}: ${title}**
- **Decision**: ${description}
- **Rationale**: [Business reasoning]
- **Implementation**: [How to implement]
`;
      break;
      
    case 'change':
      const tableRow = `| ${date} | ${title} | ${description} | 🔄 In Progress |`;
      
      // Add to recent changes table
      if (logContent.includes('## 🔄 **RECENT CHANGES LOG**')) {
        logContent = logContent.replace(
          /(\| Date \| Change \| Impact \| Status \|\n\|------|--------|--------|--------\|)/,
          `$1\n${tableRow}`
        );
      }
      break;
  }
  
  // Add new entry to appropriate section
  if (type === 'problem-solved') {
    logContent = logContent.replace(
      '## 🚨 **CRITICAL PROBLEMS SOLVED**',
      `## 🚨 **CRITICAL PROBLEMS SOLVED**${newEntry}`
    );
  } else if (type === 'blocker') {
    logContent = logContent.replace(
      '## 💰 **REVENUE BLOCKERS IDENTIFIED**',
      `## 💰 **REVENUE BLOCKERS IDENTIFIED**${newEntry}`
    );
  } else if (type === 'decision') {
    logContent = logContent.replace(
      '## 🎯 **ARCHITECTURAL DECISIONS**',
      `## 🎯 **ARCHITECTURAL DECISIONS**${newEntry}`
    );
  }
  
  // Update current status date
  logContent = logContent.replace(
    /\*\*Date\*\*: \d{4}-\d{2}-\d{2}/,
    `**Date**: ${date}`
  );
  
  // Write updated log
  fs.writeFileSync(LOG_FILE, logContent);
  
  console.log(`✅ Log updated: ${type} - ${title}`);
  console.log(`📄 Check PROJECT_LOG.md for details`);
}

// Parse command line arguments
const [,, type, title, ...descriptionParts] = process.argv;
const description = descriptionParts.join(' ');

if (!type || !title || !description) {
  console.log(`
📋 PROJECT LOG UPDATER

Usage: node scripts/update-log.js [type] [title] [description]

Types:
  problem-solved  - Log a solved problem with solution
  blocker        - Log an active blocker preventing progress  
  decision       - Log an important architectural decision
  change         - Log a completed change or update

Examples:
  node scripts/update-log.js problem-solved "Frontend Build" "Fixed Fabric.js imports"
  node scripts/update-log.js blocker "Payment API" "Stripe integration failing"
  node scripts/update-log.js decision "Mobile First" "Prioritizing mobile conversion"
  node scripts/update-log.js change "Documentation" "Updated all docs to business focus"
`);
  process.exit(1);
}

// Validate type
const validTypes = ['problem-solved', 'blocker', 'decision', 'change'];
if (!validTypes.includes(type)) {
  console.error(`❌ Invalid type: ${type}`);
  console.error(`Valid types: ${validTypes.join(', ')}`);
  process.exit(1);
}

// Update the log
updateLog(type, title, description);
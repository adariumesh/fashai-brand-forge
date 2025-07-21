#!/usr/bin/env node

/**
 * TypeScript 'any' Type Audit Script
 * Scans codebase for remaining 'any' type usages and provides fixes
 */

const fs = require('fs');
const path = require('path');

class TypeScriptAudit {
  constructor() {
    this.srcDir = path.join(__dirname, '../src');
    this.anyTypeIssues = [];
    this.totalFiles = 0;
    this.filesWithAny = 0;
  }

  async auditAllFiles() {
    console.log('🔍 TypeScript 'any' Type Audit Starting...');
    console.log('==========================================');
    
    this.scanDirectory(this.srcDir);
    
    this.generateReport();
    this.generateFixingSuggestions();
    
    return {
      totalIssues: this.anyTypeIssues.length,
      filesWithIssues: this.filesWithAny,
      totalFiles: this.totalFiles,
      meetsPhase1Standard: this.anyTypeIssues.length === 0
    };
  }

  scanDirectory(dir) {
    const files = fs.readdirSync(dir);
    
    for (const file of files) {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      
      if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
        this.scanDirectory(filePath);
      } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
        this.totalFiles++;
        this.scanFile(filePath);
      }
    }
  }

  scanFile(filePath) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.split('\n');
      
      let hasAnyType = false;
      
      lines.forEach((line, index) => {
        // Look for ': any' patterns
        const anyTypePattern = /:\s*any\b/g;
        const matches = line.match(anyTypePattern);
        
        if (matches) {
          hasAnyType = true;
          
          matches.forEach(match => {
            this.anyTypeIssues.push({
              file: path.relative(path.join(__dirname, '..'), filePath),
              line: index + 1,
              content: line.trim(),
              issue: match,
              suggestion: this.getSuggestionForLine(line, match)
            });
          });
        }
      });
      
      if (hasAnyType) {
        this.filesWithAny++;
      }
      
    } catch (error) {
      console.warn(`⚠️ Could not scan ${filePath}: ${error.message}`);
    }
  }

  getSuggestionForLine(line, match) {
    // Provide specific suggestions based on context
    if (line.includes('event') || line.includes('Event')) {
      return 'Use specific event type (e.g., MouseEvent, KeyboardEvent, React.ChangeEvent)';
    }
    
    if (line.includes('error') || line.includes('Error')) {
      return 'Use Error or specific error type';
    }
    
    if (line.includes('props')) {
      return 'Define proper props interface';
    }
    
    if (line.includes('data') || line.includes('response')) {
      return 'Use Record<string, unknown> or define specific interface';
    }
    
    if (line.includes('fabric') || line.includes('canvas')) {
      return 'Use Fabric.js types (e.g., fabric.IEvent, fabric.Object)';
    }
    
    return 'Replace with specific type or Record<string, unknown>';
  }

  generateReport() {
    console.log('\n📊 TYPESCRIPT AUDIT REPORT');
    console.log('===========================');
    console.log(`Total Files Scanned: ${this.totalFiles}`);
    console.log(`Files with 'any' types: ${this.filesWithAny}`);
    console.log(`Total 'any' type issues: ${this.anyTypeIssues.length}`);
    console.log(`Phase 1 Compliance: ${this.anyTypeIssues.length === 0 ? '✅ PASSES' : '❌ FAILS'}`);
    
    if (this.anyTypeIssues.length > 0) {
      console.log('\n🚨 ISSUES FOUND:');
      console.log('================');
      
      // Group by file
      const issuesByFile = this.anyTypeIssues.reduce((acc, issue) => {
        if (!acc[issue.file]) {
          acc[issue.file] = [];
        }
        acc[issue.file].push(issue);
        return acc;
      }, {});
      
      Object.entries(issuesByFile).forEach(([file, issues]) => {
        console.log(`\n📄 ${file}:`);
        issues.forEach(issue => {
          console.log(`  Line ${issue.line}: ${issue.content}`);
          console.log(`    → ${issue.suggestion}`);
        });
      });
      
      console.log('\n🛠️ IMMEDIATE ACTIONS REQUIRED:');
      console.log('==============================');
      console.log('1. Fix all 'any' types listed above');
      console.log('2. Use proper TypeScript types');
      console.log('3. Enable strict mode compliance');
      console.log('4. Re-run this audit to verify fixes');
      
    } else {
      console.log('\n🎉 NO ISSUES FOUND!');
      console.log('===================');
      console.log('✅ All files use proper TypeScript types');
      console.log('✅ Ready for Phase 1 strict mode requirement');
    }
  }

  generateFixingSuggestions() {
    if (this.anyTypeIssues.length === 0) return;
    
    console.log('\n🔧 COMMON FIXING PATTERNS:');
    console.log('==========================');
    
    const commonPatterns = [
      {
        pattern: 'Event handlers',
        wrong: 'const handleClick = (e: any) => {}',
        correct: 'const handleClick = (e: React.MouseEvent) => {}'
      },
      {
        pattern: 'Fabric.js events',
        wrong: 'canvas.on("path:created", (e: any) => {})',
        correct: 'canvas.on("path:created", (e: { path: fabric.Path }) => {})'
      },
      {
        pattern: 'API responses',
        wrong: 'const response: any = await fetch(...)',
        correct: 'const response: ApiResponse = await fetch(...)'
      },
      {
        pattern: 'Error handling',
        wrong: 'catch (error: any)',
        correct: 'catch (error: Error)'
      },
      {
        pattern: 'Props typing',
        wrong: 'constructor(props: any)',
        correct: 'constructor(props: ComponentProps)'
      }
    ];
    
    commonPatterns.forEach(({ pattern, wrong, correct }) => {
      console.log(`\n${pattern}:`);
      console.log(`  ❌ ${wrong}`);
      console.log(`  ✅ ${correct}`);
    });
    
    // Save detailed report
    const reportPath = path.join(__dirname, '../typescript-audit-report.json');
    fs.writeFileSync(reportPath, JSON.stringify({
      timestamp: new Date().toISOString(),
      summary: {
        totalFiles: this.totalFiles,
        filesWithAny: this.filesWithAny,
        totalIssues: this.anyTypeIssues.length,
        phase1Compliant: this.anyTypeIssues.length === 0
      },
      issues: this.anyTypeIssues
    }, null, 2));
    
    console.log(`\n📄 Detailed report saved: ${reportPath}`);
  }
}

// Run if called directly
if (require.main === module) {
  const audit = new TypeScriptAudit();
  audit.auditAllFiles()
    .then(result => {
      console.log(`\n✅ TypeScript audit complete: ${result.totalIssues} issues found`);
      process.exit(result.meetsPhase1Standard ? 0 : 1);
    })
    .catch(error => {
      console.error('❌ TypeScript audit failed:', error.message);
      process.exit(1);
    });
}

module.exports = TypeScriptAudit;
// PHASE 1: Core Workflow Validator
// Validates that Phase 1 requirements are met according to CLAUDE.md

export interface Phase1Metrics {
  ideaToDesignTime: number; // milliseconds
  aiGenerationTime: number; // milliseconds  
  canvasLoadTime: number; // milliseconds
  exportTime: number; // milliseconds
  totalWorkflowTime: number; // milliseconds
  success: boolean;
  errors: string[];
}

export interface Phase1Requirements {
  maxIdeaToDesignTime: number; // 3 minutes = 180000ms
  maxAiGenerationTime: number; // 30 seconds = 30000ms
  maxCanvasLoadTime: number; // 2 seconds = 2000ms
  maxExportTime: number; // 10 seconds = 10000ms
  targetCompletionRate: number; // 90%
}

const PHASE1_REQUIREMENTS: Phase1Requirements = {
  maxIdeaToDesignTime: 180000, // 3 minutes
  maxAiGenerationTime: 30000,  // 30 seconds  
  maxCanvasLoadTime: 2000,     // 2 seconds
  maxExportTime: 10000,        // 10 seconds
  targetCompletionRate: 90     // 90%
};

export class Phase1WorkflowValidator {
  private startTime: number = 0;
  private checkpoints: { [key: string]: number } = {};
  private errors: string[] = [];

  /**
   * Start timing the Phase 1 workflow
   */
  startWorkflow(): void {
    this.startTime = Date.now();
    this.checkpoints = {};
    this.errors = [];
    console.log('📊 Phase 1 Workflow validation started');
  }

  /**
   * Record a checkpoint in the workflow
   */
  checkpoint(name: string): void {
    const now = Date.now();
    this.checkpoints[name] = now;
    const elapsed = now - this.startTime;
    console.log(`⏱️ Phase 1 Checkpoint [${name}]: ${elapsed}ms`);
  }

  /**
   * Record an error during the workflow
   */
  recordError(error: string): void {
    this.errors.push(error);
    console.error(`❌ Phase 1 Error: ${error}`);
  }

  /**
   * Complete workflow validation and return metrics
   */
  completeWorkflow(): Phase1Metrics {
    const endTime = Date.now();
    
    const metrics: Phase1Metrics = {
      ideaToDesignTime: this.checkpoints.designComplete ? 
        this.checkpoints.designComplete - this.startTime : 0,
      aiGenerationTime: this.checkpoints.aiComplete && this.checkpoints.aiStart ? 
        this.checkpoints.aiComplete - this.checkpoints.aiStart : 0,
      canvasLoadTime: this.checkpoints.canvasLoaded ? 
        this.checkpoints.canvasLoaded - this.startTime : 0,
      exportTime: this.checkpoints.exportComplete && this.checkpoints.exportStart ? 
        this.checkpoints.exportComplete - this.checkpoints.exportStart : 0,
      totalWorkflowTime: endTime - this.startTime,
      success: this.errors.length === 0,
      errors: [...this.errors]
    };

    this.validateMetrics(metrics);
    this.logResults(metrics);
    
    return metrics;
  }

  /**
   * Validate metrics against Phase 1 requirements
   */
  private validateMetrics(metrics: Phase1Metrics): void {
    // Check idea to design time (3 minutes max)
    if (metrics.ideaToDesignTime > PHASE1_REQUIREMENTS.maxIdeaToDesignTime) {
      this.recordError(`Idea-to-design time ${metrics.ideaToDesignTime}ms exceeds 3-minute requirement`);
    }

    // Check AI generation time (30 seconds max)
    if (metrics.aiGenerationTime > PHASE1_REQUIREMENTS.maxAiGenerationTime) {
      this.recordError(`AI generation time ${metrics.aiGenerationTime}ms exceeds 30-second requirement`);
    }

    // Check canvas load time (2 seconds max)
    if (metrics.canvasLoadTime > PHASE1_REQUIREMENTS.maxCanvasLoadTime) {
      this.recordError(`Canvas load time ${metrics.canvasLoadTime}ms exceeds 2-second requirement`);
    }

    // Check export time (10 seconds max)
    if (metrics.exportTime > PHASE1_REQUIREMENTS.maxExportTime) {
      this.recordError(`Export time ${metrics.exportTime}ms exceeds 10-second requirement`);
    }
  }

  /**
   * Log validation results
   */
  private logResults(metrics: Phase1Metrics): void {
    const passed = metrics.errors.length === 0;
    
    console.log(`\n🎯 Phase 1 Workflow Validation Results:`);
    console.log(`⏱️ Total Time: ${metrics.totalWorkflowTime}ms (${(metrics.totalWorkflowTime / 1000).toFixed(1)}s)`);
    console.log(`🎨 Idea → Design: ${metrics.ideaToDesignTime}ms (Max: ${PHASE1_REQUIREMENTS.maxIdeaToDesignTime}ms)`);
    console.log(`🤖 AI Generation: ${metrics.aiGenerationTime}ms (Max: ${PHASE1_REQUIREMENTS.maxAiGenerationTime}ms)`);
    console.log(`🎨 Canvas Load: ${metrics.canvasLoadTime}ms (Max: ${PHASE1_REQUIREMENTS.maxCanvasLoadTime}ms)`);
    console.log(`📤 Export: ${metrics.exportTime}ms (Max: ${PHASE1_REQUIREMENTS.maxExportTime}ms)`);
    console.log(`${passed ? '✅' : '❌'} Status: ${passed ? 'PASSED' : 'FAILED'}`);
    
    if (metrics.errors.length > 0) {
      console.log(`\n❌ Issues Found:`);
      metrics.errors.forEach(error => console.log(`   • ${error}`));
    }

    if (passed) {
      console.log(`\n🎉 Phase 1 workflow meets all CLAUDE.md requirements!`);
    } else {
      console.log(`\n⚠️ Phase 1 workflow needs optimization before launch`);
    }
  }

  /**
   * Static method to create a new validator instance
   */
  static create(): Phase1WorkflowValidator {
    return new Phase1WorkflowValidator();
  }

  /**
   * Get Phase 1 requirements for reference
   */
  static getRequirements(): Phase1Requirements {
    return { ...PHASE1_REQUIREMENTS };
  }
}

// Usage example:
// const validator = Phase1WorkflowValidator.create();
// validator.startWorkflow();
// validator.checkpoint('promptSubmitted');
// validator.checkpoint('aiStart');
// validator.checkpoint('aiComplete');
// validator.checkpoint('canvasLoaded');
// validator.checkpoint('designComplete');
// validator.checkpoint('exportStart');
// validator.checkpoint('exportComplete');
// const results = validator.completeWorkflow();
/**
 * User Persona Testing Framework
 * Tests different user types and their specific needs
 */

export interface UserPersona {
  name: string
  description: string
  goals: string[]
  frustrations: string[]
  techSkill: 'low' | 'medium' | 'high'
  devicePreference: 'mobile' | 'desktop' | 'both'
  primaryUseCase: string
}

export interface PersonaTestResult {
  persona: string
  overallScore: number
  taskCompletionRate: number
  averageTaskTime: number
  issues: PersonaIssue[]
  recommendations: string[]
}

export interface PersonaIssue {
  task: string
  severity: 'minor' | 'moderate' | 'major' | 'blocker'
  description: string
  userImpact: string
  solution: string
}

export class PersonaTester {
  private personas: UserPersona[] = [
    {
      name: 'Casual Creator',
      description: 'Occasional user who creates simple designs for personal use',
      goals: ['Create simple designs quickly', 'Easy to use tools', 'Affordable pricing'],
      frustrations: ['Complex interfaces', 'Too many options', 'Technical jargon'],
      techSkill: 'low',
      devicePreference: 'mobile',
      primaryUseCase: 'Personal gifts and simple designs'
    },
    {
      name: 'Professional Designer',
      description: 'Experienced designer using advanced tools for client work',
      goals: ['Advanced editing capabilities', 'High-quality output', 'Collaboration features'],
      frustrations: ['Limited tools', 'Poor quality exports', 'No version control'],
      techSkill: 'high',
      devicePreference: 'desktop',
      primaryUseCase: 'Client projects and professional designs'
    },
    {
      name: 'Mobile-First User',
      description: 'User who primarily uses mobile devices for all activities',
      goals: ['Touch-friendly interface', 'Fast mobile performance', 'Offline capabilities'],
      frustrations: ['Small buttons', 'Slow loading', 'Desktop-only features'],
      techSkill: 'medium',
      devicePreference: 'mobile',
      primaryUseCase: 'On-the-go design creation and editing'
    },
    {
      name: 'Business Entrepreneur',
      description: 'Small business owner creating branded merchandise',
      goals: ['Brand consistency', 'Bulk ordering', 'Professional quality'],
      frustrations: ['Inconsistent branding', 'Complex ordering', 'Poor customer support'],
      techSkill: 'medium',
      devicePreference: 'both',
      primaryUseCase: 'Business merchandise and marketing materials'
    }
  ]

  async testAllPersonas(): Promise<PersonaTestResult[]> {
    const results: PersonaTestResult[] = []
    
    for (const persona of this.personas) {
      console.log(`🎭 Testing persona: ${persona.name}`)
      const result = await this.testPersona(persona)
      results.push(result)
    }
    
    return results
  }

  private async testPersona(persona: UserPersona): Promise<PersonaTestResult> {
    const issues: PersonaIssue[] = []
    const taskTimes: number[] = []
    let completedTasks = 0
    
    // Test tasks based on persona type
    const tasks = this.getTasksForPersona(persona)
    
    for (const task of tasks) {
      const startTime = performance.now()
      try {
        const taskResult = await this.executeTask(task, persona)
        const duration = performance.now() - startTime
        taskTimes.push(duration)
        
        if (taskResult.completed) {
          completedTasks++
        }
        
        issues.push(...taskResult.issues)
      } catch (error) {
        issues.push({
          task: task.name,
          severity: 'blocker',
          description: `Task failed: ${(error as Error).message}`,
          userImpact: 'Cannot complete essential workflow',
          solution: 'Debug and fix task execution'
        })
      }
    }
    
    const taskCompletionRate = (completedTasks / tasks.length) * 100
    const averageTaskTime = taskTimes.length > 0 ? 
      taskTimes.reduce((a, b) => a + b, 0) / taskTimes.length : 0
    
    const overallScore = this.calculatePersonaScore(issues, taskCompletionRate, averageTaskTime)
    const recommendations = this.generatePersonaRecommendations(persona, issues)
    
    return {
      persona: persona.name,
      overallScore,
      taskCompletionRate,
      averageTaskTime,
      issues,
      recommendations
    }
  }

  private getTasksForPersona(persona: UserPersona): Task[] {
    const baseTasks = [
      { name: 'Account Creation', required: true },
      { name: 'Design Creation', required: true },
      { name: 'Design Saving', required: true }
    ]

    switch (persona.name) {
      case 'Casual Creator':
        return [
          ...baseTasks,
          { name: 'Template Selection', required: true },
          { name: 'Simple Text Addition', required: true },
          { name: 'One-Click Purchase', required: true }
        ]
      
      case 'Professional Designer':
        return [
          ...baseTasks,
          { name: 'Advanced Canvas Tools', required: true },
          { name: 'Layer Management', required: true },
          { name: 'Vector Editing', required: true },
          { name: 'Collaboration Features', required: true },
          { name: 'High-Quality Export', required: true }
        ]
      
      case 'Mobile-First User':
        return [
          ...baseTasks,
          { name: 'Touch Navigation', required: true },
          { name: 'Mobile Canvas Editing', required: true },
          { name: 'Mobile Checkout', required: true },
          { name: 'Offline Access', required: false }
        ]
      
      case 'Business Entrepreneur':
        return [
          ...baseTasks,
          { name: 'Brand Asset Upload', required: true },
          { name: 'Bulk Ordering', required: true },
          { name: 'Team Collaboration', required: false },
          { name: 'Analytics Dashboard', required: true }
        ]
      
      default:
        return baseTasks
    }
  }

  private async executeTask(task: Task, persona: UserPersona): Promise<TaskResult> {
    const issues: PersonaIssue[] = []
    let completed = false

    switch (task.name) {
      case 'Account Creation':
        completed = await this.testAccountCreation(persona, issues)
        break
      
      case 'Design Creation':
        completed = await this.testDesignCreation(persona, issues)
        break
      
      case 'Template Selection':
        completed = await this.testTemplateSelection(persona, issues)
        break
      
      case 'Simple Text Addition':
        completed = await this.testSimpleTextAddition(persona, issues)
        break
      
      case 'Advanced Canvas Tools':
        completed = await this.testAdvancedCanvasTools(persona, issues)
        break
      
      case 'Touch Navigation':
        completed = await this.testTouchNavigation(persona, issues)
        break
      
      case 'Mobile Canvas Editing':
        completed = await this.testMobileCanvasEditing(persona, issues)
        break
      
      case 'Brand Asset Upload':
        completed = await this.testBrandAssetUpload(persona, issues)
        break
      
      default:
        // Generic task testing
        completed = await this.testGenericTask(task.name, persona, issues)
    }

    return { completed, issues }
  }

  private async testAccountCreation(persona: UserPersona, issues: PersonaIssue[]): Promise<boolean> {
    const signupForm = document.querySelector('[data-testid="signup-form"]')
    
    if (!signupForm) {
      issues.push({
        task: 'Account Creation',
        severity: 'blocker',
        description: 'Signup form not accessible',
        userImpact: `${persona.name} cannot create account`,
        solution: 'Ensure signup form is available and accessible'
      })
      return false
    }

    // Check if appropriate for persona's tech skill
    if (persona.techSkill === 'low') {
      const complexFields = signupForm.querySelectorAll('input[type="url"], select[multiple]')
      if (complexFields.length > 0) {
        issues.push({
          task: 'Account Creation',
          severity: 'moderate',
          description: 'Signup form too complex for casual users',
          userImpact: 'May overwhelm users with low technical skills',
          solution: 'Simplify signup process with fewer optional fields'
        })
      }
    }

    // Check mobile optimization for mobile-first users
    if (persona.devicePreference === 'mobile') {
      const isMobileOptimized = signupForm.closest('.mobile-optimized') !== null
      if (!isMobileOptimized) {
        issues.push({
          task: 'Account Creation',
          severity: 'major',
          description: 'Signup form not optimized for mobile',
          userImpact: 'Difficult to use on mobile devices',
          solution: 'Add mobile-responsive styling and touch-friendly inputs'
        })
      }
    }

    return true
  }

  private async testDesignCreation(persona: UserPersona, issues: PersonaIssue[]): Promise<boolean> {
    const designInterface = document.querySelector('[data-testid="design-interface"]')
    
    if (!designInterface) {
      issues.push({
        task: 'Design Creation',
        severity: 'blocker',
        description: 'Design interface not found',
        userImpact: 'Cannot create designs',
        solution: 'Ensure design interface is properly loaded'
      })
      return false
    }

    // Check complexity for casual creators
    if (persona.name === 'Casual Creator') {
      const advancedTools = designInterface.querySelectorAll('[data-testid*="advanced"], [data-testid*="vector"]')
      if (advancedTools.length > 5) {
        issues.push({
          task: 'Design Creation',
          severity: 'moderate',
          description: 'Too many advanced tools visible for casual users',
          userImpact: 'Interface appears overwhelming and complex',
          solution: 'Hide advanced tools behind "Advanced" section or toggle'
        })
      }
    }

    // Check professional features for professional designers
    if (persona.name === 'Professional Designer') {
      const vectorTools = designInterface.querySelector('[data-testid="vector-tools"]')
      const layerPanel = designInterface.querySelector('[data-testid="layers-panel"]')
      
      if (!vectorTools || !layerPanel) {
        issues.push({
          task: 'Design Creation',
          severity: 'major',
          description: 'Professional tools missing from interface',
          userImpact: 'Cannot perform professional-level design work',
          solution: 'Add vector tools and layer management panel'
        })
      }
    }

    return true
  }

  private async testTemplateSelection(persona: UserPersona, issues: PersonaIssue[]): Promise<boolean> {
    const templateGallery = document.querySelector('[data-testid="template-gallery"]')
    
    if (!templateGallery) {
      issues.push({
        task: 'Template Selection',
        severity: 'major',
        description: 'Template gallery not available',
        userImpact: 'Casual creators cannot use pre-made templates',
        solution: 'Add template gallery with easy access'
      })
      return false
    }

    // Check template categories for casual users
    const simpleTemplates = templateGallery.querySelectorAll('[data-category="simple"], [data-category="beginner"]')
    if (simpleTemplates.length === 0) {
      issues.push({
        task: 'Template Selection',
        severity: 'moderate',
        description: 'No beginner-friendly templates available',
        userImpact: 'Casual creators may struggle with complex templates',
        solution: 'Add simple, easy-to-customize templates'
      })
    }

    return true
  }

  private async testSimpleTextAddition(persona: UserPersona, issues: PersonaIssue[]): Promise<boolean> {
    const textTool = document.querySelector('[data-testid="text-tool"]')
    
    if (!textTool) {
      issues.push({
        task: 'Simple Text Addition',
        severity: 'major',
        description: 'Text tool not easily accessible',
        userImpact: 'Cannot add text to designs',
        solution: 'Make text tool prominently available'
      })
      return false
    }

    // Check if text tool is prominently placed for casual users
    const toolbar = textTool.closest('[data-testid="main-toolbar"]')
    if (!toolbar) {
      issues.push({
        task: 'Simple Text Addition',
        severity: 'moderate',
        description: 'Text tool not in main toolbar',
        userImpact: 'Casual users may not find text functionality',
        solution: 'Move text tool to main toolbar for easy access'
      })
    }

    return true
  }

  private async testAdvancedCanvasTools(persona: UserPersona, issues: PersonaIssue[]): Promise<boolean> {
    const vectorTools = document.querySelector('[data-testid="vector-tools"]')
    const pathEditor = document.querySelector('[data-testid="path-editor"]')
    const bezierTool = document.querySelector('[data-testid="bezier-tool"]')
    
    const missingTools = []
    if (!vectorTools) missingTools.push('Vector Tools')
    if (!pathEditor) missingTools.push('Path Editor')
    if (!bezierTool) missingTools.push('Bezier Tool')
    
    if (missingTools.length > 0) {
      issues.push({
        task: 'Advanced Canvas Tools',
        severity: 'major',
        description: `Missing professional tools: ${missingTools.join(', ')}`,
        userImpact: 'Professional designers cannot perform advanced editing',
        solution: 'Implement missing professional design tools'
      })
      return false
    }

    return true
  }

  private async testTouchNavigation(persona: UserPersona, issues: PersonaIssue[]): Promise<boolean> {
    // Simulate mobile viewport
    if (window.innerWidth > 768) {
      issues.push({
        task: 'Touch Navigation',
        severity: 'minor',
        description: 'Testing on desktop viewport instead of mobile',
        userImpact: 'May not accurately reflect mobile experience',
        solution: 'Test on actual mobile device or mobile viewport'
      })
    }

    // Check touch targets
    const interactiveElements = document.querySelectorAll('button, a, input, [role="button"]')
    let smallTargets = 0
    
    interactiveElements.forEach(element => {
      const rect = element.getBoundingClientRect()
      if (rect.width < 44 || rect.height < 44) {
        smallTargets++
      }
    })

    if (smallTargets > 0) {
      issues.push({
        task: 'Touch Navigation',
        severity: 'moderate',
        description: `${smallTargets} touch targets below 44px minimum`,
        userImpact: 'Difficult to tap accurately on mobile',
        solution: 'Increase touch target sizes to at least 44x44px'
      })
    }

    return true
  }

  private async testMobileCanvasEditing(persona: UserPersona, issues: PersonaIssue[]): Promise<boolean> {
    const canvas = document.querySelector('[data-testid="mobile-canvas"]') as HTMLCanvasElement
    
    if (!canvas) {
      issues.push({
        task: 'Mobile Canvas Editing',
        severity: 'major',
        description: 'Mobile canvas not found',
        userImpact: 'Cannot edit designs on mobile',
        solution: 'Implement mobile-optimized canvas component'
      })
      return false
    }

    // Check touch event support
    const hasTouch = 'ontouchstart' in window
    if (!hasTouch) {
      issues.push({
        task: 'Mobile Canvas Editing',
        severity: 'minor',
        description: 'Touch events not available in test environment',
        userImpact: 'Cannot test actual touch interactions',
        solution: 'Test on real mobile device'
      })
    }

    return true
  }

  private async testBrandAssetUpload(persona: UserPersona, issues: PersonaIssue[]): Promise<boolean> {
    const uploadArea = document.querySelector('[data-testid="brand-upload"]')
    
    if (!uploadArea) {
      issues.push({
        task: 'Brand Asset Upload',
        severity: 'major',
        description: 'Brand asset upload not available',
        userImpact: 'Business users cannot upload brand assets',
        solution: 'Add brand asset upload functionality'
      })
      return false
    }

    // Check bulk upload for business users
    const bulkUpload = uploadArea.querySelector('[data-testid="bulk-upload"]')
    if (!bulkUpload) {
      issues.push({
        task: 'Brand Asset Upload',
        severity: 'moderate',
        description: 'Bulk upload not available',
        userImpact: 'Business users must upload files one by one',
        solution: 'Add bulk upload capability for efficiency'
      })
    }

    return true
  }

  private async testGenericTask(taskName: string, persona: UserPersona, issues: PersonaIssue[]): Promise<boolean> {
    // Generic task testing - check if basic elements exist
    const taskElement = document.querySelector(`[data-testid="${taskName.toLowerCase().replace(/\s+/g, '-')}"]`)
    
    if (!taskElement) {
      issues.push({
        task: taskName,
        severity: 'moderate',
        description: `${taskName} functionality not found`,
        userImpact: `${persona.name} cannot complete ${taskName}`,
        solution: `Implement ${taskName} feature with proper data-testid`
      })
      return false
    }

    return true
  }

  private calculatePersonaScore(issues: PersonaIssue[], completionRate: number, avgTime: number): number {
    let score = 100
    
    // Deduct points for issues
    issues.forEach(issue => {
      switch (issue.severity) {
        case 'blocker': score -= 25; break
        case 'major': score -= 15; break
        case 'moderate': score -= 10; break
        case 'minor': score -= 5; break
      }
    })
    
    // Factor in completion rate
    score *= (completionRate / 100)
    
    // Penalize slow performance (over 30 seconds average)
    if (avgTime > 30000) {
      score *= 0.8
    }
    
    return Math.max(0, Math.round(score))
  }

  private generatePersonaRecommendations(persona: UserPersona, issues: PersonaIssue[]): string[] {
    const recommendations: string[] = []
    
    if (persona.techSkill === 'low' && issues.some(i => i.description.includes('complex'))) {
      recommendations.push('Simplify interface for users with low technical skills')
    }
    
    if (persona.devicePreference === 'mobile' && issues.some(i => i.description.includes('mobile'))) {
      recommendations.push('Improve mobile experience with touch-friendly design')
    }
    
    if (persona.name === 'Professional Designer' && issues.some(i => i.description.includes('professional'))) {
      recommendations.push('Add more advanced tools for professional users')
    }
    
    if (issues.some(i => i.severity === 'blocker')) {
      recommendations.push('Fix critical blocking issues immediately')
    }
    
    return recommendations
  }
}

interface Task {
  name: string
  required: boolean
}

interface TaskResult {
  completed: boolean
  issues: PersonaIssue[]
}
import React from 'react';
import { NavigateFunction } from 'react-router-dom';

// Define the complete user journey flow
export type FlowStep = 
  | 'landing'           // Index page - initial entry
  | 'design-brief'      // Design page - creative brief
  | 'design-canvas'     // Design page - visual canvas
  | 'design-refine'     // Design page - refine step
  | 'catalog'           // Catalog page - product selection
  | 'placement'         // Place page - mockup generation
  | 'checkout'          // Checkout flow
  | 'confirmation';     // Order confirmation

export type FlowContext = {
  designId?: string;
  assetUrl?: string;
  prompt?: string;
  enhancedPrompt?: string;
  selectedProduct?: Record<string, unknown>;
  mockupUrl?: string;
  userId?: string;
  sessionId?: string;
  metadata?: Record<string, unknown>;
};

export interface NavigationState {
  currentStep: FlowStep;
  previousStep?: FlowStep;
  context: FlowContext;
  completedSteps: FlowStep[];
  canGoBack: boolean;
  canGoNext: boolean;
  progress: number; // 0-100
}

export interface StepDefinition {
  id: FlowStep;
  title: string;
  description: string;
  path: string;
  requiredContext: (keyof FlowContext)[];
  allowedPreviousSteps: FlowStep[];
  allowedNextSteps: FlowStep[];
  estimatedTime: number; // in seconds
  isOptional?: boolean;
}

// Define the complete flow configuration
export const FLOW_STEPS: Record<FlowStep, StepDefinition> = {
  'landing': {
    id: 'landing',
    title: 'Welcome',
    description: 'Explore AI-powered custom designs',
    path: '/',
    requiredContext: [],
    allowedPreviousSteps: [],
    allowedNextSteps: ['design-brief', 'design-canvas', 'catalog'],
    estimatedTime: 10
  },
  'design-brief': {
    id: 'design-brief',
    title: 'AI Creative Brief',
    description: 'Describe your vision for AI design generation',
    path: '/design',
    requiredContext: [],
    allowedPreviousSteps: ['landing', 'design-refine'],
    allowedNextSteps: ['design-refine', 'catalog'],
    estimatedTime: 60
  },
  'design-canvas': {
    id: 'design-canvas',
    title: 'Visual Canvas',
    description: 'Create designs with drag-and-drop tools',
    path: '/design',
    requiredContext: [],
    allowedPreviousSteps: ['landing', 'design-brief'],
    allowedNextSteps: ['catalog', 'placement'],
    estimatedTime: 180
  },
  'design-refine': {
    id: 'design-refine',
    title: 'Refine Design',
    description: 'Perfect your AI-generated design',
    path: '/design',
    requiredContext: ['assetUrl'],
    allowedPreviousSteps: ['design-brief'],
    allowedNextSteps: ['catalog', 'design-brief'],
    estimatedTime: 30
  },
  'catalog': {
    id: 'catalog',
    title: 'Select Product',
    description: 'Choose the perfect product for your design',
    path: '/catalog',
    requiredContext: ['assetUrl'],
    allowedPreviousSteps: ['design-brief', 'design-canvas', 'design-refine', 'landing'],
    allowedNextSteps: ['placement'],
    estimatedTime: 45
  },
  'placement': {
    id: 'placement',
    title: 'Preview & Place',
    description: 'See your design on the product',
    path: '/place',
    requiredContext: ['assetUrl', 'selectedProduct'],
    allowedPreviousSteps: ['catalog', 'design-canvas'],
    allowedNextSteps: ['checkout'],
    estimatedTime: 30
  },
  'checkout': {
    id: 'checkout',
    title: 'Checkout',
    description: 'Complete your purchase',
    path: '/checkout',
    requiredContext: ['assetUrl', 'selectedProduct', 'mockupUrl'],
    allowedPreviousSteps: ['placement'],
    allowedNextSteps: ['confirmation'],
    estimatedTime: 90
  },
  'confirmation': {
    id: 'confirmation',
    title: 'Order Complete',
    description: 'Your order has been placed successfully',
    path: '/order-confirmation',
    requiredContext: ['selectedProduct'],
    allowedPreviousSteps: ['checkout'],
    allowedNextSteps: ['landing'],
    estimatedTime: 10
  }
};

export class NavigationFlowManager {
  private static instance: NavigationFlowManager;
  private state: NavigationState;
  private navigate: NavigateFunction | null = null;
  private listeners: Array<(state: NavigationState) => void> = [];

  constructor() {
    this.state = {
      currentStep: 'landing',
      context: {},
      completedSteps: [],
      canGoBack: false,
      canGoNext: false,
      progress: 0
    };
  }

  static getInstance(): NavigationFlowManager {
    if (!NavigationFlowManager.instance) {
      NavigationFlowManager.instance = new NavigationFlowManager();
    }
    return NavigationFlowManager.instance;
  }

  // Initialize with React Router navigate function
  initialize(navigate: NavigateFunction): void {
    this.navigate = navigate;
    this.loadStateFromStorage();
  }

  // Subscribe to state changes
  subscribe(listener: (state: NavigationState) => void): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  // Get current state
  getState(): NavigationState {
    return { ...this.state };
  }

  // Update context data
  updateContext(newContext: Partial<FlowContext>): void {
    this.state.context = { ...this.state.context, ...newContext };
    this.updateNavigationState();
    this.saveStateToStorage();
    this.notifyListeners();
  }

  // Navigate to a specific step
  navigateToStep(
    targetStep: FlowStep, 
    additionalContext: Partial<FlowContext> = {},
    options: { skipValidation?: boolean; replace?: boolean } = {}
  ): boolean {
    const { skipValidation = false, replace = false } = options;

    // Update context first
    if (Object.keys(additionalContext).length > 0) {
      this.updateContext(additionalContext);
    }

    // Validation
    if (!skipValidation && !this.canNavigateToStep(targetStep)) {
      console.warn(`Cannot navigate to ${targetStep} from ${this.state.currentStep}`);
      return false;
    }

    // Update state
    const previousStep = this.state.currentStep;
    this.state.previousStep = previousStep;
    this.state.currentStep = targetStep;

    // Mark previous step as completed if moving forward
    if (!this.state.completedSteps.includes(previousStep)) {
      this.state.completedSteps.push(previousStep);
    }

    this.updateNavigationState();
    this.saveStateToStorage();

    // Perform actual navigation
    if (this.navigate) {
      const stepConfig = FLOW_STEPS[targetStep];
      const navigationState = this.prepareNavigationState(targetStep);
      
      if (replace) {
        this.navigate(stepConfig.path, { state: navigationState, replace: true });
      } else {
        this.navigate(stepConfig.path, { state: navigationState });
      }
    }

    this.notifyListeners();
    return true;
  }

  // Smart navigation based on context
  navigateNext(): boolean {
    const nextStep = this.determineNextStep();
    if (!nextStep) {
      console.warn('No valid next step available');
      return false;
    }
    return this.navigateToStep(nextStep);
  }

  // Navigate back
  navigateBack(): boolean {
    if (!this.state.canGoBack || !this.state.previousStep) {
      console.warn('Cannot navigate back');
      return false;
    }
    return this.navigateToStep(this.state.previousStep, {}, { skipValidation: true });
  }

  // Get navigation suggestions based on current context
  getNavigationSuggestions(): Array<{
    step: FlowStep;
    title: string;
    description: string;
    canNavigate: boolean;
    reason?: string;
  }> {
    const currentStepConfig = FLOW_STEPS[this.state.currentStep];
    
    return currentStepConfig.allowedNextSteps.map(step => {
      const stepConfig = FLOW_STEPS[step];
      const canNavigate = this.canNavigateToStep(step);
      
      return {
        step,
        title: stepConfig.title,
        description: stepConfig.description,
        canNavigate,
        reason: canNavigate ? undefined : this.getNavigationBlockReason(step)
      };
    });
  }

  // Get flow progress information
  getFlowProgress(): {
    currentStep: string;
    completedSteps: string[];
    totalSteps: number;
    progressPercentage: number;
    estimatedTimeRemaining: number;
  } {
    const totalSteps = Object.keys(FLOW_STEPS).length;
    const completedCount = this.state.completedSteps.length;
    const progressPercentage = Math.round((completedCount / totalSteps) * 100);
    
    // Calculate estimated time remaining
    const remainingSteps = Object.values(FLOW_STEPS).filter(
      step => !this.state.completedSteps.includes(step.id) && step.id !== this.state.currentStep
    );
    const estimatedTimeRemaining = remainingSteps.reduce((total, step) => total + step.estimatedTime, 0);

    return {
      currentStep: FLOW_STEPS[this.state.currentStep].title,
      completedSteps: this.state.completedSteps.map(step => FLOW_STEPS[step].title),
      totalSteps,
      progressPercentage,
      estimatedTimeRemaining
    };
  }

  // Reset flow state
  resetFlow(): void {
    this.state = {
      currentStep: 'landing',
      context: {},
      completedSteps: [],
      canGoBack: false,
      canGoNext: false,
      progress: 0
    };
    this.clearStoredState();
    this.notifyListeners();
  }

  // Private methods
  private canNavigateToStep(targetStep: FlowStep): boolean {
    const currentStepConfig = FLOW_STEPS[this.state.currentStep];
    const targetStepConfig = FLOW_STEPS[targetStep];

    // Check if navigation is allowed
    if (!currentStepConfig.allowedNextSteps.includes(targetStep) && 
        !targetStepConfig.allowedPreviousSteps.includes(this.state.currentStep)) {
      return false;
    }

    // Check required context
    return targetStepConfig.requiredContext.every(
      key => this.state.context[key] !== undefined
    );
  }

  private getNavigationBlockReason(targetStep: FlowStep): string {
    const targetStepConfig = FLOW_STEPS[targetStep];
    
    // Check required context
    const missingContext = targetStepConfig.requiredContext.filter(
      key => this.state.context[key] === undefined
    );
    
    if (missingContext.length > 0) {
      return `Missing required data: ${missingContext.join(', ')}`;
    }

    return 'Navigation not allowed from current step';
  }

  private determineNextStep(): FlowStep | null {
    const suggestions = this.getNavigationSuggestions();
    const validNext = suggestions.find(s => s.canNavigate);
    return validNext?.step || null;
  }

  private updateNavigationState(): void {
    const currentStepConfig = FLOW_STEPS[this.state.currentStep];
    
    // Update canGoBack
    this.state.canGoBack = !!this.state.previousStep;
    
    // Update canGoNext
    this.state.canGoNext = currentStepConfig.allowedNextSteps.some(
      step => this.canNavigateToStep(step)
    );

    // Update progress
    const totalSteps = Object.keys(FLOW_STEPS).length;
    const completedCount = this.state.completedSteps.length;
    this.state.progress = Math.round((completedCount / totalSteps) * 100);
  }

  private prepareNavigationState(targetStep: FlowStep): Record<string, unknown> {
    // Prepare the state object to pass to React Router
    const stepConfig = FLOW_STEPS[targetStep];
    const contextData: Record<string, unknown> = {};

    // Include relevant context data based on step requirements
    stepConfig.requiredContext.forEach(key => {
      if (this.state.context[key] !== undefined) {
        contextData[key] = this.state.context[key];
      }
    });

    // Add flow metadata
    contextData._flow = {
      step: targetStep,
      previousStep: this.state.previousStep,
      sessionId: this.state.context.sessionId || this.generateSessionId()
    };

    return contextData;
  }

  private generateSessionId(): string {
    return `flow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private saveStateToStorage(): void {
    try {
      const stateToSave = {
        ...this.state,
        timestamp: Date.now()
      };
      localStorage.setItem('navigation_flow_state', JSON.stringify(stateToSave));
    } catch (error) {
      console.warn('Failed to save navigation state:', error);
    }
  }

  private loadStateFromStorage(): void {
    try {
      const saved = localStorage.getItem('navigation_flow_state');
      if (saved) {
        const parsedState = JSON.parse(saved);
        
        // Check if state is not too old (1 hour)
        const isValid = parsedState.timestamp && 
          (Date.now() - parsedState.timestamp) < 3600000;
        
        if (isValid) {
          this.state = {
            ...parsedState,
            // Remove timestamp from actual state
            timestamp: undefined
          };
          this.updateNavigationState();
        }
      }
    } catch (error) {
      console.warn('Failed to load navigation state:', error);
    }
  }

  private clearStoredState(): void {
    try {
      localStorage.removeItem('navigation_flow_state');
    } catch (error) {
      console.warn('Failed to clear navigation state:', error);
    }
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener(this.getState());
      } catch (error) {
        console.error('Navigation listener error:', error);
      }
    });
  }
}

// Export singleton instance
export const navigationFlow = NavigationFlowManager.getInstance();

// React hook for using navigation flow
export const useNavigationFlow = () => {
  const [state, setState] = React.useState(navigationFlow.getState());

  React.useEffect(() => {
    const unsubscribe = navigationFlow.subscribe(setState);
    return unsubscribe;
  }, []);

  return {
    state,
    navigateToStep: navigationFlow.navigateToStep.bind(navigationFlow),
    navigateNext: navigationFlow.navigateNext.bind(navigationFlow),
    navigateBack: navigationFlow.navigateBack.bind(navigationFlow),
    updateContext: navigationFlow.updateContext.bind(navigationFlow),
    getProgress: navigationFlow.getFlowProgress.bind(navigationFlow),
    getSuggestions: navigationFlow.getNavigationSuggestions.bind(navigationFlow),
    resetFlow: navigationFlow.resetFlow.bind(navigationFlow)
  };
};

// Utility functions for common navigation patterns
export const NavigationUtils = {
  /**
   * Quick navigation to design creation
   */
  startDesignFlow: (mode: 'ai' | 'canvas' = 'ai') => {
    const targetStep = mode === 'ai' ? 'design-brief' : 'design-canvas';
    return navigationFlow.navigateToStep(targetStep);
  },

  /**
   * Complete design and move to product selection
   */
  completeDesign: (designData: { assetUrl: string; prompt: string; designId: string }) => {
    navigationFlow.updateContext(designData);
    return navigationFlow.navigateToStep('catalog');
  },

  /**
   * Handle product selection and move to placement
   */
  selectProduct: (productData: Record<string, unknown>) => {
    navigationFlow.updateContext({ selectedProduct: productData });
    return navigationFlow.navigateToStep('placement');
  },

  /**
   * Complete mockup and move to checkout
   */
  completeMockup: (mockupUrl: string) => {
    navigationFlow.updateContext({ mockupUrl });
    return navigationFlow.navigateToStep('checkout');
  },

  /**
   * Get current step information
   */
  getCurrentStep: () => {
    const state = navigationFlow.getState();
    return FLOW_STEPS[state.currentStep];
  },

  /**
   * Check if user can skip to a specific step
   */
  canSkipTo: (step: FlowStep) => {
    return navigationFlow.canNavigateToStep(step);
  }
};
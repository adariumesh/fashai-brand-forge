import { useCallback, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useNavigationFlow, navigationFlow, NavigationUtils } from '@/utils/navigationFlow';
import { useToast } from '@/hooks/use-toast';

export interface DesignNavigationOptions {
  enableAutoSave?: boolean;
  autoSaveInterval?: number;
  enableAnalytics?: boolean;
  onStepChange?: (step: string) => void;
}

export interface DesignFlowActions {
  // Design creation actions
  startAIBrief: () => void;
  startCanvas: () => void;
  completeDesign: (designData: { assetUrl: string; prompt: string; designId: string }) => void;
  refineDesign: () => void;
  
  // Product selection actions
  selectProduct: (product: Record<string, unknown>) => void;
  proceedToPlacement: () => void;
  
  // Mockup and checkout actions
  completeMockup: (mockupUrl: string) => void;
  proceedToCheckout: () => void;
  
  // Navigation actions
  goBack: () => boolean;
  goNext: () => boolean;
  skipTo: (step: string) => boolean;
  restart: () => void;
  
  // State queries
  canProceed: () => boolean;
  getRequiredData: () => string[];
  getCurrentStepInfo: () => Record<string, unknown>;
}

export const useDesignNavigation = (options: DesignNavigationOptions = {}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const {
    state,
    navigateToStep,
    navigateNext,
    navigateBack,
    updateContext,
    getProgress,
    resetFlow
  } = useNavigationFlow();

  const {
    enableAutoSave = true,
    autoSaveInterval = 30000,
    enableAnalytics = true,
    onStepChange
  } = options;

  // Initialize navigation flow
  useEffect(() => {
    navigationFlow.initialize(navigate);
    
    // Load initial state from location if available
    if (location.state) {
      const { designId, assetUrl, prompt, selectedProduct, mockupUrl, ...rest } = location.state as Record<string, unknown>;
      
      const contextUpdate: Record<string, unknown> = {};
      if (designId) contextUpdate.designId = designId;
      if (assetUrl) contextUpdate.assetUrl = assetUrl;
      if (prompt) contextUpdate.prompt = prompt;
      if (selectedProduct) contextUpdate.selectedProduct = selectedProduct;
      if (mockupUrl) contextUpdate.mockupUrl = mockupUrl;
      
      // Add any additional context
      Object.keys(rest).forEach(key => {
        if (!key.startsWith('_')) { // Skip private keys
          contextUpdate[key] = rest[key];
        }
      });
      
      if (Object.keys(contextUpdate).length > 0) {
        updateContext(contextUpdate);
      }
    }
  }, [navigate, location.state, updateContext]);

  // Track step changes
  useEffect(() => {
    if (enableAnalytics && onStepChange) {
      onStepChange(state.currentStep);
    }
  }, [state.currentStep, enableAnalytics, onStepChange]);

  // Auto-save context periodically
  useEffect(() => {
    if (!enableAutoSave) return;

    const interval = setInterval(() => {
      try {
        const contextToSave = {
          ...state.context,
          _lastSaved: Date.now()
        };
        localStorage.setItem('design_navigation_context', JSON.stringify(contextToSave));
      } catch (error) {
        console.warn('Auto-save failed:', error);
      }
    }, autoSaveInterval);

    return () => clearInterval(interval);
  }, [enableAutoSave, autoSaveInterval, state.context]);

  // Design flow actions
  const startAIBrief = useCallback(() => {
    const success = NavigationUtils.startDesignFlow('ai');
    if (success) {
      toast({
        title: "AI Brief Started",
        description: "Describe your design vision to get started",
      });
    }
  }, [toast]);

  const startCanvas = useCallback(() => {
    const success = NavigationUtils.startDesignFlow('canvas');
    if (success) {
      toast({
        title: "Canvas Editor Opened",
        description: "Create your design with visual tools",
      });
    }
  }, [toast]);

  const completeDesign = useCallback((designData: { assetUrl: string; prompt: string; designId: string }) => {
    const success = NavigationUtils.completeDesign(designData);
    if (success) {
      toast({
        title: "Design Complete! 🎉",
        description: "Your design is ready. Now choose a product.",
      });
    }
    return success;
  }, [toast]);

  const refineDesign = useCallback(() => {
    const success = navigateToStep('design-refine');
    if (success) {
      toast({
        title: "Design Refinement",
        description: "Perfect your design before selecting products",
      });
    }
    return success;
  }, [navigateToStep, toast]);

  const selectProduct = useCallback((product: Record<string, unknown>) => {
    const success = NavigationUtils.selectProduct(product);
    if (success) {
      toast({
        title: "Product Selected",
        description: `${product.title} selected for your design`,
      });
    }
    return success;
  }, [toast]);

  const proceedToPlacement = useCallback(() => {
    if (!state.context.assetUrl || !state.context.selectedProduct) {
      toast({
        title: "Missing Information",
        description: "Please complete your design and select a product first",
        variant: "destructive"
      });
      return false;
    }
    
    const success = navigateToStep('placement');
    if (success) {
      toast({
        title: "Creating Mockup",
        description: "See how your design looks on the product",
      });
    }
    return success;
  }, [state.context, navigateToStep, toast]);

  const completeMockup = useCallback((mockupUrl: string) => {
    const success = NavigationUtils.completeMockup(mockupUrl);
    if (success) {
      toast({
        title: "Mockup Ready! 📸",
        description: "Your design mockup is ready for checkout",
      });
    }
    return success;
  }, [toast]);

  const proceedToCheckout = useCallback(() => {
    if (!state.context.mockupUrl) {
      toast({
        title: "Mockup Required",
        description: "Please generate a mockup before proceeding to checkout",
        variant: "destructive"
      });
      return false;
    }
    
    const success = navigateToStep('checkout');
    if (success) {
      toast({
        title: "Proceeding to Checkout",
        description: "Complete your purchase securely",
      });
    }
    return success;
  }, [state.context, navigateToStep, toast]);

  // Navigation actions
  const goBack = useCallback(() => {
    const success = navigateBack();
    if (!success) {
      toast({
        title: "Cannot Go Back",
        description: "You're at the beginning of the flow",
        variant: "destructive"
      });
    }
    return success;
  }, [navigateBack, toast]);

  const goNext = useCallback(() => {
    const success = navigateNext();
    if (!success) {
      const required = getRequiredData();
      if (required.length > 0) {
        toast({
          title: "Cannot Proceed",
          description: `Missing: ${required.join(', ')}`,
          variant: "destructive"
        });
      } else {
        toast({
          title: "Cannot Proceed",
          description: "Complete the current step first",
          variant: "destructive"
        });
      }
    }
    return success;
  }, [navigateNext, toast]);

  const skipTo = useCallback((step: string) => {
    const success = navigateToStep(step);
    if (!success) {
      toast({
        title: "Cannot Skip",
        description: "Complete required steps first",
        variant: "destructive"
      });
    }
    return success;
  }, [navigateToStep, toast]);

  const restart = useCallback(() => {
    resetFlow();
    toast({
      title: "Flow Restarted",
      description: "Starting fresh design journey",
    });
  }, [resetFlow, toast]);

  // State queries
  const canProceed = useCallback(() => {
    return state.canGoNext;
  }, [state.canGoNext]);

  const getRequiredData = useCallback(() => {
    const currentStepConfig = NavigationUtils.getCurrentStep();
    const missing: string[] = [];
    
    currentStepConfig?.requiredContext?.forEach((key: string) => {
      if (!state.context[key as keyof typeof state.context]) {
        missing.push(key.replace(/([A-Z])/g, ' $1').toLowerCase());
      }
    });
    
    return missing;
  }, [state.context]);

  const getCurrentStepInfo = useCallback(() => {
    const progress = getProgress();
    const required = getRequiredData();
    
    return {
      step: state.currentStep,
      title: NavigationUtils.getCurrentStep()?.title || '',
      description: NavigationUtils.getCurrentStep()?.description || '',
      progress: progress.progressPercentage,
      canGoBack: state.canGoBack,
      canGoNext: state.canGoNext,
      requiredData: required,
      estimatedTime: progress.estimatedTimeRemaining
    };
  }, [state, getProgress, getRequiredData]);

  // Smart navigation suggestions
  const getSmartSuggestions = useCallback(() => {
    const suggestions = [];
    
    // Analyze current context and suggest next actions
    if (!state.context.assetUrl && !state.context.designId) {
      suggestions.push({
        action: 'startAIBrief',
        title: 'Start AI Design',
        description: 'Create a design with AI assistance',
        priority: 'high'
      });
      suggestions.push({
        action: 'startCanvas',
        title: 'Use Canvas Editor',
        description: 'Design visually with drag-and-drop tools',
        priority: 'medium'
      });
    }
    
    if (state.context.assetUrl && !state.context.selectedProduct) {
      suggestions.push({
        action: 'selectProduct',
        title: 'Choose Product',
        description: 'Select the perfect product for your design',
        priority: 'high'
      });
    }
    
    if (state.context.assetUrl && state.context.selectedProduct && !state.context.mockupUrl) {
      suggestions.push({
        action: 'proceedToPlacement',
        title: 'Create Mockup',
        description: 'See your design on the product',
        priority: 'high'
      });
    }
    
    if (state.context.mockupUrl) {
      suggestions.push({
        action: 'proceedToCheckout',
        title: 'Buy Now',
        description: 'Complete your purchase',
        priority: 'high'
      });
    }
    
    return suggestions;
  }, [state.context]);

  const actions: DesignFlowActions = {
    startAIBrief,
    startCanvas,
    completeDesign,
    refineDesign,
    selectProduct,
    proceedToPlacement,
    completeMockup,
    proceedToCheckout,
    goBack,
    goNext,
    skipTo,
    restart,
    canProceed,
    getRequiredData,
    getCurrentStepInfo
  };

  return {
    // Navigation state
    state,
    progress: getProgress(),
    
    // Actions
    actions,
    
    // Utilities
    getSmartSuggestions,
    getCurrentStepInfo,
    
    // Raw navigation functions for advanced use
    navigateToStep,
    updateContext
  };
};
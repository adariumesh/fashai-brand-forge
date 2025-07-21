// Phase 1 Unified Workflow State - AI → Canvas → Export Pipeline
// Compliant with CLAUDE.md Phase 1 requirements

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { logger } from '@/utils/logger';

// Phase 1 Workflow States per requirements
export type Phase1Step = 
  | 'prompt'        // AI prompt interface
  | 'generating'    // DALL-E 3 generation
  | 'enhancing'     // 4K enhancement pipeline  
  | 'canvas'        // Basic canvas editor
  | 'exporting'     // Export system
  | 'complete';     // Workflow done

export interface AIGenerationResult {
  imageUrl: string;
  revisedPrompt: string;
  generationTime: number;
  cost: number;
  model: 'dall-e-3';
}

export interface EnhancementResult {
  enhancedUrl: string;
  originalUrl: string;
  processingTime: number;
  scaleFactor: number;
  dimensions: {
    original: { width: number; height: number };
    enhanced: { width: number; height: number };
  };
}

export interface CanvasState {
  designUrl: string;
  layers: CanvasLayer[];
  selectedLayerId: string | null;
  zoom: number;
  canvasSize: { width: number; height: number };
}

export interface CanvasLayer {
  id: string;
  type: 'image' | 'text';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  // Text properties
  text?: string;
  fontSize?: number;
  fontColor?: string;
  // Image properties
  imageUrl?: string;
}

export interface ExportOptions {
  format: 'png' | 'jpg' | 'pdf';
  quality: 'standard' | 'hd';
  size: { width: number; height: number };
}

export interface Phase1WorkflowState {
  // Current state
  currentStep: Phase1Step;
  sessionId: string;
  startTime: number;
  
  // User input
  prompt: string;
  selectedStyle: string;
  
  // AI Generation
  aiResult: AIGenerationResult | null;
  aiError: string | null;
  aiProgress: number; // 0-100
  
  // 4K Enhancement
  enhancementResult: EnhancementResult | null;
  enhancementError: string | null;
  enhancementProgress: number; // 0-100
  
  // Canvas
  canvasState: CanvasState | null;
  
  // Export
  exportUrl: string | null;
  exportOptions: ExportOptions;
  
  // Performance tracking (Phase 1 requirements)
  timings: {
    promptToGeneration: number | null;    // <30s target
    generationToEnhancement: number | null; // <90s target
    enhancementToCanvas: number | null;   // instant target
    canvasToExport: number | null;        // <5s target
    totalWorkflow: number | null;         // <3min target
  };
  
  // Mobile optimization
  isMobile: boolean;
  touchOptimized: boolean;
  
  // Actions
  actions: {
    // Workflow control
    startWorkflow: (prompt: string, style: string) => void;
    resetWorkflow: () => void;
    clearState: () => void;
    goToStep: (step: Phase1Step) => void;
    
    // AI Generation
    setAIProgress: (progress: number) => void;
    setAIResult: (result: AIGenerationResult) => void;
    setAIError: (error: string) => void;
    
    // 4K Enhancement
    setEnhancementProgress: (progress: number) => void;
    setEnhancementResult: (result: EnhancementResult) => void;
    setEnhancementError: (error: string) => void;
    
    // Canvas
    initializeCanvas: (imageUrl: string) => void;
    updateCanvasState: (updates: Partial<CanvasState>) => void;
    addLayer: (layer: Omit<CanvasLayer, 'id'>) => void;
    updateLayer: (layerId: string, updates: Partial<CanvasLayer>) => void;
    removeLayer: (layerId: string) => void;
    selectLayer: (layerId: string | null) => void;
    
    // Export
    setExportOptions: (options: ExportOptions) => void;
    setExportUrl: (url: string) => void;
    
    // Performance tracking
    markStepComplete: (step: Phase1Step) => void;
    
    // Mobile optimization
    setMobileOptimization: (isMobile: boolean, touchOptimized: boolean) => void;
  };
}

const generateSessionId = () => `phase1_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export const usePhase1WorkflowStore = create<Phase1WorkflowState>()(
  persist(
    (set, get) => ({
      // Initial state
      currentStep: 'prompt',
      sessionId: generateSessionId(),
      startTime: Date.now(),
      
      // User input
      prompt: '',
      selectedStyle: '',
      
      // AI Generation
      aiResult: null,
      aiError: null,
      aiProgress: 0,
      
      // 4K Enhancement
      enhancementResult: null,
      enhancementError: null,
      enhancementProgress: 0,
      
      // Canvas
      canvasState: null,
      
      // Export
      exportUrl: null,
      exportOptions: {
        format: 'png',
        quality: 'hd',
        size: { width: 1024, height: 1024 }
      },
      
      // Performance tracking
      timings: {
        promptToGeneration: null,
        generationToEnhancement: null,
        enhancementToCanvas: null,
        canvasToExport: null,
        totalWorkflow: null
      },
      
      // Mobile optimization
      isMobile: false,
      touchOptimized: false,
      
      actions: {
        // Workflow control
        startWorkflow: (prompt: string, style: string) => {
          const sessionId = generateSessionId();
          const startTime = Date.now();
          
          set({
            sessionId,
            startTime,
            prompt,
            selectedStyle: style,
            currentStep: 'generating',
            aiResult: null,
            aiError: null,
            aiProgress: 0,
            enhancementResult: null,
            enhancementError: null,
            enhancementProgress: 0,
            canvasState: null,
            exportUrl: null,
            timings: {
              promptToGeneration: null,
              generationToEnhancement: null,
              enhancementToCanvas: null,
              canvasToExport: null,
              totalWorkflow: null
            }
          });
          
          logger.info('Phase 1 Workflow Started', {
            sessionId,
            prompt,
            style,
            timestamp: new Date().toISOString()
          });
        },
        
        resetWorkflow: () => {
          set({
            currentStep: 'prompt',
            sessionId: generateSessionId(),
            startTime: Date.now(),
            prompt: '',
            selectedStyle: '',
            aiResult: null,
            aiError: null,
            aiProgress: 0,
            enhancementResult: null,
            enhancementError: null,
            enhancementProgress: 0,
            canvasState: null,
            exportUrl: null,
            timings: {
              promptToGeneration: null,
              generationToEnhancement: null,
              enhancementToCanvas: null,
              canvasToExport: null,
              totalWorkflow: null
            }
          });
        },
        
        clearState: () => {
          // Force clear all cached state to prevent old prompts
          set({
            prompt: '',
            selectedStyle: '',
            aiResult: null,
            aiError: null,
            aiProgress: 0,
            enhancementResult: null,
            enhancementError: null,
            enhancementProgress: 0
          });
          
          // Clear localStorage cache 
          if (typeof window !== 'undefined') {
            try {
              localStorage.removeItem('phase1-workflow-storage');
              console.log('🧹 Cleared cached state');
            } catch (error) {
              console.warn('Failed to clear cache:', error);
            }
          }
        },
        
        goToStep: (step: Phase1Step) => {
          set({ currentStep: step });
          
          // Track step transition performance
          const state = get();
          get().actions.markStepComplete(step);
          
          logger.info('Phase 1 Step Transition', {
            sessionId: state.sessionId,
            fromStep: state.currentStep,
            toStep: step,
            timestamp: new Date().toISOString()
          });
        },
        
        // AI Generation
        setAIProgress: (progress: number) => {
          set({ aiProgress: Math.min(100, Math.max(0, progress)) });
        },
        
        setAIResult: (result: AIGenerationResult) => {
          const state = get();
          const generationTime = Date.now() - state.startTime;
          
          set({
            aiResult: result,
            aiError: null,
            aiProgress: 100,
            currentStep: 'enhancing',
            timings: {
              ...state.timings,
              promptToGeneration: generationTime
            }
          });
          
          logger.info('AI Generation Complete', {
            sessionId: state.sessionId,
            generationTime,
            cost: result.cost,
            model: result.model
          });
        },
        
        setAIError: (error: string) => {
          set({ 
            aiError: error,
            aiProgress: 0,
            currentStep: 'prompt' // Return to prompt for retry
          });
          
          logger.error('AI Generation Failed', {
            sessionId: get().sessionId,
            error
          });
        },
        
        // 4K Enhancement
        setEnhancementProgress: (progress: number) => {
          set({ enhancementProgress: Math.min(100, Math.max(0, progress)) });
        },
        
        setEnhancementResult: (result: EnhancementResult) => {
          const state = get();
          const enhancementTime = Date.now() - (state.startTime + (state.timings.promptToGeneration || 0));
          
          set({
            enhancementResult: result,
            enhancementError: null,
            enhancementProgress: 100,
            currentStep: 'canvas',
            timings: {
              ...state.timings,
              generationToEnhancement: enhancementTime
            }
          });
          
          // Initialize canvas with enhanced image
          get().actions.initializeCanvas(result.enhancedUrl);
          
          logger.info('4K Enhancement Complete', {
            sessionId: state.sessionId,
            enhancementTime,
            scaleFactor: result.scaleFactor
          });
        },
        
        setEnhancementError: (error: string) => {
          const state = get();
          set({ 
            enhancementError: error,
            enhancementProgress: 0,
            currentStep: 'canvas' // Continue to canvas with original image
          });
          
          // Initialize canvas with original AI image if enhancement fails
          if (state.aiResult) {
            get().actions.initializeCanvas(state.aiResult.imageUrl);
          }
          
          logger.error('4K Enhancement Failed', {
            sessionId: state.sessionId,
            error
          });
        },
        
        // Canvas
        initializeCanvas: (imageUrl: string) => {
          const canvasState: CanvasState = {
            designUrl: imageUrl,
            layers: [
              {
                id: 'background',
                type: 'image',
                x: 0,
                y: 0,
                width: 1024,
                height: 1024,
                rotation: 0,
                imageUrl
              }
            ],
            selectedLayerId: 'background',
            zoom: 1,
            canvasSize: { width: 1024, height: 1024 }
          };
          
          const state = get();
          const canvasTime = Date.now() - state.startTime;
          
          set({
            canvasState,
            timings: {
              ...state.timings,
              enhancementToCanvas: canvasTime - (state.timings.promptToGeneration || 0) - (state.timings.generationToEnhancement || 0)
            }
          });
          
          logger.info('Canvas Initialized', {
            sessionId: state.sessionId,
            imageUrl,
            layerCount: canvasState.layers.length
          });
        },
        
        updateCanvasState: (updates: Partial<CanvasState>) => {
          const state = get();
          if (!state.canvasState) return;
          
          set({
            canvasState: {
              ...state.canvasState,
              ...updates
            }
          });
        },
        
        addLayer: (layer: Omit<CanvasLayer, 'id'>) => {
          const state = get();
          if (!state.canvasState) return;
          
          const newLayer: CanvasLayer = {
            ...layer,
            id: `layer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
          };
          
          set({
            canvasState: {
              ...state.canvasState,
              layers: [...state.canvasState.layers, newLayer],
              selectedLayerId: newLayer.id
            }
          });
          
          logger.info('Canvas Layer Added', {
            sessionId: state.sessionId,
            layerId: newLayer.id,
            type: newLayer.type
          });
        },
        
        updateLayer: (layerId: string, updates: Partial<CanvasLayer>) => {
          const state = get();
          if (!state.canvasState) return;
          
          set({
            canvasState: {
              ...state.canvasState,
              layers: state.canvasState.layers.map(layer =>
                layer.id === layerId ? { ...layer, ...updates } : layer
              )
            }
          });
        },
        
        removeLayer: (layerId: string) => {
          const state = get();
          if (!state.canvasState || layerId === 'background') return;
          
          const updatedLayers = state.canvasState.layers.filter(layer => layer.id !== layerId);
          const newSelectedId = state.canvasState.selectedLayerId === layerId 
            ? (updatedLayers[0]?.id || null)
            : state.canvasState.selectedLayerId;
          
          set({
            canvasState: {
              ...state.canvasState,
              layers: updatedLayers,
              selectedLayerId: newSelectedId
            }
          });
        },
        
        selectLayer: (layerId: string | null) => {
          const state = get();
          if (!state.canvasState) return;
          
          set({
            canvasState: {
              ...state.canvasState,
              selectedLayerId: layerId
            }
          });
        },
        
        // Export
        setExportOptions: (options: ExportOptions) => {
          set({ exportOptions: options });
        },
        
        setExportUrl: (url: string) => {
          const state = get();
          const exportTime = Date.now() - state.startTime;
          const totalTime = exportTime;
          
          set({
            exportUrl: url,
            currentStep: 'complete',
            timings: {
              ...state.timings,
              canvasToExport: exportTime - (state.timings.promptToGeneration || 0) - (state.timings.generationToEnhancement || 0) - (state.timings.enhancementToCanvas || 0),
              totalWorkflow: totalTime
            }
          });
          
          logger.info('Export Complete', {
            sessionId: state.sessionId,
            exportUrl: url,
            totalTime,
            timings: state.timings
          });
        },
        
        // Performance tracking
        markStepComplete: (step: Phase1Step) => {
          const state = get();
          const currentTime = Date.now() - state.startTime;
          
          // Log performance against Phase 1 requirements
          const performanceData = {
            sessionId: state.sessionId,
            step,
            currentTime,
            timings: state.timings
          };
          
          // Check Phase 1 performance requirements
          if (step === 'generating' && state.timings.promptToGeneration) {
            const exceedsLimit = state.timings.promptToGeneration > 30000; // 30s limit
            logger.info('AI Generation Performance', {
              ...performanceData,
              generationTime: state.timings.promptToGeneration,
              exceedsLimit,
              requirement: '30s'
            });
          }
          
          if (step === 'enhancing' && state.timings.generationToEnhancement) {
            const exceedsLimit = state.timings.generationToEnhancement > 90000; // 90s limit
            logger.info('4K Enhancement Performance', {
              ...performanceData,
              enhancementTime: state.timings.generationToEnhancement,
              exceedsLimit,
              requirement: '90s'
            });
          }
          
          if (step === 'complete' && state.timings.totalWorkflow) {
            const exceedsLimit = state.timings.totalWorkflow > 180000; // 3min limit
            logger.info('Total Workflow Performance', {
              ...performanceData,
              totalTime: state.timings.totalWorkflow,
              exceedsLimit,
              requirement: '3min'
            });
          }
        },
        
        // Mobile optimization
        setMobileOptimization: (isMobile: boolean, touchOptimized: boolean) => {
          set({ isMobile, touchOptimized });
          
          logger.info('Mobile Optimization Set', {
            sessionId: get().sessionId,
            isMobile,
            touchOptimized
          });
        }
      }
    }),
    {
      name: 'phase1-workflow-storage',
      partialize: (state) => ({
        // Persist only essential state for recovery
        sessionId: state.sessionId,
        prompt: state.prompt,
        selectedStyle: state.selectedStyle,
        aiResult: state.aiResult,
        enhancementResult: state.enhancementResult,
        canvasState: state.canvasState,
        exportUrl: state.exportUrl,
        exportOptions: state.exportOptions,
        currentStep: state.currentStep
      })
    }
  )
);

// Selectors for performance optimization
export const selectCurrentStep = (state: Phase1WorkflowState) => state.currentStep;
export const selectAIProgress = (state: Phase1WorkflowState) => state.aiProgress;
export const selectEnhancementProgress = (state: Phase1WorkflowState) => state.enhancementProgress;
export const selectCanvasState = (state: Phase1WorkflowState) => state.canvasState;
export const selectTimings = (state: Phase1WorkflowState) => state.timings;
export const selectIsMobile = (state: Phase1WorkflowState) => state.isMobile;

// Performance validation helper
export const validatePhase1Performance = (timings: Phase1WorkflowState['timings']) => {
  const issues: string[] = [];
  
  if (timings.promptToGeneration && timings.promptToGeneration > 30000) {
    issues.push(`AI Generation too slow: ${timings.promptToGeneration}ms > 30s`);
  }
  
  if (timings.generationToEnhancement && timings.generationToEnhancement > 90000) {
    issues.push(`4K Enhancement too slow: ${timings.generationToEnhancement}ms > 90s`);
  }
  
  if (timings.totalWorkflow && timings.totalWorkflow > 180000) {
    issues.push(`Total workflow too slow: ${timings.totalWorkflow}ms > 3min`);
  }
  
  return {
    isValid: issues.length === 0,
    issues
  };
};
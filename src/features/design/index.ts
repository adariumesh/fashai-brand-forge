/**
 * Design Feature Module
 * 
 * This module contains all AI design generation and workflow functionality:
 * - AI prompt engineering and enhancement
 * - Design generation workflows
 * - Design preview and refinement
 * - Multi-modal AI integration
 * 
 * Bundle size: ~45KB
 */

// Export main design workflow components
export { Phase1DesignFlow } from './components/Phase1DesignFlow';
export { DesignSuccessFlow } from './components/DesignSuccessFlow';
export { PromptForm } from './components/PromptForm';
export { SimplePromptForm } from './components/SimplePromptForm';

// Export design preview components
export { DesignPreviewRefine } from './components/DesignPreviewRefine';
export { InstantPreview } from './components/InstantPreview';
export { DesignShowcase } from './components/DesignShowcase';

// Export design workflow sections
export { CreativeBriefSection } from './components/CreativeBriefSection';
export { ProductSelectionSection } from './components/ProductSelectionSection';
export { MockupSection } from './components/MockupSection';

// Export design services
export * from './services/designService';
export * from './services/aiPromptEngineer';
export * from './services/multiModalAI';

// Export design types
export type { DesignRequest, DesignResult, PromptEnhancement } from './types';
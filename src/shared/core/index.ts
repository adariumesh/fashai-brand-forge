/**
 * Shared Core Module
 * 
 * This module contains shared business logic, utilities, and services:
 * - Common utility functions
 * - Shared business logic
 * - Performance monitoring
 * - Security utilities
 * - Validation helpers
 */

// Export utility functions
export * from './utils/logger';
export * from './utils/performance';
export * from './utils/security';
export * from './utils/environmentValidator';
export * from './utils/errorRecovery';
export * from './utils/navigationFlow';

// Export analytics and monitoring
export * from './utils/phase1Analytics';
export * from './utils/performanceMonitor';
export * from './utils/supabaseMonitor';

// Export A/B testing
export * from './utils/abTesting';

// Export validation utilities
export * from './utils/phase1Validator';
export * from './utils/phase1WorkflowValidator';
export * from './utils/realCoverageValidator';

// Export shared business logic
export * from './services/assetManager';
export * from './services/rateLimiter';

// Export shared types
export * from './types';
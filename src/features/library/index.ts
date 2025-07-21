/**
 * Library Feature Module
 * 
 * This module contains user design library and management functionality:
 * - User design library
 * - Design collection management
 * - Draft management
 * - Design sharing
 */

// Export library components
export { default as LibraryPage } from './components/LibraryPage';
export { DesignCard } from './components/DesignCard';
export { DesignGrid } from './components/DesignGrid';
export { DraftManager } from './components/DraftManager';
export { EmptyLibrary } from './components/EmptyLibrary';
export { UserDesignLibrary } from './components/UserDesignLibrary';

// Export library types
export type { DesignLibrary, DesignDraft, LibraryFilters } from './types';
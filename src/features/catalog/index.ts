/**
 * Catalog Feature Module
 * 
 * This module contains product catalog and browsing functionality:
 * - Product catalog browsing
 * - Product search and filtering
 * - Product templates
 * - Famous designs gallery
 */

// Export catalog components
export { default as CatalogPage } from './components/CatalogPage';
export { ProductCatalog } from './components/ProductCatalog';
export { default as FamousDesigns } from './components/FamousDesigns';
export { FamousDesignsGallery } from './components/FamousDesignsGallery';
export { InspirationGallery } from './components/InspirationGallery';
export { EducationalContent } from './components/EducationalContent';

// Export catalog services
export * from './services/templateService';
export * from './services/famousDesignsService';

// Export catalog types
export type { Product, ProductTemplate, CatalogFilters } from './types';
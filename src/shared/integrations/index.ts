/**
 * Shared Integrations Module
 * 
 * This module contains external API integrations and clients:
 * - Supabase database client
 * - AI service integrations (OpenAI, Replicate)
 * - Image processing services
 * - Print-on-demand APIs
 * - Stock photo services
 */

// Export Supabase integration (commented out until files exist)
// export { supabase } from './supabase/client';
// export * from './supabase/types';
// export * from './supabase/supabaseOperations';

// Export AI service integrations (from lib folder)
export * from '../../lib/openaiService';
export * from '../../lib/enhancementService';

// Additional services temporarily commented out until they exist
// export * from './image/imageProcessing';
// export * from './print/printifyAPI';
// export * from './assets/stockPhotoService';

// Export integration types (if they exist)
// export * from './types';
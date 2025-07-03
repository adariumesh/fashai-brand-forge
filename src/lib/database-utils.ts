import { Json } from '@/integrations/supabase/types'

/**
 * Safely converts complex objects to Json type for Supabase
 */
export function toJsonSafe(obj: unknown): Json {
  if (obj === null || obj === undefined) {
    return null
  }
  
  // Handle arrays
  if (Array.isArray(obj)) {
    return obj.map(item => toJsonSafe(item)) as Json[]
  }
  
  // Handle objects
  if (typeof obj === 'object') {
    const result: { [key: string]: Json } = {}
    for (const [key, value] of Object.entries(obj)) {
      result[key] = toJsonSafe(value)
    }
    return result
  }
  
  // Handle primitives
  if (typeof obj === 'string' || typeof obj === 'number' || typeof obj === 'boolean') {
    return obj as Json
  }
  
  // Fallback: stringify complex types
  try {
    return JSON.parse(JSON.stringify(obj)) as Json
  } catch {
    return null
  }
}

/**
 * Creates a safe design insert object that matches the database schema
 */
export function createDesignInsert(params: {
  user_id: string
  prompt: string
  asset_url: string
  placements?: string[]
  mockups?: unknown
  title?: string | null
  description?: string | null
  design_metadata?: unknown
  ai_metadata?: unknown
  tags?: string[]
  status?: string
}) {
  return {
    user_id: params.user_id,
    prompt: params.prompt,
    asset_url: params.asset_url,
    placements: params.placements || [],
    mockups: toJsonSafe(params.mockups),
    title: params.title || null,
    description: params.description || null,
    design_metadata: toJsonSafe(params.design_metadata),
    ai_metadata: toJsonSafe(params.ai_metadata),
    tags: params.tags || [],
    status: params.status || 'draft'
  }
}

/**
 * Validates that required fields are present for design creation
 */
export function validateDesignInsert(data: {
  user_id?: string
  prompt?: string
  asset_url?: string
}): { isValid: boolean; errors: string[] } {
  const errors: string[] = []
  
  if (!data.user_id) {
    errors.push('user_id is required')
  }
  
  if (!data.prompt) {
    errors.push('prompt is required')
  }
  
  if (!data.asset_url) {
    errors.push('asset_url is required')
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}
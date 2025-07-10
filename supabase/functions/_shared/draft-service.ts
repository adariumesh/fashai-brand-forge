// Draft management service for Promptheos designs

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

export interface DraftData {
  prompt: string
  title?: string
  description?: string
  asset_url?: string
  placements?: string[]
  mockups?: Record<string, unknown>[];
  design_metadata?: Record<string, unknown>;
  ai_metadata?: Record<string, unknown>;
  cost_estimate?: number
  tags?: string[]
}

export interface Draft {
  id: string
  user_id: string
  status: 'draft' | 'completed' | 'archived'
  title?: string
  description?: string
  prompt: string
  asset_url?: string
  placements: string[]
  mockups: any[]
  design_metadata: any
  ai_metadata: any
  cost_estimate?: number
  tags: string[]
  created_at: string
  updated_at: string
  last_viewed_at: string
  published_at?: string
}

export interface DraftVersion {
  id: string
  design_id: string
  version_number: number
  prompt: string
  asset_url: string
  placements: string[]
  mockups: any[]
  design_metadata: any
  ai_metadata: any
  created_at: string
}

export class DraftService {
  private supabase: any

  constructor(supabaseClient: any) {
    this.supabase = supabaseClient
  }

  /**
   * Create a new draft
   */
  async createDraft(userId: string, data: DraftData): Promise<Draft> {
    const draftData = {
      user_id: userId,
      status: 'draft',
      prompt: data.prompt,
      title: data.title || this.generateTitle(data.prompt),
      description: data.description,
      asset_url: data.asset_url,
      placements: data.placements || [],
      mockups: data.mockups || [],
      design_metadata: data.design_metadata || {},
      ai_metadata: data.ai_metadata || {},
      cost_estimate: data.cost_estimate,
      tags: data.tags || [],
      last_viewed_at: new Date().toISOString()
    }

    const { data: draft, error } = await this.supabase
      .from('designs')
      .insert(draftData)
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to create draft: ${error.message}`)
    }

    // Create initial version
    await this.createVersion(draft.id, {
      prompt: data.prompt,
      asset_url: data.asset_url || '',
      placements: data.placements || [],
      mockups: data.mockups || [],
      design_metadata: data.design_metadata || {},
      ai_metadata: data.ai_metadata || {}
    })

    return draft
  }

  /**
   * Update an existing draft
   */
  async updateDraft(draftId: string, userId: string, data: Partial<DraftData>): Promise<Draft> {
    // First check if draft exists and belongs to user
    const { data: existingDraft, error: fetchError } = await this.supabase
      .from('designs')
      .select('*')
      .eq('id', draftId)
      .eq('user_id', userId)
      .single()

    if (fetchError || !existingDraft) {
      throw new Error('Draft not found or access denied')
    }

    const updateData = {
      ...data,
      updated_at: new Date().toISOString(),
      last_viewed_at: new Date().toISOString()
    }

    // Remove undefined values
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key]
      }
    })

    const { data: updatedDraft, error } = await this.supabase
      .from('designs')
      .update(updateData)
      .eq('id', draftId)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to update draft: ${error.message}`)
    }

    return updatedDraft
  }

  /**
   * Auto-save draft (creates version if significant changes)
   */
  async autoSaveDraft(draftId: string, userId: string, data: Partial<DraftData>): Promise<Draft> {
    const updatedDraft = await this.updateDraft(draftId, userId, data)

    // Check if we should create a new version
    const shouldCreateVersion = data.prompt || data.asset_url || data.placements

    if (shouldCreateVersion) {
      const latestVersion = await this.getLatestVersion(draftId)
      const hasSignificantChanges = this.hasSignificantChanges(latestVersion, data)

      if (hasSignificantChanges) {
        await this.createVersion(draftId, {
          prompt: data.prompt || latestVersion?.prompt || '',
          asset_url: data.asset_url || latestVersion?.asset_url || '',
          placements: data.placements || latestVersion?.placements || [],
          mockups: data.mockups || latestVersion?.mockups || [],
          design_metadata: data.design_metadata || latestVersion?.design_metadata || {},
          ai_metadata: data.ai_metadata || latestVersion?.ai_metadata || {}
        })
      }
    }

    return updatedDraft
  }

  /**
   * Get user's drafts
   */
  async getUserDrafts(
    userId: string, 
    options: {
      status?: 'draft' | 'completed' | 'archived'
      limit?: number
      offset?: number
      orderBy?: 'created_at' | 'updated_at' | 'last_viewed_at'
      orderDirection?: 'asc' | 'desc'
    } = {}
  ): Promise<Draft[]> {
    let query = this.supabase
      .from('designs')
      .select('*')
      .eq('user_id', userId)

    if (options.status) {
      query = query.eq('status', options.status)
    }

    const orderBy = options.orderBy || 'updated_at'
    const orderDirection = options.orderDirection || 'desc'
    query = query.order(orderBy, { ascending: orderDirection === 'asc' })

    if (options.limit) {
      query = query.limit(options.limit)
    }

    if (options.offset) {
      query = query.range(options.offset, options.offset + (options.limit || 50) - 1)
    }

    const { data, error } = await query

    if (error) {
      throw new Error(`Failed to fetch drafts: ${error.message}`)
    }

    return data || []
  }

  /**
   * Get a specific draft
   */
  async getDraft(draftId: string, userId: string): Promise<Draft | null> {
    const { data, error } = await this.supabase
      .from('designs')
      .select('*')
      .eq('id', draftId)
      .eq('user_id', userId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return null // Not found
      }
      throw new Error(`Failed to fetch draft: ${error.message}`)
    }

    // Update last viewed timestamp
    await this.supabase
      .from('designs')
      .update({ last_viewed_at: new Date().toISOString() })
      .eq('id', draftId)
      .eq('user_id', userId)

    return data
  }

  /**
   * Delete a draft
   */
  async deleteDraft(draftId: string, userId: string): Promise<void> {
    const { error } = await this.supabase
      .from('designs')
      .delete()
      .eq('id', draftId)
      .eq('user_id', userId)

    if (error) {
      throw new Error(`Failed to delete draft: ${error.message}`)
    }
  }

  /**
   * Mark draft as completed
   */
  async completeDraft(draftId: string, userId: string): Promise<Draft> {
    return await this.updateDraft(draftId, userId, {
      status: 'completed' as any,
      published_at: new Date().toISOString() as any
    })
  }

  /**
   * Archive a draft
   */
  async archiveDraft(draftId: string, userId: string): Promise<Draft> {
    return await this.updateDraft(draftId, userId, {
      status: 'archived' as any
    })
  }

  /**
   * Create a new version of a draft
   */
  async createVersion(draftId: string, versionData: {
    prompt: string
    asset_url: string
    placements: string[]
    mockups: Record<string, unknown>[];
    design_metadata: Record<string, unknown>;
    ai_metadata: Record<string, unknown>;
  }): Promise<DraftVersion> {
    // Get the highest version number
    const { data: versions } = await this.supabase
      .from('design_versions')
      .select('version_number')
      .eq('design_id', draftId)
      .order('version_number', { ascending: false })
      .limit(1)

    const nextVersion = (versions?.[0]?.version_number || 0) + 1

    const { data: version, error } = await this.supabase
      .from('design_versions')
      .insert({
        design_id: draftId,
        version_number: nextVersion,
        ...versionData
      })
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to create version: ${error.message}`)
    }

    return version
  }

  /**
   * Get draft versions
   */
  async getDraftVersions(draftId: string): Promise<DraftVersion[]> {
    const { data, error } = await this.supabase
      .from('design_versions')
      .select('*')
      .eq('design_id', draftId)
      .order('version_number', { ascending: false })

    if (error) {
      throw new Error(`Failed to fetch versions: ${error.message}`)
    }

    return data || []
  }

  /**
   * Get latest version of a draft
   */
  async getLatestVersion(draftId: string): Promise<DraftVersion | null> {
    const { data, error } = await this.supabase
      .from('design_versions')
      .select('*')
      .eq('design_id', draftId)
      .order('version_number', { ascending: false })
      .limit(1)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return null // Not found
      }
      throw new Error(`Failed to fetch latest version: ${error.message}`)
    }

    return data
  }

  /**
   * Search drafts by title, description, tags, or prompt
   */
  async searchDrafts(
    userId: string,
    query: string,
    options: {
      status?: 'draft' | 'completed' | 'archived'
      limit?: number
    } = {}
  ): Promise<Draft[]> {
    let searchQuery = this.supabase
      .from('designs')
      .select('*')
      .eq('user_id', userId)
      .or(`title.ilike.%${query}%,description.ilike.%${query}%,prompt.ilike.%${query}%,tags.cs.{${query}}`)

    if (options.status) {
      searchQuery = searchQuery.eq('status', options.status)
    }

    if (options.limit) {
      searchQuery = searchQuery.limit(options.limit)
    }

    const { data, error } = await searchQuery.order('updated_at', { ascending: false })

    if (error) {
      throw new Error(`Failed to search drafts: ${error.message}`)
    }

    return data || []
  }

  /**
   * Helper methods
   */
  private generateTitle(prompt: string): string {
    // Generate a title from the prompt
    const words = prompt.split(' ').slice(0, 4)
    return words.map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
  }

  private hasSignificantChanges(latestVersion: DraftVersion | null, newData: Partial<DraftData>): boolean {
    if (!latestVersion) return true

    // Check for significant changes that warrant a new version
    if (newData.prompt && newData.prompt !== latestVersion.prompt) return true
    if (newData.asset_url && newData.asset_url !== latestVersion.asset_url) return true
    if (newData.placements && JSON.stringify(newData.placements) !== JSON.stringify(latestVersion.placements)) return true

    return false
  }
}
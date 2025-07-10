// Supabase Storage service for managing design assets and mockup images

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

export interface UploadResult {
  path: string
  publicUrl: string
  fullPath: string
}

export interface UploadOptions {
  upsert?: boolean
  cacheControl?: string
  contentType?: string
}

export class StorageService {
  private supabase: Record<string, unknown>
  
  constructor(supabaseClient: Record<string, unknown>) {
    this.supabase = supabaseClient
  }

  /**
   * Upload a design asset (AI generated image)
   */
  async uploadDesignAsset(
    userId: string,
    file: Blob | File | Buffer,
    filename: string,
    options: UploadOptions = {}
  ): Promise<UploadResult> {
    const path = `${userId}/designs/${Date.now()}-${filename}`
    
    const { data, error } = await this.supabase.storage
      .from('design-assets')
      .upload(path, file, {
        cacheControl: options.cacheControl || '3600',
        upsert: options.upsert || false,
        contentType: options.contentType || 'image/png'
      })

    if (error) {
      throw new Error(`Failed to upload design asset: ${error.message}`)
    }

    const { data: { publicUrl } } = this.supabase.storage
      .from('design-assets')
      .getPublicUrl(path)

    return {
      path: data.path,
      publicUrl,
      fullPath: `design-assets/${path}`
    }
  }

  /**
   * Upload a mockup image
   */
  async uploadMockupImage(
    userId: string,
    file: Blob | File | Buffer,
    filename: string,
    placement: string,
    options: UploadOptions = {}
  ): Promise<UploadResult> {
    const path = `${userId}/mockups/${placement}/${Date.now()}-${filename}`
    
    const { data, error } = await this.supabase.storage
      .from('mockup-images')
      .upload(path, file, {
        cacheControl: options.cacheControl || '3600',
        upsert: options.upsert || false,
        contentType: options.contentType || 'image/png'
      })

    if (error) {
      throw new Error(`Failed to upload mockup image: ${error.message}`)
    }

    const { data: { publicUrl } } = this.supabase.storage
      .from('mockup-images')
      .getPublicUrl(path)

    return {
      path: data.path,
      publicUrl,
      fullPath: `mockup-images/${path}`
    }
  }

  /**
   * Upload user file (reference images, logos, etc.)
   */
  async uploadUserFile(
    userId: string,
    file: Blob | File | Buffer,
    filename: string,
    options: UploadOptions = {}
  ): Promise<UploadResult> {
    const path = `${userId}/uploads/${Date.now()}-${filename}`
    
    const { data, error } = await this.supabase.storage
      .from('user-uploads')
      .upload(path, file, {
        cacheControl: options.cacheControl || '3600',
        upsert: options.upsert || false,
        contentType: options.contentType
      })

    if (error) {
      throw new Error(`Failed to upload user file: ${error.message}`)
    }

    const { data: { publicUrl } } = this.supabase.storage
      .from('user-uploads')
      .getPublicUrl(path)

    return {
      path: data.path,
      publicUrl,
      fullPath: `user-uploads/${path}`
    }
  }

  /**
   * Download and re-upload external image (from AI services)
   */
  async saveExternalImage(
    userId: string,
    imageUrl: string,
    filename: string,
    bucket: 'design-assets' | 'mockup-images' = 'design-assets',
    placement?: string
  ): Promise<UploadResult> {
    try {
      // Fetch the external image
      const response = await fetch(imageUrl)
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.statusText}`)
      }

      const imageBlob = await response.blob()
      const contentType = response.headers.get('content-type') || 'image/png'

      // Upload to appropriate bucket
      if (bucket === 'design-assets') {
        return await this.uploadDesignAsset(userId, imageBlob, filename, { contentType })
      } else {
        return await this.uploadMockupImage(userId, imageBlob, filename, placement || 'unknown', { contentType })
      }
    } catch (error) {
      throw new Error(`Failed to save external image: ${error.message}`)
    }
  }

  /**
   * Delete file from storage
   */
  async deleteFile(bucket: string, path: string): Promise<void> {
    const { error } = await this.supabase.storage
      .from(bucket)
      .remove([path])

    if (error) {
      throw new Error(`Failed to delete file: ${error.message}`)
    }
  }

  /**
   * List files in user's folder
   */
  async listUserFiles(
    userId: string,
    bucket: 'design-assets' | 'mockup-images' | 'user-uploads',
    limit: number = 100
  ): Promise<Record<string, unknown>[]> {
    const { data, error } = await this.supabase.storage
      .from(bucket)
      .list(userId, {
        limit,
        sortBy: { column: 'created_at', order: 'desc' }
      })

    if (error) {
      throw new Error(`Failed to list files: ${error.message}`)
    }

    return data || []
  }

  /**
   * Get file info
   */
  async getFileInfo(bucket: string, path: string): Promise<Record<string, unknown>> {
    const { data, error } = await this.supabase.storage
      .from(bucket)
      .list('', {
        search: path
      })

    if (error) {
      throw new Error(`Failed to get file info: ${error.message}`)
    }

    return data?.[0] || null
  }

  /**
   * Generate signed URL for private files
   */
  async getSignedUrl(bucket: string, path: string, expiresIn: number = 3600): Promise<string> {
    const { data, error } = await this.supabase.storage
      .from(bucket)
      .createSignedUrl(path, expiresIn)

    if (error) {
      throw new Error(`Failed to generate signed URL: ${error.message}`)
    }

    return data.signedUrl
  }

  /**
   * Get public URL for public files
   */
  getPublicUrl(bucket: string, path: string): string {
    const { data } = this.supabase.storage
      .from(bucket)
      .getPublicUrl(path)

    return data.publicUrl
  }

  /**
   * Clean up old files (utility function)
   */
  async cleanupOldFiles(
    userId: string,
    bucket: 'design-assets' | 'mockup-images' | 'user-uploads',
    olderThanDays: number = 30
  ): Promise<number> {
    const files = await this.listUserFiles(userId, bucket, 1000)
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays)

    let deletedCount = 0
    
    for (const file of files) {
      const fileDate = new Date(file.created_at)
      if (fileDate < cutoffDate) {
        try {
          await this.deleteFile(bucket, `${userId}/${file.name}`)
          deletedCount++
        } catch (error) {
          console.warn(`Failed to delete old file ${file.name}:`, error.message)
        }
      }
    }

    return deletedCount
  }

  /**
   * Get storage usage stats for user
   */
  async getUserStorageStats(userId: string): Promise<{
    totalFiles: number
    totalSize: number
    byBucket: Record<string, { files: number; size: number }>
  }> {
    const buckets = ['design-assets', 'mockup-images', 'user-uploads'] as const
    const stats = {
      totalFiles: 0,
      totalSize: 0,
      byBucket: {} as Record<string, { files: number; size: number }>
    }

    for (const bucket of buckets) {
      try {
        const files = await this.listUserFiles(userId, bucket, 1000)
        const bucketFiles = files.length
        const bucketSize = files.reduce((sum, file) => sum + (file.metadata?.size || 0), 0)

        stats.byBucket[bucket] = {
          files: bucketFiles,
          size: bucketSize
        }

        stats.totalFiles += bucketFiles
        stats.totalSize += bucketSize
      } catch (error) {
        console.warn(`Failed to get stats for bucket ${bucket}:`, error.message)
        stats.byBucket[bucket] = { files: 0, size: 0 }
      }
    }

    return stats
  }
}
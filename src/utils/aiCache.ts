import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface CacheEntry {
  id: string;
  promptHash: string;
  enhancedPrompt: string;
  result: Record<string, unknown>;
  metadata: {
    serviceUsed: string;
    complexity: string;
    quality: number;
    processingTime: number;
    cost: number;
    timestamp: number;
    expiresAt: number;
    hitCount: number;
    userTier: string;
  };
}

export interface CacheStats {
  totalHits: number;
  totalMisses: number;
  hitRate: number;
  totalSavings: number;
  averageResponseTime: number;
  popularPrompts: Array<{prompt: string, hits: number}>;
}

interface CacheConfig {
  maxMemorySize: number; // MB
  memoryTTL: number; // milliseconds
  persistentTTL: number; // milliseconds
  maxDatabaseEntries: number;
  enablePersistence: boolean;
}

export class AICache {
  private memoryCache = new Map<string, CacheEntry>();
  private cacheStats = {
    hits: 0,
    misses: 0,
    savings: 0,
    totalResponseTime: 0,
    requestCount: 0
  };

  private config: CacheConfig = {
    maxMemorySize: 50, // 50MB
    memoryTTL: 30 * 60 * 1000, // 30 minutes
    persistentTTL: 7 * 24 * 60 * 60 * 1000, // 7 days
    maxDatabaseEntries: 10000,
    enablePersistence: true
  };

  constructor(config?: Partial<CacheConfig>) {
    if (config) {
      this.config = { ...this.config, ...config };
    }
    
    // Cleanup expired entries every 5 minutes
    setInterval(() => this.cleanupExpired(), 5 * 60 * 1000);
    
    // Initialize cache from IndexedDB if available
    this.initializeFromBrowser();
  }

  /**
   * Generate cache key from prompt and parameters
   */
  private generateCacheKey(prompt: string, params: any): string {
    const normalizedPrompt = prompt.toLowerCase().trim();
    const paramString = JSON.stringify({
      complexity: params.complexity,
      quality: params.qualityRequirement,
      userTier: params.userTier,
      priority: params.priority
    });
    
    // Simple hash function for cache key
    return this.simpleHash(normalizedPrompt + paramString);
  }

  /**
   * Simple hash function for cache keys
   */
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Check if result exists in cache
   */
  async get(prompt: string, params: any): Promise<CacheEntry | null> {
    const cacheKey = this.generateCacheKey(prompt, params);
    
    // Check memory cache first
    const memoryResult = this.memoryCache.get(cacheKey);
    if (memoryResult && Date.now() < memoryResult.metadata.expiresAt) {
      this.cacheStats.hits++;
      memoryResult.metadata.hitCount++;
      
      logger.info('🎯 Cache HIT (memory):', {
        key: cacheKey,
        hitCount: memoryResult.metadata.hitCount,
        savings: `$${memoryResult.metadata.cost}`
      });
      
      return memoryResult;
    }

    // Check persistent cache (database)
    if (this.config.enablePersistence) {
      const persistentResult = await this.getFromDatabase(cacheKey);
      if (persistentResult) {
        // Promote to memory cache
        this.memoryCache.set(cacheKey, persistentResult);
        this.cacheStats.hits++;
        
        logger.info('🎯 Cache HIT (database):', {
          key: cacheKey,
          age: Date.now() - persistentResult.metadata.timestamp,
          savings: `$${persistentResult.metadata.cost}`
        });
        
        return persistentResult;
      }
    }

    this.cacheStats.misses++;
    logger.info('❌ Cache MISS:', { key: cacheKey });
    return null;
  }

  /**
   * Store result in cache
   */
  async set(prompt: string, params: any, result: any, metadata: any): Promise<void> {
    const cacheKey = this.generateCacheKey(prompt, params);
    const now = Date.now();
    
    const cacheEntry: CacheEntry = {
      id: cacheKey,
      promptHash: cacheKey,
      enhancedPrompt: prompt,
      result,
      metadata: {
        serviceUsed: metadata.serviceUsed,
        complexity: params.complexity || 'medium',
        quality: params.qualityRequirement || 7,
        processingTime: metadata.processingTime,
        cost: metadata.cost,
        timestamp: now,
        expiresAt: now + this.config.memoryTTL,
        hitCount: 0,
        userTier: params.userTier || 'free'
      }
    };

    // Store in memory cache
    this.memoryCache.set(cacheKey, cacheEntry);
    
    // Store in persistent cache
    if (this.config.enablePersistence) {
      await this.saveToDatabase(cacheEntry);
    }

    // Update stats
    this.cacheStats.savings += metadata.cost || 0;
    this.cacheStats.totalResponseTime += metadata.processingTime || 0;
    this.cacheStats.requestCount++;

    // Cleanup if memory cache is too large
    this.cleanupMemoryCache();

    logger.info('💾 Cached result:', {
      key: cacheKey,
      service: metadata.serviceUsed,
      cost: metadata.cost,
      cacheSize: this.memoryCache.size
    });
  }

  /**
   * Get from database cache
   */
  private async getFromDatabase(cacheKey: string): Promise<CacheEntry | null> {
    if (!this.config.enablePersistence) return null;
    
    try {
      // Mock implementation for testing - actual DB integration requires migration
      logger.info('Database cache lookup disabled for testing');
      return null;
    } catch (error) {
      console.warn('Failed to get from cache database:', error);
      return null;
    }
  }

  /**
   * Save to database cache
   */
  private async saveToDatabase(entry: CacheEntry): Promise<void> {
    if (!this.config.enablePersistence) return;
    
    try {
      // Mock implementation for testing - actual DB integration requires migration
      logger.info('Database cache save disabled for testing');
    } catch (error) {
      console.warn('Failed to save to cache database:', error);
    }
  }

  /**
   * Initialize cache from browser storage
   */
  private async initializeFromBrowser(): Promise<void> {
    try {
      // Try to restore from localStorage
      const cachedStats = localStorage.getItem('ai_cache_stats');
      if (cachedStats) {
        const stats = JSON.parse(cachedStats);
        this.cacheStats = { ...this.cacheStats, ...stats };
      }
    } catch (error) {
      console.warn('Failed to initialize cache from browser:', error);
    }
  }

  /**
   * Cleanup expired entries from memory
   */
  private cleanupExpired(): void {
    const now = Date.now();
    const expired: string[] = [];
    
    for (const [key, entry] of this.memoryCache.entries()) {
      if (now > entry.metadata.expiresAt) {
        expired.push(key);
      }
    }
    
    for (const key of expired) {
      this.memoryCache.delete(key);
    }
    
    if (expired.length > 0) {
      logger.info(`🧹 Cleaned up ${expired.length} expired cache entries`);
    }

    // Save stats to localStorage
    try {
      localStorage.setItem('ai_cache_stats', JSON.stringify(this.cacheStats));
    } catch (error) {
      console.warn('Failed to save cache stats:', error);
    }
  }

  /**
   * Cleanup memory cache if it's too large
   */
  private cleanupMemoryCache(): void {
    if (this.memoryCache.size <= 1000) return; // Reasonable limit
    
    // Remove oldest entries first
    const entries = Array.from(this.memoryCache.entries());
    entries.sort((a, b) => a[1].metadata.timestamp - b[1].metadata.timestamp);
    
    // Remove 25% of entries
    const toRemove = Math.floor(entries.length * 0.25);
    for (let i = 0; i < toRemove; i++) {
      this.memoryCache.delete(entries[i][0]);
    }
    
    logger.info(`🧹 Memory cache cleanup: removed ${toRemove} entries`);
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats & typeof this.cacheStats {
    const hitRate = this.cacheStats.hits + this.cacheStats.misses > 0 
      ? (this.cacheStats.hits / (this.cacheStats.hits + this.cacheStats.misses)) * 100 
      : 0;

    const averageResponseTime = this.cacheStats.requestCount > 0
      ? this.cacheStats.totalResponseTime / this.cacheStats.requestCount
      : 0;

    // Get popular prompts from memory cache
    const popularPrompts = Array.from(this.memoryCache.values())
      .sort((a, b) => b.metadata.hitCount - a.metadata.hitCount)
      .slice(0, 10)
      .map(entry => ({
        prompt: entry.enhancedPrompt.substring(0, 50) + '...',
        hits: entry.metadata.hitCount
      }));

    return {
      ...this.cacheStats,
      totalHits: this.cacheStats.hits,
      totalMisses: this.cacheStats.misses,
      hitRate,
      totalSavings: this.cacheStats.savings,
      averageResponseTime,
      popularPrompts
    };
  }

  /**
   * Clear all cache
   */
  async clearAll(): Promise<void> {
    this.memoryCache.clear();
    this.cacheStats = {
      hits: 0,
      misses: 0,
      savings: 0,
      totalResponseTime: 0,
      requestCount: 0
    };

    if (this.config.enablePersistence) {
      try {
        // Mock implementation for testing
        logger.info('Database cache clear disabled for testing');
      } catch (error) {
        console.warn('Failed to clear database cache:', error);
      }
    }

    logger.info('🗑️ Cache cleared');
  }

  /**
   * Preload popular prompts
   */
  async preloadPopularPrompts(): Promise<void> {
    if (!this.config.enablePersistence) return;

    try {
      // Mock implementation for testing
      logger.info('🚀 Preload disabled for testing - would load popular cache entries');
    } catch (error) {
      console.warn('Failed to preload popular prompts:', error);
    }
  }

  /**
   * Estimate cache size in MB
   */
  getMemoryUsage(): number {
    let totalSize = 0;
    for (const entry of this.memoryCache.values()) {
      totalSize += JSON.stringify(entry).length * 2; // Rough estimate (UTF-16)
    }
    return totalSize / (1024 * 1024); // Convert to MB
  }
}

// Export singleton instance
export const aiCache = new AICache();

// Export utility functions
export const CacheUtils = {
  /**
   * Smart cache warming for common prompts
   */
  async warmCache(commonPrompts: string[]): Promise<void> {
    logger.info('🔥 Warming cache with common prompts...');
    // This would typically be called with popular prompts from analytics
    await aiCache.preloadPopularPrompts();
  },

  /**
   * Cache performance monitoring
   */
  monitorPerformance(): void {
    setInterval(() => {
      const stats = aiCache.getStats();
      const memoryUsage = aiCache.getMemoryUsage();
      
      logger.info('📊 Cache Performance:', {
        hitRate: `${stats.hitRate.toFixed(1)}%`,
        totalSavings: `$${stats.totalSavings.toFixed(2)}`,
        memoryUsage: `${memoryUsage.toFixed(1)}MB`,
        entries: stats.totalHits + stats.totalMisses
      });
    }, 60000); // Every minute
  }
};

export default aiCache;
import { AICache, aiCache } from '../aiCache';

// Mock Supabase
jest.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      insert: jest.fn().mockReturnThis(),
      delete: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      gte: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      single: jest.fn(),
    })),
  },
}));

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('AICache', () => {
  let cache: AICache;

  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
    
    // Create a fresh cache instance for each test
    cache = new AICache({
      maxMemorySize: 10, // 10MB for testing
      memoryTTL: 1000, // 1 second for testing
      persistentTTL: 5000, // 5 seconds for testing
      maxDatabaseEntries: 100,
      enablePersistence: false, // Disable DB for unit tests
    });
  });

  describe('Cache Key Generation', () => {
    test('should generate consistent cache keys for identical prompts', () => {
      const prompt = 'test prompt';
      const params = { complexity: 'simple', quality: 7 };

      const key1 = (cache as any).generateCacheKey(prompt, params);
      const key2 = (cache as any).generateCacheKey(prompt, params);

      expect(key1).toBe(key2);
      expect(key1).toBeTruthy();
      expect(typeof key1).toBe('string');
    });

    test('should generate different keys for different prompts', () => {
      const params = { complexity: 'simple', quality: 7 };

      const key1 = (cache as any).generateCacheKey('prompt 1', params);
      const key2 = (cache as any).generateCacheKey('prompt 2', params);

      expect(key1).not.toBe(key2);
    });

    test('should generate different keys for different parameters', () => {
      const prompt = 'test prompt';

      const key1 = (cache as any).generateCacheKey(prompt, { complexity: 'simple' });
      const key2 = (cache as any).generateCacheKey(prompt, { complexity: 'complex' });

      expect(key1).not.toBe(key2);
    });
  });

  describe('Memory Cache Operations', () => {
    test('should store and retrieve from memory cache', async () => {
      const prompt = 'test prompt';
      const params = { complexity: 'simple', quality: 7 };
      const result = { asset_url: 'test-url', success: true };
      const metadata = { serviceUsed: 'test-service', processingTime: 1000, cost: 0.05 };

      // Store in cache
      await cache.set(prompt, params, result, metadata);

      // Retrieve from cache
      const cached = await cache.get(prompt, params);

      expect(cached).toBeTruthy();
      expect(cached?.result).toEqual(result);
      expect(cached?.metadata.serviceUsed).toBe('test-service');
      expect(cached?.metadata.cost).toBe(0.05);
    });

    test('should return null for cache miss', async () => {
      const cached = await cache.get('nonexistent prompt', { complexity: 'simple' });
      expect(cached).toBeNull();
    });

    test('should handle cache expiration', async () => {
      const prompt = 'expiring prompt';
      const params = { complexity: 'simple' };
      const result = { asset_url: 'test-url' };
      const metadata = { serviceUsed: 'test', processingTime: 100, cost: 0.01 };

      // Store with short TTL
      await cache.set(prompt, params, result, metadata);

      // Should be available immediately
      let cached = await cache.get(prompt, params);
      expect(cached).toBeTruthy();

      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 1100));

      // Should be expired
      cached = await cache.get(prompt, params);
      expect(cached).toBeNull();
    });

    test('should track hit counts correctly', async () => {
      const prompt = 'popular prompt';
      const params = { complexity: 'simple' };
      const result = { asset_url: 'test-url' };
      const metadata = { serviceUsed: 'test', processingTime: 100, cost: 0.01 };

      await cache.set(prompt, params, result, metadata);

      // Hit cache multiple times
      await cache.get(prompt, params);
      await cache.get(prompt, params);
      const cached = await cache.get(prompt, params);

      expect(cached?.metadata.hitCount).toBe(3);
    });
  });

  describe('Cache Statistics', () => {
    test('should track cache statistics correctly', async () => {
      const prompt1 = 'prompt 1';
      const prompt2 = 'prompt 2';
      const params = { complexity: 'simple' };
      const result = { asset_url: 'test' };
      const metadata = { serviceUsed: 'test', processingTime: 100, cost: 0.01 };

      // Cache miss
      await cache.get('nonexistent', params);

      // Cache set and hit
      await cache.set(prompt1, params, result, metadata);
      await cache.get(prompt1, params);

      // Another cache miss
      await cache.get('nonexistent2', params);

      // Another cache set and hit
      await cache.set(prompt2, params, result, metadata);
      await cache.get(prompt2, params);

      const stats = cache.getStats();

      expect(stats.totalHits).toBe(2);
      expect(stats.totalMisses).toBe(2);
      expect(stats.hitRate).toBe(50); // 2 hits out of 4 total
      expect(stats.totalSavings).toBe(0.02); // 2 hits * $0.01 each
    });

    test('should calculate hit rate correctly with no requests', () => {
      const stats = cache.getStats();

      expect(stats.totalHits).toBe(0);
      expect(stats.totalMisses).toBe(0);
      expect(stats.hitRate).toBe(0);
      expect(stats.totalSavings).toBe(0);
    });

    test('should track popular prompts', async () => {
      const params = { complexity: 'simple' };
      const result = { asset_url: 'test' };
      const metadata = { serviceUsed: 'test', processingTime: 100, cost: 0.01 };

      // Create popular prompt
      await cache.set('popular prompt', params, result, metadata);
      await cache.get('popular prompt', params);
      await cache.get('popular prompt', params);
      await cache.get('popular prompt', params);

      // Create less popular prompt
      await cache.set('less popular', params, result, metadata);
      await cache.get('less popular', params);

      const stats = cache.getStats();

      expect(stats.popularPrompts).toHaveLength(2);
      expect(stats.popularPrompts[0].hits).toBeGreaterThan(stats.popularPrompts[1].hits);
      expect(stats.popularPrompts[0].prompt).toContain('popular prompt');
    });
  });

  describe('Memory Management', () => {
    test('should track memory usage', () => {
      const usage = cache.getMemoryUsage();
      expect(typeof usage).toBe('number');
      expect(usage).toBeGreaterThanOrEqual(0);
    });

    test('should clear all cache', async () => {
      const params = { complexity: 'simple' };
      const result = { asset_url: 'test' };
      const metadata = { serviceUsed: 'test', processingTime: 100, cost: 0.01 };

      // Add some data
      await cache.set('test1', params, result, metadata);
      await cache.set('test2', params, result, metadata);

      let stats = cache.getStats();
      expect(stats.totalSavings).toBe(0.02);

      // Clear cache
      await cache.clearAll();

      stats = cache.getStats();
      expect(stats.totalHits).toBe(0);
      expect(stats.totalMisses).toBe(0);
      expect(stats.totalSavings).toBe(0);

      // Should not find previously cached items
      const cached = await cache.get('test1', params);
      expect(cached).toBeNull();
    });
  });

  describe('Error Handling', () => {
    test('should handle localStorage errors gracefully', async () => {
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('localStorage full');
      });

      const params = { complexity: 'simple' };
      const result = { asset_url: 'test' };
      const metadata = { serviceUsed: 'test', processingTime: 100, cost: 0.01 };

      // Should not throw error even if localStorage fails
      await expect(cache.set('test', params, result, metadata)).resolves.toBeUndefined();
    });

    test('should handle corrupted localStorage data', () => {
      localStorageMock.getItem.mockReturnValue('invalid json');

      // Should not throw error when initializing with corrupted data
      expect(() => new AICache()).not.toThrow();
    });
  });

  describe('Hash Function', () => {
    test('should generate consistent hashes', () => {
      const hash1 = (cache as any).simpleHash('test string');
      const hash2 = (cache as any).simpleHash('test string');

      expect(hash1).toBe(hash2);
      expect(typeof hash1).toBe('string');
    });

    test('should generate different hashes for different inputs', () => {
      const hash1 = (cache as any).simpleHash('string 1');
      const hash2 = (cache as any).simpleHash('string 2');

      expect(hash1).not.toBe(hash2);
    });
  });
});

describe('Global Cache Instance', () => {
  test('should provide a singleton instance', () => {
    expect(aiCache).toBeDefined();
    expect(typeof aiCache.get).toBe('function');
    expect(typeof aiCache.set).toBe('function');
    expect(typeof aiCache.getStats).toBe('function');
  });

  test('should maintain state across calls', async () => {
    const params = { complexity: 'simple' };
    const result = { test: 'data' };
    const metadata = { serviceUsed: 'test', processingTime: 100, cost: 0.01 };

    await aiCache.set('singleton test', params, result, metadata);
    const cached = await aiCache.get('singleton test', params);

    expect(cached?.result).toEqual(result);
  });
});
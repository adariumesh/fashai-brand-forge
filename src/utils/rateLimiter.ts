/**
 * Client-side Rate Limiter
 * Implements rate limiting for API calls to prevent abuse and improve UX
 */

import { logger } from './logger';

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  keyGenerator?: (params?: Record<string, unknown>) => string;
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

interface RateLimitResult {
  allowed: boolean;
  remainingRequests: number;
  resetTime: number;
  retryAfter?: number;
}

class RateLimiter {
  private storage = new Map<string, RateLimitEntry>();
  private defaultConfig: RateLimitConfig = {
    maxRequests: 100,
    windowMs: 60000, // 1 minute
  };

  // Predefined rate limits for different API types
  private readonly presets = {
    // AI generation endpoints (business critical - higher limits)
    aiGeneration: {
      maxRequests: 20,
      windowMs: 60000, // 20 requests per minute
    },
    
    // Payment endpoints (business critical - moderate limits)
    payment: {
      maxRequests: 10,
      windowMs: 60000, // 10 requests per minute
    },
    
    // File upload endpoints (moderate limits)
    fileUpload: {
      maxRequests: 50,
      windowMs: 300000, // 50 requests per 5 minutes
    },
    
    // Search endpoints (high limits for UX)
    search: {
      maxRequests: 200,
      windowMs: 60000, // 200 requests per minute
    },
    
    // Authentication endpoints (strict limits)
    auth: {
      maxRequests: 5,
      windowMs: 300000, // 5 requests per 5 minutes
    },
    
    // General API endpoints
    general: {
      maxRequests: 100,
      windowMs: 60000, // 100 requests per minute
    },
  };

  constructor() {
    // Clean up expired entries every 5 minutes
    setInterval(() => {
      this.cleanup();
    }, 300000);
  }

  /**
   * Check if a request is allowed under rate limits
   */
  public checkLimit(
    endpoint: string, 
    preset: keyof typeof this.presets = 'general',
    customConfig?: Partial<RateLimitConfig>
  ): RateLimitResult {
    const config = { ...this.presets[preset], ...customConfig };
    const key = this.generateKey(endpoint, config);
    const now = Date.now();
    
    // Get or create rate limit entry
    const entry = this.storage.get(key);
    
    if (!entry || now >= entry.resetTime) {
      // No entry or window expired - create new entry
      const newEntry: RateLimitEntry = {
        count: 1,
        resetTime: now + config.windowMs,
      };
      this.storage.set(key, newEntry);
      
      return {
        allowed: true,
        remainingRequests: config.maxRequests - 1,
        resetTime: newEntry.resetTime,
      };
    }
    
    // Check if limit exceeded
    if (entry.count >= config.maxRequests) {
      const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
      
      // Log rate limit violation
      logger.security('rate_limit_exceeded', 'medium', {
        endpoint,
        preset,
        count: entry.count,
        maxRequests: config.maxRequests,
        retryAfter,
      });
      
      return {
        allowed: false,
        remainingRequests: 0,
        resetTime: entry.resetTime,
        retryAfter,
      };
    }
    
    // Increment count and allow request
    entry.count++;
    this.storage.set(key, entry);
    
    return {
      allowed: true,
      remainingRequests: config.maxRequests - entry.count,
      resetTime: entry.resetTime,
    };
  }

  /**
   * Rate limit decorator for async functions
   */
  public withRateLimit<T extends (...args: unknown[]) => Promise<unknown>>(
    fn: T,
    endpoint: string,
    preset: keyof typeof this.presets = 'general'
  ): T {
    return (async (...args: Parameters<T>) => {
      const limitResult = this.checkLimit(endpoint, preset);
      
      if (!limitResult.allowed) {
        const error = new Error(`Rate limit exceeded for ${endpoint}. Retry after ${limitResult.retryAfter} seconds.`);
        (error as Record<string, unknown>).rateLimitInfo = limitResult;
        throw error;
      }
      
      try {
        const result = await fn(...args);
        
        // Log successful API call for monitoring
        logger.performance(`api_call_${preset}`, Date.now(), 'count');
        
        return result;
      } catch (error) {
        // Log API error for monitoring
        logger.error(`Rate-limited API call failed: ${endpoint}`, { 
          error, 
          preset,
          remainingRequests: limitResult.remainingRequests 
        });
        throw error;
      }
    }) as T;
  }

  /**
   * Progressive backoff for repeated failures
   */
  public getBackoffDelay(endpoint: string, attemptCount: number): number {
    const baseDelay = 1000; // 1 second
    const maxDelay = 30000; // 30 seconds
    
    // Exponential backoff with jitter
    const delay = Math.min(
      baseDelay * Math.pow(2, attemptCount - 1),
      maxDelay
    );
    
    // Add random jitter (±25%)
    const jitter = delay * 0.25 * (Math.random() - 0.5);
    
    return delay + jitter;
  }

  /**
   * Business-specific rate limiting for conversion-critical paths
   */
  public async withBusinessCriticalLimit<T>(
    operation: () => Promise<T>,
    operationType: 'purchase' | 'design' | 'payment'
  ): Promise<T> {
    const presetMap = {
      purchase: 'payment' as const,
      design: 'aiGeneration' as const,
      payment: 'payment' as const,
    };
    
    const preset = presetMap[operationType];
    const limitResult = this.checkLimit(operationType, preset);
    
    if (!limitResult.allowed) {
      // Business-critical operations get special handling
      logger.business('business_operation_rate_limited', {
        operationType,
        retryAfter: limitResult.retryAfter,
        businessImpact: 'potential_conversion_loss',
      });
      
      // For business-critical operations, provide user-friendly error
      throw new Error(
        operationType === 'payment' 
          ? 'Too many payment attempts. Please wait a moment before trying again.'
          : `Please wait ${limitResult.retryAfter} seconds before trying again.`
      );
    }
    
    return await operation();
  }

  private generateKey(endpoint: string, config: RateLimitConfig): string {
    const userKey = this.getUserKey();
    const baseKey = `ratelimit:${userKey}:${endpoint}`;
    
    return config.keyGenerator 
      ? config.keyGenerator({ userKey, endpoint })
      : baseKey;
  }

  private getUserKey(): string {
    // Try to get user ID from auth
    try {
      const user = localStorage.getItem('auth-user');
      if (user) {
        return JSON.parse(user).id;
      }
    } catch (error) {
      // Fallback to session-based key
    }
    
    // Fall back to IP-like identifier
    let sessionKey = sessionStorage.getItem('rate-limit-key');
    if (!sessionKey) {
      sessionKey = crypto.randomUUID();
      sessionStorage.setItem('rate-limit-key', sessionKey);
    }
    
    return sessionKey;
  }

  private cleanup(): void {
    const now = Date.now();
    let cleanedCount = 0;
    
    for (const [key, entry] of this.storage.entries()) {
      if (now >= entry.resetTime) {
        this.storage.delete(key);
        cleanedCount++;
      }
    }
    
    if (cleanedCount > 0) {
      logger.debug(`Rate limiter cleanup: removed ${cleanedCount} expired entries`);
    }
  }

  /**
   * Get current rate limit status for monitoring
   */
  public getStatus(): {
    activeKeys: number;
    totalRequests: number;
    presets: typeof this.presets;
  } {
    const totalRequests = Array.from(this.storage.values())
      .reduce((sum, entry) => sum + entry.count, 0);
    
    return {
      activeKeys: this.storage.size,
      totalRequests,
      presets: this.presets,
    };
  }
}

// Create singleton instance
export const rateLimiter = new RateLimiter();

// Convenience functions for common use cases
export const withRateLimit = rateLimiter.withRateLimit.bind(rateLimiter);
export const withBusinessCriticalLimit = rateLimiter.withBusinessCriticalLimit.bind(rateLimiter);

export default rateLimiter;
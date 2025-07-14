interface RetryConfig {
  maxAttempts: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
}

interface ErrorRecoveryOptions {
  fallbackValue?: T;
  onError?: (error: Error, attempt: number) => void;
  shouldRetry?: (error: Error) => boolean;
}

const DEFAULT_CONFIG: RetryConfig = {
  maxAttempts: 3,
  baseDelay: 1000,
  maxDelay: 10000,
  backoffMultiplier: 2
};

export class ErrorRecovery {
  private static calculateDelay(attempt: number, config: RetryConfig): number {
    const delay = config.baseDelay * Math.pow(config.backoffMultiplier, attempt - 1);
    return Math.min(delay, config.maxDelay);
  }

  static async withRetry<T>(
    operation: () => Promise<T>,
    config: Partial<RetryConfig> = {},
    options: ErrorRecoveryOptions = {}
  ): Promise<T> {
    const finalConfig = { ...DEFAULT_CONFIG, ...config };
    const { fallbackValue, onError, shouldRetry } = options;

    let lastError: Error;

    for (let attempt = 1; attempt <= finalConfig.maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        
        if (onError) {
          onError(lastError, attempt);
        }

        // Check if we should retry this error
        if (shouldRetry && !shouldRetry(lastError)) {
          break;
        }

        // Don't retry on last attempt
        if (attempt === finalConfig.maxAttempts) {
          break;
        }

        // Wait before retrying
        const delay = this.calculateDelay(attempt, finalConfig);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    // If we have a fallback value, return it instead of throwing
    if (fallbackValue !== undefined) {
      return fallbackValue;
    }

    throw lastError!;
  }

  static isRetryableError(error: Error): boolean {
    const message = error.message.toLowerCase();
    
    // Network errors that should be retried
    const retryablePatterns = [
      'network error',
      'fetch failed',
      'timeout',
      'connection refused',
      'service unavailable',
      'internal server error',
      'bad gateway',
      'gateway timeout',
      'rate limit',
      'too many requests'
    ];

    return retryablePatterns.some(pattern => message.includes(pattern));
  }

  static async retryApiCall<T>(
    apiCall: () => Promise<T>,
    endpoint: string,
    fallback?: T
  ): Promise<T> {
    return this.withRetry(
      apiCall,
      { maxAttempts: 3, baseDelay: 1000 },
      {
        fallbackValue: fallback,
        shouldRetry: this.isRetryableError,
        onError: (error, attempt) => {
          console.warn(`API call to ${endpoint} failed (attempt ${attempt}):`, error.message);
        }
      }
    );
  }
}

export class CircuitBreaker {
  private failures = 0;
  private lastFailTime = 0;
  private state: 'closed' | 'open' | 'half-open' = 'closed';

  constructor(
    private maxFailures = 5,
    private resetTimeoutMs = 60000
  ) {}

  async execute<T>(operation: () => Promise<T>, fallback?: T): Promise<T> {
    if (this.state === 'open') {
      if (Date.now() - this.lastFailTime >= this.resetTimeoutMs) {
        this.state = 'half-open';
      } else {
        if (fallback !== undefined) {
          return fallback;
        }
        throw new Error('Circuit breaker is open');
      }
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      if (fallback !== undefined) {
        return fallback;
      }
      throw error;
    }
  }

  private onSuccess(): void {
    this.failures = 0;
    this.state = 'closed';
  }

  private onFailure(): void {
    this.failures++;
    this.lastFailTime = Date.now();
    
    if (this.failures >= this.maxFailures) {
      this.state = 'open';
    }
  }

  getState(): string {
    return this.state;
  }
}

// Global circuit breakers for different services
export const aiGenerationBreaker = new CircuitBreaker(3, 30000);
export const printifyBreaker = new CircuitBreaker(5, 60000);
export const paymentBreaker = new CircuitBreaker(2, 120000);
export const supabaseBreaker = new CircuitBreaker(5, 45000);

// Supabase-specific error recovery utilities
export class SupabaseErrorHandler {
  static isSupabaseError(error: any): boolean {
    return error?.message?.includes?.('supabase') || 
           error?.code?.includes?.('PGRST') ||
           error?.hint !== undefined ||
           error?.details !== undefined;
  }

  static isRetryableSupabaseError(error: any): boolean {
    if (!this.isSupabaseError(error)) {
      return ErrorRecovery.isRetryableError(error);
    }

    // Supabase specific retryable errors
    const retryableCodes = [
      'PGRST301', // Connection could not be made
      'PGRST302', // Connection timeout
      '08003',    // Connection does not exist
      '08006',    // Connection failure
      '53300',    // Too many connections
      '40001',    // Serialization failure
      '40P01'     // Deadlock detected
    ];

    return retryableCodes.includes(error.code) || 
           error.message?.includes('timeout') ||
           error.message?.includes('network') ||
           error.message?.includes('connection');
  }

  static async withSupabaseRetry<T>(
    operation: () => Promise<T>,
    context: string,
    fallback?: T
  ): Promise<T> {
    return supabaseBreaker.execute(async () => {
      return ErrorRecovery.withRetry(
        operation,
        { maxAttempts: 3, baseDelay: 1000, maxDelay: 5000 },
        {
          fallbackValue: fallback,
          shouldRetry: this.isRetryableSupabaseError,
          onError: (error, attempt) => {
            console.warn(`Supabase ${context} failed (attempt ${attempt}):`, {
              message: error.message,
              code: (error as any).code,
              hint: (error as any).hint,
              details: (error as any).details
            });
          }
        }
      );
    }, fallback);
  }

  static logSupabaseError(error: any, context: string): void {
    if (this.isSupabaseError(error)) {
      console.error(`Supabase Error in ${context}:`, {
        message: error.message,
        code: error.code,
        hint: error.hint,
        details: error.details,
        timestamp: new Date().toISOString()
      });
    } else {
      console.error(`General Error in ${context}:`, error);
    }
  }
}
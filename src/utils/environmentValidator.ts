/**
 * Production Environment Validator
 * Validates runtime environment configuration and prevents silent failures
 */

import { logger } from '@/utils/logger';

interface EnvironmentConfig {
  // Required environment variables
  VITE_SUPABASE_URL: string;
  VITE_SUPABASE_ANON_KEY: string;
  // Sensitive API keys moved to server-side (Edge Functions)
  // VITE_OPENAI_API_KEY - now server-side only
  // VITE_REPLICATE_API_TOKEN - now server-side only
  VITE_UNSPLASH_ACCESS_KEY?: string;
  VITE_IMAGEKIT_URL_ENDPOINT?: string;
  VITE_IMAGEKIT_PUBLIC_KEY?: string;
  VITE_PAYPAL_CLIENT_ID?: string;
  VITE_STRIPE_PUBLISHABLE_KEY?: string;
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  config: Partial<EnvironmentConfig>;
}

interface HealthCheck {
  service: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  responseTime?: number;
  error?: string;
}

class EnvironmentValidator {
  private config: Partial<EnvironmentConfig> = {};
  private validationResult: ValidationResult | null = null;

  constructor() {
    this.loadEnvironmentVariables();
  }

  private loadEnvironmentVariables(): void {
    // Load client-side environment variables with preview environment fallbacks
    // Sensitive API keys are now handled server-side via Edge Functions
    const getEnvVar = (key: string): string | undefined => {
      // Try import.meta.env first (Vite default)
      if (typeof import.meta !== 'undefined' && import.meta.env) {
        return import.meta.env[key];
      }
      // Fallback for preview environments that might use process.env
      if (typeof process !== 'undefined' && process.env) {
        return process.env[key];
      }
      // Fallback for window-based env injection (some preview systems)
      if (typeof window !== 'undefined' && (window as any).__ENV__) {
        return (window as any).__ENV__[key];
      }
      return undefined;
    };

    this.config = {
      VITE_SUPABASE_URL: getEnvVar('VITE_SUPABASE_URL'),
      VITE_SUPABASE_ANON_KEY: getEnvVar('VITE_SUPABASE_ANON_KEY'),
      // Sensitive keys moved to server-side:
      // VITE_OPENAI_API_KEY - handled by Edge Functions
      // VITE_REPLICATE_API_TOKEN - handled by Edge Functions
      VITE_UNSPLASH_ACCESS_KEY: getEnvVar('VITE_UNSPLASH_ACCESS_KEY'),
      VITE_IMAGEKIT_URL_ENDPOINT: getEnvVar('VITE_IMAGEKIT_URL_ENDPOINT'),
      VITE_IMAGEKIT_PUBLIC_KEY: getEnvVar('VITE_IMAGEKIT_PUBLIC_KEY'),
      VITE_PAYPAL_CLIENT_ID: getEnvVar('VITE_PAYPAL_CLIENT_ID'),
      VITE_STRIPE_PUBLISHABLE_KEY: getEnvVar('VITE_STRIPE_PUBLISHABLE_KEY'),
    };
  }

  /**
   * Validate environment configuration
   * Returns validation result with errors and warnings
   */
  public validate(): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Critical environment variables (required for basic functionality)
    const requiredVars = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'] as const;
    
    for (const varName of requiredVars) {
      if (!this.config[varName]) {
        errors.push(`Missing required environment variable: ${varName}`);
      }
    }

    // Business-critical variables (required for conversion)
    const businessCriticalVars = [
      'VITE_PAYPAL_CLIENT_ID',
      'VITE_STRIPE_PUBLISHABLE_KEY'
    ] as const;

    let hasPrimaryPaymentProvider = false;
    for (const varName of businessCriticalVars) {
      if (this.config[varName]) {
        hasPrimaryPaymentProvider = true;
        break;
      }
    }

    if (!hasPrimaryPaymentProvider) {
      errors.push('Missing payment provider configuration (PayPal or Stripe required for purchases)');
    }

    // AI services are now handled server-side via Edge Functions
    // Client-side validation is no longer needed for AI API keys
    // AI functionality is available if Supabase connection is working
    if (!this.config.VITE_SUPABASE_URL || !this.config.VITE_SUPABASE_ANON_KEY) {
      warnings.push('AI services require Supabase connection - design generation will be limited');
    }

    // Optional but recommended variables
    const optionalVars = [
      'VITE_UNSPLASH_ACCESS_KEY',
      'VITE_IMAGEKIT_URL_ENDPOINT',
      'VITE_IMAGEKIT_PUBLIC_KEY'
    ] as const;

    for (const varName of optionalVars) {
      if (!this.config[varName]) {
        warnings.push(`Optional service not configured: ${varName}`);
      }
    }

    // Validate URL formats
    if (this.config.VITE_SUPABASE_URL && !this.isValidUrl(this.config.VITE_SUPABASE_URL)) {
      errors.push('Invalid VITE_SUPABASE_URL format');
    }

    if (this.config.VITE_IMAGEKIT_URL_ENDPOINT && !this.isValidUrl(this.config.VITE_IMAGEKIT_URL_ENDPOINT)) {
      warnings.push('Invalid VITE_IMAGEKIT_URL_ENDPOINT format');
    }

    this.validationResult = {
      isValid: errors.length === 0,
      errors,
      warnings,
      config: this.config
    };

    return this.validationResult;
  }

  /**
   * Perform health checks on external services
   */
  public async performHealthChecks(): Promise<HealthCheck[]> {
    const healthChecks: HealthCheck[] = [];

    // Supabase health check
    if (this.config.VITE_SUPABASE_URL) {
      healthChecks.push(await this.checkSupabaseHealth());
    }

    // Payment provider health checks
    if (this.config.VITE_STRIPE_PUBLISHABLE_KEY) {
      healthChecks.push(await this.checkStripeHealth());
    }

    if (this.config.VITE_PAYPAL_CLIENT_ID) {
      healthChecks.push(await this.checkPayPalHealth());
    }

    return healthChecks;
  }

  private async checkSupabaseHealth(): Promise<HealthCheck> {
    const startTime = performance.now();
    
    try {
      const response = await fetch(`${this.config.VITE_SUPABASE_URL}/rest/v1/`, {
        method: 'HEAD',
        headers: {
          'apikey': this.config.VITE_SUPABASE_ANON_KEY || '',
        },
        signal: AbortSignal.timeout(5000) // 5 second timeout
      });

      const responseTime = performance.now() - startTime;

      if (response.ok) {
        return {
          service: 'Supabase',
          status: responseTime < 1000 ? 'healthy' : 'degraded',
          responseTime
        };
      } else {
        return {
          service: 'Supabase',
          status: 'unhealthy',
          responseTime,
          error: `HTTP ${response.status}`
        };
      }
    } catch (error) {
      return {
        service: 'Supabase',
        status: 'unhealthy',
        responseTime: performance.now() - startTime,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async checkStripeHealth(): Promise<HealthCheck> {
    // Basic validation that Stripe key looks correct
    const isValidFormat = this.config.VITE_STRIPE_PUBLISHABLE_KEY?.startsWith('pk_');
    
    return {
      service: 'Stripe',
      status: isValidFormat ? 'healthy' : 'unhealthy',
      error: isValidFormat ? undefined : 'Invalid Stripe publishable key format'
    };
  }

  private async checkPayPalHealth(): Promise<HealthCheck> {
    // Basic validation that PayPal client ID looks correct
    const isValidFormat = this.config.VITE_PAYPAL_CLIENT_ID && 
                         this.config.VITE_PAYPAL_CLIENT_ID.length > 20;
    
    return {
      service: 'PayPal',
      status: isValidFormat ? 'healthy' : 'unhealthy',
      error: isValidFormat ? undefined : 'Invalid PayPal client ID format'
    };
  }

  private isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Log comprehensive configuration status
   */
  public logConfigurationStatus(): void {
    const validation = this.validate();

    if (validation.isValid) {
      logger.info('Environment validation passed', {
        warningCount: validation.warnings.length,
        configuredServices: Object.keys(validation.config).filter(
          key => validation.config[key as keyof EnvironmentConfig]
        ).length
      });
    } else {
      logger.error('Environment validation failed', {
        errors: validation.errors,
        errorCount: validation.errors.length
      });
    }

    // Log warnings separately
    validation.warnings.forEach(warning => {
      logger.warn('Environment configuration warning', { warning });
    });

    // Log business impact
    if (!validation.isValid) {
      logger.business('environment_validation_failed', {
        errorCount: validation.errors.length,
        warningCount: validation.warnings.length,
        businessImpact: 'potential_service_degradation'
      });
    }
  }

  /**
   * Get application readiness status
   */
  public async getApplicationReadiness(): Promise<{
    ready: boolean;
    services: HealthCheck[];
    validation: ValidationResult;
  }> {
    const validation = this.validate();
    const services = await this.performHealthChecks();

    const ready = validation.isValid && 
                 services.every(service => service.status !== 'unhealthy');

    return {
      ready,
      services,
      validation
    };
  }

  /**
   * Graceful degradation configuration
   */
  public getFeatureFlags(): {
    aiGeneration: boolean;
    paymentProcessing: boolean;
    imageServices: boolean;
    stockPhotos: boolean;
  } {
    return {
      aiGeneration: !!(this.config.VITE_SUPABASE_URL && this.config.VITE_SUPABASE_ANON_KEY), // AI via Edge Functions
      paymentProcessing: !!(this.config.VITE_PAYPAL_CLIENT_ID || this.config.VITE_STRIPE_PUBLISHABLE_KEY),
      imageServices: !!(this.config.VITE_IMAGEKIT_URL_ENDPOINT && this.config.VITE_IMAGEKIT_PUBLIC_KEY),
      stockPhotos: !!this.config.VITE_UNSPLASH_ACCESS_KEY
    };
  }
}

// Create singleton instance
export const environmentValidator = new EnvironmentValidator();

// Startup validation function - NON-BLOCKING for development
export const validateEnvironmentOnStartup = async (): Promise<void> => {
  try {
    // Check if in development mode with fallbacks for preview environments
    const isDev = (typeof import.meta !== 'undefined' && import.meta.env?.DEV) ||
                  (typeof process !== 'undefined' && process.env?.NODE_ENV === 'development') ||
                  (typeof window !== 'undefined' && window.location.hostname === 'localhost');
                  
    // In development, make validation non-blocking
    if (isDev) {
      logger.info('🔍 Environment validation (development mode - non-blocking)');
      environmentValidator.logConfigurationStatus();
      return; // Skip health checks in development
    }
    
    environmentValidator.logConfigurationStatus();
    
    const readiness = await environmentValidator.getApplicationReadiness();
    
    if (!readiness.ready) {
      logger.error('Application startup failed readiness check', {
        validation: readiness.validation,
        services: readiness.services
      });
      
      // Always allow graceful degradation - don't block app startup
      logger.warn('Running with degraded functionality - some features may not work');
    } else {
      logger.info('Application startup readiness check passed', {
        serviceCount: readiness.services.length,
        allServicesHealthy: readiness.services.every(s => s.status === 'healthy')
      });
    }
  } catch (error) {
    logger.error('Environment validation startup failed', { error });
    
    // Never break the application - always allow graceful degradation
    console.warn('Environment validation failed, but continuing app startup:', error);
  }
};

export default environmentValidator;
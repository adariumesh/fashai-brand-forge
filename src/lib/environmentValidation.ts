import { logger } from '@/utils/logger';
// Environment Variable Validation and Configuration Status
interface EnvironmentConfig {
  // Supabase
  supabaseUrl: string;
  supabaseAnonKey: string;
  
  // OpenAI
  openaiApiKey?: string;
  
  // PayPal
  paypalClientId?: string;
  paypalEnvironment?: 'sandbox' | 'production';
  
  // Printify
  printifyApiKey?: string;
}

interface ServiceStatus {
  name: string;
  configured: boolean;
  required: boolean;
  errorMessage?: string;
  configHint?: string;
}

class EnvironmentValidator {
  private config: EnvironmentConfig;
  private services: ServiceStatus[] = [];

  constructor() {
    this.config = this.loadEnvironmentConfig();
    this.validateServices();
  }

  private loadEnvironmentConfig(): EnvironmentConfig {
    return {
      // Supabase (Required)
      supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
      supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
      
      // OpenAI (Optional for development)
      openaiApiKey: import.meta.env.VITE_OPENAI_API_KEY,
      
      // PayPal (Optional for development)
      paypalClientId: import.meta.env.VITE_PAYPAL_CLIENT_ID,
      paypalEnvironment: (import.meta.env.VITE_PAYPAL_ENVIRONMENT as 'sandbox' | 'production') || 'sandbox',
      
      // Printify (Optional for development)
      printifyApiKey: import.meta.env.VITE_PRINTIFY_API_KEY,
    };
  }

  private validateServices(): void {
    this.services = [
      {
        name: 'Supabase Database',
        configured: !!(this.config.supabaseUrl && this.config.supabaseAnonKey),
        required: true,
        errorMessage: !this.config.supabaseUrl ? 'Missing VITE_SUPABASE_URL' : 
                     !this.config.supabaseAnonKey ? 'Missing VITE_SUPABASE_ANON_KEY' : undefined,
        configHint: 'Get from: https://supabase.com/dashboard/project/settings/api'
      },
      {
        name: 'OpenAI DALL-E API',
        configured: !!this.config.openaiApiKey,
        required: false,
        errorMessage: !this.config.openaiApiKey ? 'Missing VITE_OPENAI_API_KEY - AI generation disabled' : undefined,
        configHint: 'Get from: https://platform.openai.com/api-keys'
      },
      {
        name: 'PayPal Payments',
        configured: !!this.config.paypalClientId,
        required: false,
        errorMessage: !this.config.paypalClientId ? 'Missing VITE_PAYPAL_CLIENT_ID - Payment processing disabled' : undefined,
        configHint: 'Get from: https://developer.paypal.com/dashboard/'
      },
      {
        name: 'Printify Fulfillment',
        configured: !!this.config.printifyApiKey,
        required: false,
        errorMessage: !this.config.printifyApiKey ? 'Missing VITE_PRINTIFY_API_KEY - Order fulfillment disabled' : undefined,
        configHint: 'Get from: https://printify.com/app/account/api'
      }
    ];
  }

  /**
   * Get all service statuses
   */
  getServiceStatuses(): ServiceStatus[] {
    return this.services;
  }

  /**
   * Check if all required services are configured
   */
  isProductionReady(): boolean {
    return this.services
      .filter(service => service.required)
      .every(service => service.configured);
  }

  /**
   * Get platform capability percentage
   */
  getCapabilityPercentage(): number {
    const configuredServices = this.services.filter(service => service.configured).length;
    return Math.round((configuredServices / this.services.length) * 100);
  }

  /**
   * Get human-readable platform status
   */
  getPlatformStatus(): {
    level: 'production' | 'development' | 'broken';
    message: string;
    capabilities: string[];
    missingServices: string[];
  } {
    const configured = this.services.filter(service => service.configured);
    const missing = this.services.filter(service => !service.configured);
    const requiredMissing = missing.filter(service => service.required);

    if (requiredMissing.length > 0) {
      return {
        level: 'broken',
        message: `Critical services missing: ${requiredMissing.map(s => s.name).join(', ')}`,
        capabilities: configured.map(s => s.name),
        missingServices: requiredMissing.map(s => s.name)
      };
    }

    if (missing.length === 0) {
      return {
        level: 'production',
        message: 'All services configured - Platform production-ready',
        capabilities: configured.map(s => s.name),
        missingServices: []
      };
    }

    return {
      level: 'development',
      message: `Core services working - ${missing.length} optional services missing`,
      capabilities: configured.map(s => s.name),
      missingServices: missing.map(s => s.name)
    };
  }

  /**
   * Get configuration instructions for missing services
   */
  getConfigurationInstructions(): { service: string; instruction: string }[] {
    return this.services
      .filter(service => !service.configured && service.configHint)
      .map(service => ({
        service: service.name,
        instruction: service.configHint!
      }));
  }

  /**
   * Log configuration status to console
   */
  logConfigurationStatus(): void {
    const status = this.getPlatformStatus();
    
    console.group('🔧 Environment Configuration Status');
    logger.info(`Level: ${status.level.toUpperCase()}`);
    logger.info(`Message: ${status.message}`);
    logger.info(`Capability: ${this.getCapabilityPercentage()}%`);
    
    if (status.capabilities.length > 0) {
      console.group('✅ Configured Services:');
      status.capabilities.forEach(service => logger.info(`  • ${service}`));
      console.groupEnd();
    }
    
    if (status.missingServices.length > 0) {
      console.group('❌ Missing Services:');
      status.missingServices.forEach(service => {
        const serviceInfo = this.services.find(s => s.name === service);
        logger.info(`  • ${service} ${serviceInfo?.required ? '(REQUIRED)' : '(optional)'}`);
        if (serviceInfo?.configHint) {
          logger.info(`    ${serviceInfo.configHint}`);
        }
      });
      console.groupEnd();
    }
    
    console.groupEnd();
  }

  /**
   * Throw error if production requirements not met
   */
  validateForProduction(): void {
    if (!this.isProductionReady()) {
      const requiredMissing = this.services
        .filter(service => service.required && !service.configured)
        .map(service => service.name);
      
      throw new Error(
        `Production requirements not met. Missing required services: ${requiredMissing.join(', ')}\n\n` +
        'Please configure the following environment variables:\n' +
        this.getConfigurationInstructions()
          .filter(instruction => requiredMissing.includes(instruction.service))
          .map(instruction => `- ${instruction.service}: ${instruction.instruction}`)
          .join('\n')
      );
    }
  }

  /**
   * Get current environment configuration (safe for logging)
   */
  getSafeConfig(): Record<string, string | boolean> {
    return {
      supabaseConfigured: !!this.config.supabaseUrl && !!this.config.supabaseAnonKey,
      openaiConfigured: !!this.config.openaiApiKey,
      paypalConfigured: !!this.config.paypalClientId,
      paypalEnvironment: this.config.paypalEnvironment || 'not-set',
      printifyConfigured: !!this.config.printifyApiKey,
      platformLevel: this.getPlatformStatus().level,
      capabilityPercentage: this.getCapabilityPercentage()
    };
  }
}

// Export singleton instance
export const environmentValidator = new EnvironmentValidator();

// Export utilities
export { EnvironmentValidator };
export type { ServiceStatus, EnvironmentConfig };
// Configuration management for Promptheos AI services

export interface AIServiceConfig {
  name: string
  enabled: boolean
  apiKey?: string
  baseUrl?: string
  model?: string
  priority: number
  rateLimits: {
    requestsPerMinute: number
    requestsPerHour: number
    requestsPerDay: number
  }
  capabilities: {
    maxWidth: number
    maxHeight: number
    supportedFormats: string[]
    qualityOptions: string[]
  }
}

export class ConfigManager {
  private static instance: ConfigManager
  private config: Map<string, Record<string, unknown>> = new Map()

  private constructor() {
    this.loadConfiguration()
  }

  static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager()
    }
    return ConfigManager.instance
  }

  private loadConfiguration() {
    // Load environment variables with validation
    this.config.set('environment', Deno.env.get('DENO_ENV') || 'development')
    this.config.set('debug', Deno.env.get('DEBUG') === 'true')
    
    // Supabase configuration
    this.config.set('supabase', {
      url: Deno.env.get('SUPABASE_URL'),
      anonKey: Deno.env.get('SUPABASE_ANON_KEY'),
      serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    })

    // AI Services configuration
    this.loadAIServiceConfigs()

    // Mockup services configuration
    this.loadMockupServiceConfigs()

    // Printify POD configuration
    this.loadPrintifyConfig()

    // Background removal services configuration
    this.loadBackgroundRemovalConfigs()

    // Storage configuration
    this.loadStorageConfig()

    // Rate limiting configuration
    this.loadRateLimitConfig()
  }

  private loadAIServiceConfigs() {
    const aiServices: Record<string, AIServiceConfig> = {
      openai: {
        name: 'OpenAI DALL-E 3',
        enabled: !!Deno.env.get('OPENAI_API_KEY'),
        apiKey: Deno.env.get('OPENAI_API_KEY'),
        baseUrl: 'https://api.openai.com/v1',
        model: 'dall-e-3',
        priority: 1,
        rateLimits: {
          requestsPerMinute: 5,
          requestsPerHour: 50,
          requestsPerDay: 200
        },
        capabilities: {
          maxWidth: 1024,
          maxHeight: 1024,
          supportedFormats: ['png'],
          qualityOptions: ['standard', 'hd']
        }
      },
      replicate: {
        name: 'Replicate Flux Pro',
        enabled: !!Deno.env.get('REPLICATE_API_TOKEN'),
        apiKey: Deno.env.get('REPLICATE_API_TOKEN'),
        baseUrl: 'https://api.replicate.com/v1',
        model: 'black-forest-labs/flux-pro',
        priority: 2,
        rateLimits: {
          requestsPerMinute: 10,
          requestsPerHour: 100,
          requestsPerDay: 500
        },
        capabilities: {
          maxWidth: 1440,
          maxHeight: 1440,
          supportedFormats: ['png', 'jpg', 'webp'],
          qualityOptions: ['standard', 'hd']
        }
      },
      stability: {
        name: 'Stability AI SDXL',
        enabled: !!Deno.env.get('STABILITY_API_KEY'),
        apiKey: Deno.env.get('STABILITY_API_KEY'),
        baseUrl: 'https://api.stability.ai/v1',
        model: 'stable-diffusion-xl-1024-v1-0',
        priority: 3,
        rateLimits: {
          requestsPerMinute: 15,
          requestsPerHour: 150,
          requestsPerDay: 1000
        },
        capabilities: {
          maxWidth: 1024,
          maxHeight: 1024,
          supportedFormats: ['png', 'jpg'],
          qualityOptions: ['standard']
        }
      }
    }

    this.config.set('aiServices', aiServices)
  }

  private loadMockupServiceConfigs() {
    const mockupServices = {
      bannerbear: {
        name: 'Bannerbear',
        enabled: !!Deno.env.get('BANNERBEAR_API_KEY'),
        apiKey: Deno.env.get('BANNERBEAR_API_KEY'),
        baseUrl: 'https://api.bannerbear.com/v2',
        priority: 1,
        rateLimits: {
          requestsPerMinute: 30,
          requestsPerHour: 500,
          requestsPerDay: 2000
        }
      },
      photopea: {
        name: 'Photopea Canvas',
        enabled: !!Deno.env.get('PHOTOPEA_API_KEY'),
        apiKey: Deno.env.get('PHOTOPEA_API_KEY'),
        baseUrl: 'https://api.photopea.com/v1',
        priority: 2,
        rateLimits: {
          requestsPerMinute: 20,
          requestsPerHour: 200,
          requestsPerDay: 1000
        }
      }
    }

    this.config.set('mockupServices', mockupServices)
  }

  private loadPrintifyConfig() {
    const printifyConfig = {
      enabled: !!Deno.env.get('PRINTIFY_API_TOKEN'),
      apiKey: Deno.env.get('PRINTIFY_API_TOKEN'),
      baseUrl: 'https://api.printify.com/v1',
      shopId: Deno.env.get('PRINTIFY_SHOP_ID'),
      rateLimits: {
        requestsPerMinute: 120,
        requestsPerHour: 2000,
        requestsPerDay: 10000
      },
      features: {
        mockupGeneration: true,
        productCreation: true,
        orderProcessing: true,
        webhooks: true
      },
      costs: {
        mockups: 0, // Free with Printify
        imageUploads: 0, // Free with Printify
        orderProcessing: 0 // Only product costs apply
      }
    }

    this.config.set('printify', printifyConfig)
  }

  private loadBackgroundRemovalConfigs() {
    const backgroundRemovalServices = {
      removebg: {
        name: 'Remove.bg',
        enabled: !!Deno.env.get('REMOVEBG_API_KEY'),
        apiKey: Deno.env.get('REMOVEBG_API_KEY'),
        baseUrl: 'https://api.remove.bg/v1.0',
        priority: 1,
        cost: 0.20,
        rateLimits: {
          requestsPerMinute: 10,
          requestsPerHour: 100,
          requestsPerDay: 500
        }
      },
      clipdrop: {
        name: 'ClipDrop Background Removal',
        enabled: !!Deno.env.get('CLIPDROP_API_KEY'),
        apiKey: Deno.env.get('CLIPDROP_API_KEY'),
        baseUrl: 'https://clipdrop-api.co',
        priority: 2,
        cost: 0.02,
        rateLimits: {
          requestsPerMinute: 20,
          requestsPerHour: 300,
          requestsPerDay: 1000
        }
      },
      adobe: {
        name: 'Adobe Photoshop API',
        enabled: !!(Deno.env.get('ADOBE_API_KEY') && Deno.env.get('ADOBE_CLIENT_ID')),
        apiKey: Deno.env.get('ADOBE_API_KEY'),
        clientId: Deno.env.get('ADOBE_CLIENT_ID'),
        baseUrl: 'https://image.adobe.io',
        priority: 3,
        cost: 0.10,
        rateLimits: {
          requestsPerMinute: 5,
          requestsPerHour: 50,
          requestsPerDay: 200
        }
      }
    }

    this.config.set('backgroundRemovalServices', backgroundRemovalServices)
  }

  private loadStorageConfig() {
    const storage = {
      buckets: {
        designAssets: 'design-assets',
        mockupImages: 'mockup-images',
        userUploads: 'user-uploads'
      },
      limits: {
        maxFileSize: 50 * 1024 * 1024, // 50MB
        allowedMimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'],
        retentionDays: 365
      },
      cdnUrl: Deno.env.get('SUPABASE_URL') + '/storage/v1/object/public/'
    }

    this.config.set('storage', storage)
  }

  private loadRateLimitConfig() {
    const rateLimit = {
      enabled: Deno.env.get('RATE_LIMIT_ENABLED') !== 'false',
      redis: {
        url: Deno.env.get('REDIS_URL'),
        enabled: !!Deno.env.get('REDIS_URL')
      },
      fallback: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        maxRequests: 100
      }
    }

    this.config.set('rateLimit', rateLimit)
  }

  // Getter methods
  get<T>(key: string): T | undefined {
    return this.config.get(key)
  }

  getAIServices(): Record<string, AIServiceConfig> {
    return this.get('aiServices') || {}
  }

  getEnabledAIServices(): Record<string, AIServiceConfig> {
    const services = this.getAIServices()
    return Object.fromEntries(
      Object.entries(services).filter(([_, config]) => config.enabled)
    )
  }

  getPreferredAIService(): AIServiceConfig | null {
    const enabled = this.getEnabledAIServices()
    const sorted = Object.values(enabled).sort((a, b) => a.priority - b.priority)
    return sorted[0] || null
  }

  getMockupServices(): Record<string, Record<string, unknown>> {
    return this.get('mockupServices') || {}
  }

  getEnabledMockupServices(): Record<string, Record<string, unknown>> {
    const services = this.getMockupServices()
    return Object.fromEntries(
      Object.entries(services).filter(([_, config]: [string, any]) => config.enabled)
    )
  }

  getBackgroundRemovalServices(): Record<string, Record<string, unknown>> {
    return this.get('backgroundRemovalServices') || {}
  }

  getEnabledBackgroundRemovalServices(): Record<string, Record<string, unknown>> {
    const services = this.getBackgroundRemovalServices()
    return Object.fromEntries(
      Object.entries(services).filter(([_, config]: [string, any]) => config.enabled)
    )
  }

  getPrintifyConfig(): Record<string, unknown> {
    return this.get('printify')
  }

  isPrintifyEnabled(): boolean {
    const config = this.getPrintifyConfig()
    return config?.enabled === true
  }

  getStorageConfig(): Record<string, unknown> {
    return this.get('storage')
  }

  getRateLimitConfig(): Record<string, unknown> {
    return this.get('rateLimit')
  }

  // Validation methods
  validateAIServiceConfig(serviceName: string): { valid: boolean; errors: string[] } {
    const service = this.getAIServices()[serviceName]
    const errors: string[] = []

    if (!service) {
      errors.push(`Service ${serviceName} not found`)
      return { valid: false, errors }
    }

    if (!service.apiKey) {
      errors.push(`API key missing for ${serviceName}`)
    }

    if (!service.baseUrl) {
      errors.push(`Base URL missing for ${serviceName}`)
    }

    return { valid: errors.length === 0, errors }
  }

  // Health check methods
  async healthCheck(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy'
    services: Record<string, { status: string; message?: string }>
  }> {
    const services: Record<string, { status: string; message?: string }> = {}
    
    // Check AI services
    const aiServices = this.getEnabledAIServices()
    for (const [name, config] of Object.entries(aiServices)) {
      try {
        const validation = this.validateAIServiceConfig(name)
        services[`ai_${name}`] = {
          status: validation.valid ? 'healthy' : 'unhealthy',
          message: validation.errors.join(', ') || undefined
        }
      } catch (error) {
        services[`ai_${name}`] = {
          status: 'unhealthy',
          message: error.message
        }
      }
    }

    // Check mockup services
    const mockupServices = this.getEnabledMockupServices()
    for (const [name, config] of Object.entries(mockupServices)) {
      services[`mockup_${name}`] = {
        status: config.apiKey ? 'healthy' : 'unhealthy',
        message: config.apiKey ? undefined : 'API key missing'
      }
    }

    // Check storage
    const storageConfig = this.getStorageConfig()
    services.storage = {
      status: storageConfig ? 'healthy' : 'unhealthy'
    }

    // Determine overall status
    const statuses = Object.values(services).map(s => s.status)
    const unhealthyCount = statuses.filter(s => s === 'unhealthy').length
    const healthyCount = statuses.filter(s => s === 'healthy').length

    let overallStatus: 'healthy' | 'degraded' | 'unhealthy'
    if (unhealthyCount === 0) {
      overallStatus = 'healthy'
    } else if (healthyCount > unhealthyCount) {
      overallStatus = 'degraded'
    } else {
      overallStatus = 'unhealthy'
    }

    return { status: overallStatus, services }
  }

  // Environment-specific settings
  isDevelopment(): boolean {
    return this.get('environment') === 'development'
  }

  isProduction(): boolean {
    return this.get('environment') === 'production'
  }

  isDebugEnabled(): boolean {
    return this.get('debug') === true
  }

  // Configuration summary for debugging
  getConfigSummary(): Record<string, unknown> {
    const aiServices = this.getAIServices()
    const mockupServices = this.getMockupServices()

    return {
      environment: this.get('environment'),
      debug: this.get('debug'),
      aiServices: {
        available: Object.keys(aiServices),
        enabled: Object.keys(this.getEnabledAIServices()),
        preferred: this.getPreferredAIService()?.name
      },
      mockupServices: {
        available: Object.keys(mockupServices),
        enabled: Object.keys(this.getEnabledMockupServices())
      },
      printify: {
        enabled: this.isPrintifyEnabled(),
        features: this.getPrintifyConfig()?.features
      },
      storage: {
        buckets: this.getStorageConfig()?.buckets
      }
    }
  }
}
import mixpanel from 'mixpanel-browser';

export interface AnalyticsEvent {
  event: string;
  properties?: Record<string, any>;
  timestamp?: Date;
}

export interface UserProfile {
  user_id: string;
  email?: string;
  name?: string;
  created_at?: string;
  subscription_plan?: string;
  design_count?: number;
  last_active?: string;
}

export interface ConversionFunnel {
  step: string;
  timestamp: Date;
  properties?: Record<string, any>;
}

export interface DesignMetrics {
  design_id: string;
  design_type: 'text' | 'image' | 'logo' | 'background';
  creation_time: number; // seconds
  tools_used: string[];
  ai_generations: number;
  export_format?: string;
  print_ready: boolean;
}

export interface PerformanceMetrics {
  page_load_time: number;
  canvas_render_time: number;
  ai_generation_time: number;
  image_upload_time: number;
  api_response_time: Record<string, number>;
}

export class AnalyticsService {
  private projectToken: string;
  private isInitialized: boolean = false;
  private userId: string | null = null;
  private sessionId: string;
  private startTime: Date;

  constructor() {
    this.projectToken = process.env.VITE_MIXPANEL_PROJECT_TOKEN || '';
    this.sessionId = this.generateSessionId();
    this.startTime = new Date();
    
    if (this.projectToken) {
      this.initialize();
    } else {
      console.warn('Mixpanel project token not configured. Analytics will be disabled.');
    }
  }

  /**
   * Initialize Mixpanel
   */
  private initialize(): void {
    try {
      mixpanel.init(this.projectToken, {
        debug: process.env.NODE_ENV === 'development',
        track_pageview: true,
        persistence: 'localStorage',
        api_host: 'https://api.mixpanel.com',
        property_blacklist: ['$current_url', '$initial_referrer', '$initial_referring_domain'],
        batch_requests: true,
        batch_size: 50,
        batch_flush_interval_ms: 5000
      });

      this.isInitialized = true;
      console.log('Analytics service initialized');
    } catch (error) {
      console.error('Failed to initialize analytics:', error);
    }
  }

  /**
   * Set user identity
   */
  identify(userId: string, traits: Partial<UserProfile> = {}) {
    if (!this.isEnabled) return;

    try {
      // Fix the subscription_date typo
      const cleanedTraits = { ...traits };
      if ((cleanedTraits as any).subscription_date) {
        // Convert subscription_date to subscription_plan or remove it
        delete (cleanedTraits as any).subscription_date;
      }

      if (this.mixpanel) {
        this.mixpanel.identify(userId);
        this.mixpanel.people.set(cleanedTraits);
      }

      // Set user properties for Google Analytics
      if (typeof gtag !== 'undefined') {
        gtag('config', this.GA_MEASUREMENT_ID, {
          user_id: userId,
          custom_map: cleanedTraits
        });
      }
    } catch (error) {
      console.warn('Analytics identify error:', error);
    }
  }

  /**
   * Track event
   */
  track(event: string, properties?: Record<string, any>): void {
    if (!this.isInitialized) return;

    const eventProperties = {
      ...properties,
      session_id: this.sessionId,
      user_id: this.userId,
      timestamp: new Date().toISOString(),
      platform: 'web',
      user_agent: navigator.userAgent,
      screen_resolution: `${screen.width}x${screen.height}`,
      viewport_size: `${window.innerWidth}x${window.innerHeight}`
    };

    mixpanel.track(event, eventProperties);
  }

  /**
   * Set user properties
   */
  setUserProperties(properties: Partial<UserProfile>): void {
    if (!this.isInitialized) return;

    mixpanel.people.set(properties);
  }

  /**
   * Increment user property
   */
  incrementUserProperty(property: string, value: number = 1): void {
    if (!this.isInitialized) return;

    mixpanel.people.increment(property, value);
  }

  /**
   * Track page view
   */
  trackPageView(pageName: string, properties?: Record<string, any>): void {
    this.track('Page Viewed', {
      page_name: pageName,
      url: window.location.href,
      referrer: document.referrer,
      ...properties
    });
  }

  /**
   * Track design creation events
   */
  trackDesignCreated(metrics: DesignMetrics): void {
    this.track('Design Created', {
      design_id: metrics.design_id,
      design_type: metrics.design_type,
      creation_time: metrics.creation_time,
      tools_used: metrics.tools_used,
      ai_generations: metrics.ai_generations,
      export_format: metrics.export_format,
      print_ready: metrics.print_ready
    });

    // Increment user's design count
    this.incrementUserProperty('design_count');
    this.setUserProperties({ last_active: new Date().toISOString() });
  }

  /**
   * Track AI generation events
   */
  trackAIGeneration(type: 'text' | 'image' | 'logo' | 'background', prompt: string, success: boolean, duration?: number): void {
    this.track('AI Generation', {
      generation_type: type,
      prompt_length: prompt.length,
      success: success,
      duration_ms: duration,
      prompt_keywords: this.extractKeywords(prompt)
    });

    if (success) {
      this.incrementUserProperty('ai_generations_count');
    }
  }

  /**
   * Track conversion funnel
   */
  trackFunnelStep(step: string, properties?: Record<string, any>): void {
    this.track('Funnel Step', {
      funnel_step: step,
      session_duration: Date.now() - this.startTime.getTime(),
      ...properties
    });
  }

  /**
   * Track feature usage
   */
  trackFeatureUsage(feature: string, action: string, properties?: Record<string, any>): void {
    this.track('Feature Used', {
      feature_name: feature,
      feature_action: action,
      ...properties
    });
  }

  /**
   * Track performance metrics
   */
  trackPerformance(metrics: Partial<PerformanceMetrics>): void {
    this.track('Performance Metrics', {
      ...metrics,
      browser: navigator.userAgent,
      connection_type: (navigator as any)?.connection?.effectiveType || 'unknown'
    });
  }

  /**
   * Track error events
   */
  trackError(error: Error, context?: Record<string, any>): void {
    this.track('Error Occurred', {
      error_message: error.message,
      error_stack: error.stack,
      error_name: error.name,
      ...context
    });
  }

  /**
   * Track voice command usage
   */
  trackVoiceCommand(command: string, success: boolean, confidence?: number): void {
    this.track('Voice Command', {
      command: command,
      success: success,
      confidence: confidence,
      command_length: command.length,
      command_words: command.split(' ').length
    });
  }

  /**
   * Track canvas operations
   */
  trackCanvasOperation(operation: string, objectType?: string, duration?: number): void {
    this.track('Canvas Operation', {
      operation: operation,
      object_type: objectType,
      duration_ms: duration
    });
  }

  /**
   * Track export/download events
   */
  trackExport(format: string, size: { width: number; height: number }, fileSize?: number): void {
    this.track('Design Exported', {
      export_format: format,
      canvas_width: size.width,
      canvas_height: size.height,
      file_size_bytes: fileSize,
      aspect_ratio: (size.width / size.height).toFixed(2)
    });
  }

  /**
   * Track user engagement
   */
  trackEngagement(action: 'scroll' | 'click' | 'hover' | 'focus', element?: string): void {
    this.track('User Engagement', {
      engagement_type: action,
      element: element,
      page_time: Date.now() - this.startTime.getTime()
    });
  }

  /**
   * Track subscription events
   */
  trackSubscription(action: 'viewed' | 'started' | 'completed' | 'cancelled', plan?: string): void {
    this.track('Subscription Event', {
      subscription_action: action,
      plan: plan
    });

    if (action === 'completed' && plan) {
      this.setUserProperties({
        subscription_plan: plan,
        subscription_date: new Date().toISOString()
      });
    }
  }

  /**
   * Track A/B test events
   */
  trackABTest(testName: string, variant: string, action: 'viewed' | 'converted'): void {
    this.track('AB Test', {
      test_name: testName,
      variant: variant,
      action: action
    });
  }

  /**
   * Create conversion funnel
   */
  createFunnel(funnelName: string): {
    step: (stepName: string, properties?: Record<string, any>) => void;
    complete: (properties?: Record<string, any>) => void;
  } {
    let currentStep = 0;
    
    return {
      step: (stepName: string, properties?: Record<string, any>) => {
        currentStep++;
        this.track(`${funnelName} - ${stepName}`, {
          funnel_name: funnelName,
          funnel_step: currentStep,
          step_name: stepName,
          ...properties
        });
      },
      complete: (properties?: Record<string, any>) => {
        this.track(`${funnelName} - Completed`, {
          funnel_name: funnelName,
          total_steps: currentStep,
          completion_time: Date.now() - this.startTime.getTime(),
          ...properties
        });
      }
    };
  }

  /**
   * Track user session duration
   */
  trackSessionEnd(): void {
    const sessionDuration = Date.now() - this.startTime.getTime();
    
    this.track('Session Ended', {
      session_duration: sessionDuration,
      session_id: this.sessionId
    });
  }

  /**
   * Get user analytics
   */
  getUserAnalytics(): Promise<any> {
    return new Promise((resolve) => {
      if (!this.isInitialized) {
        resolve({});
        return;
      }

      // This would typically call Mixpanel's query API
      // For now, return basic session info
      resolve({
        session_id: this.sessionId,
        user_id: this.userId,
        session_start: this.startTime,
        session_duration: Date.now() - this.startTime.getTime()
      });
    });
  }

  /**
   * Set up automatic tracking
   */
  setupAutoTracking(): void {
    if (!this.isInitialized) return;

    // Track page visibility changes
    document.addEventListener('visibilitychange', () => {
      this.track('Page Visibility Changed', {
        visibility_state: document.visibilityState
      });
    });

    // Track window beforeunload
    window.addEventListener('beforeunload', () => {
      this.trackSessionEnd();
    });

    // Track scroll depth
    let maxScrollDepth = 0;
    window.addEventListener('scroll', () => {
      const scrollDepth = Math.round((window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100);
      if (scrollDepth > maxScrollDepth) {
        maxScrollDepth = scrollDepth;
        if (scrollDepth % 25 === 0) { // Track at 25%, 50%, 75%, 100%
          this.track('Scroll Depth', {
            scroll_depth: scrollDepth
          });
        }
      }
    });

    // Track time on page intervals
    setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.track('Time on Page', {
          time_on_page: Date.now() - this.startTime.getTime()
        });
      }
    }, 30000); // Every 30 seconds
  }

  /**
   * Check if analytics is enabled
   */
  isEnabled(): boolean {
    return this.isInitialized;
  }

  /**
   * Generate session ID
   */
  private generateSessionId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * Extract keywords from prompt
   */
  private extractKeywords(prompt: string): string[] {
    const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
    return prompt
      .toLowerCase()
      .split(/\W+/)
      .filter(word => word.length > 2 && !stopWords.includes(word))
      .slice(0, 10); // Top 10 keywords
  }
}

export const analyticsService = new AnalyticsService();

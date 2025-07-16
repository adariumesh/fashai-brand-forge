/**
 * Production-grade logging service
 * Replaces console.log statements with structured logging
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: Date;
  context?: Record<string, unknown>;
  userId?: string;
  sessionId?: string;
}

class Logger {
  private level: LogLevel;
  private isDevelopment: boolean;

  constructor() {
    this.isDevelopment = import.meta.env.DEV;
    this.level = this.isDevelopment ? LogLevel.DEBUG : LogLevel.INFO;
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.level;
  }

  private formatMessage(entry: LogEntry): string {
    const timestamp = entry.timestamp.toISOString();
    const levelName = LogLevel[entry.level];
    const contextStr = entry.context ? ` | ${JSON.stringify(entry.context)}` : '';
    const userStr = entry.userId ? ` | User: ${entry.userId}` : '';
    
    return `[${timestamp}] ${levelName}: ${entry.message}${contextStr}${userStr}`;
  }

  private log(level: LogLevel, message: string, context?: Record<string, unknown>): void {
    if (!this.shouldLog(level)) return;

    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date(),
      context,
      userId: this.getCurrentUserId(),
      sessionId: this.getSessionId(),
    };

    // In development, use console
    if (this.isDevelopment) {
      const formatted = this.formatMessage(entry);
      switch (level) {
        case LogLevel.DEBUG:
          console.debug(formatted);
          break;
        case LogLevel.INFO:
          console.info(formatted);
          break;
        case LogLevel.WARN:
          console.warn(formatted);
          break;
        case LogLevel.ERROR:
          console.error(formatted);
          break;
      }
      return;
    }

    // In production, send to logging service
    this.sendToLoggingService(entry);
  }

  private getCurrentUserId(): string | undefined {
    // Get from auth context or localStorage
    try {
      const user = localStorage.getItem('auth-user');
      return user ? JSON.parse(user).id : undefined;
    } catch {
      return undefined;
    }
  }

  private getSessionId(): string {
    // Get or create session ID
    let sessionId = sessionStorage.getItem('session-id');
    if (!sessionId) {
      sessionId = crypto.randomUUID();
      sessionStorage.setItem('session-id', sessionId);
    }
    return sessionId;
  }

  private async sendToLoggingService(entry: LogEntry): Promise<void> {
    try {
      // Only send to external logging service if endpoint is configured
      if (import.meta.env.VITE_LOGGING_ENDPOINT) {
        await fetch(import.meta.env.VITE_LOGGING_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(entry),
        });
      } else {
        // Fallback to console if no external logging service configured
        console.log(this.formatMessage(entry));
      }
    } catch (error) {
      // Fallback to console in production if logging service fails
      console.error('Failed to send log to service:', error);
      console.log(this.formatMessage(entry));
    }
  }

  // Public logging methods
  debug(message: string, context?: Record<string, unknown>): void {
    this.log(LogLevel.DEBUG, message, context);
  }

  info(message: string, context?: Record<string, unknown>): void {
    this.log(LogLevel.INFO, message, context);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.log(LogLevel.WARN, message, context);
  }

  error(message: string, context?: Record<string, unknown>): void {
    this.log(LogLevel.ERROR, message, context);
  }

  // Business-specific logging methods
  business(event: string, data?: Record<string, unknown>): void {
    this.info(`BUSINESS: ${event}`, { 
      type: 'business_event',
      event,
      ...data 
    });
  }

  performance(metric: string, value: number, unit: string = 'ms'): void {
    this.info(`PERFORMANCE: ${metric}`, {
      type: 'performance_metric',
      metric,
      value,
      unit,
    });
  }

  conversion(step: string, data?: Record<string, unknown>): void {
    this.info(`CONVERSION: ${step}`, {
      type: 'conversion_funnel',
      step,
      ...data,
    });
  }

  security(event: string, severity: 'low' | 'medium' | 'high', data?: Record<string, unknown>): void {
    this.warn(`SECURITY: ${event}`, {
      type: 'security_event',
      event,
      severity,
      ...data,
    });
  }
}

// Create singleton instance
export const logger = new Logger();

// Legacy console replacement functions for gradual migration
export const log = {
  debug: (message: string, ...args: unknown[]) => logger.debug(message, { args }),
  info: (message: string, ...args: unknown[]) => logger.info(message, { args }),
  warn: (message: string, ...args: unknown[]) => logger.warn(message, { args }),
  error: (message: string, ...args: unknown[]) => logger.error(message, { args }),
  
  // Business-specific shortcuts
  business: logger.business.bind(logger),
  performance: logger.performance.bind(logger),
  conversion: logger.conversion.bind(logger),
  security: logger.security.bind(logger),
};

// Production console override (disabled during development recovery)
if (!import.meta.env.DEV && import.meta.env.VITE_OVERRIDE_CONSOLE === 'true') {
  // Override console methods in production only if explicitly enabled
  const originalConsole = { ...console };
  
  console.log = (...args: unknown[]) => logger.info(String(args[0]), { args: args.slice(1) });
  console.info = (...args: unknown[]) => logger.info(String(args[0]), { args: args.slice(1) });
  console.warn = (...args: unknown[]) => logger.warn(String(args[0]), { args: args.slice(1) });
  console.error = (...args: unknown[]) => logger.error(String(args[0]), { args: args.slice(1) });
  console.debug = (...args: unknown[]) => logger.debug(String(args[0]), { args: args.slice(1) });
  
  // Keep original methods for internal use
  (window as any).__originalConsole = originalConsole;
}

export default logger;
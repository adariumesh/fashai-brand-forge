import { supabase } from '@/integrations/supabase/client';
import { SupabaseErrorHandler } from './errorRecovery';
import { logger } from '@/utils/logger';

interface ConnectionHealth {
  isConnected: boolean;
  lastCheckTime: number;
  responseTime: number;
  errorCount: number;
  consecutiveFailures: number;
  status: 'healthy' | 'degraded' | 'down';
}

interface MonitorOptions {
  checkInterval: number;
  healthCheckTimeout: number;
  maxConsecutiveFailures: number;
  onStatusChange?: (health: ConnectionHealth) => void;
  onError?: (error: Error) => void;
}

export class SupabaseMonitor {
  private health: ConnectionHealth = {
    isConnected: false,
    lastCheckTime: 0,
    responseTime: 0,
    errorCount: 0,
    consecutiveFailures: 0,
    status: 'down'
  };

  private options: MonitorOptions;
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(options: Partial<MonitorOptions> = {}) {
    this.options = {
      checkInterval: 30000, // 30 seconds
      healthCheckTimeout: 5000, // 5 seconds
      maxConsecutiveFailures: 3,
      ...options
    };
  }

  async performHealthCheck(): Promise<ConnectionHealth> {
    const startTime = Date.now();
    
    try {
      // Simple query to test connection
      const { data, error } = await Promise.race([
        supabase.from('saved_designs').select('count', { count: 'exact', head: true }).limit(1),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Health check timeout')), this.options.healthCheckTimeout)
        )
      ]);

      const responseTime = Date.now() - startTime;

      if (error) {
        throw error;
      }

      // Success
      this.health = {
        isConnected: true,
        lastCheckTime: Date.now(),
        responseTime,
        errorCount: this.health.errorCount,
        consecutiveFailures: 0,
        status: responseTime > 2000 ? 'degraded' : 'healthy'
      };

      logger.info('✅ Supabase health check passed', {
        responseTime: `${responseTime}ms`,
        status: this.health.status
      });

    } catch (error) {
      const responseTime = Date.now() - startTime;
      this.health = {
        isConnected: false,
        lastCheckTime: Date.now(),
        responseTime,
        errorCount: this.health.errorCount + 1,
        consecutiveFailures: this.health.consecutiveFailures + 1,
        status: 'down'
      };

      console.warn('❌ Supabase health check failed', {
        error: error.message,
        responseTime: `${responseTime}ms`,
        consecutiveFailures: this.health.consecutiveFailures
      });

      SupabaseErrorHandler.logSupabaseError(error, 'health check');
      
      if (this.options.onError) {
        this.options.onError(error as Error);
      }
    }

    // Notify status change if callback provided
    if (this.options.onStatusChange) {
      this.options.onStatusChange(this.health);
    }

    return this.health;
  }

  start(): void {
    if (this.isRunning) {
      console.warn('Supabase monitor is already running');
      return;
    }

    this.isRunning = true;
    logger.info('🔍 Starting Supabase connection monitor');

    // Perform initial health check
    this.performHealthCheck();

    // Set up recurring health checks
    this.intervalId = setInterval(() => {
      this.performHealthCheck();
    }, this.options.checkInterval);
  }

  stop(): void {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    logger.info('🛑 Stopped Supabase connection monitor');
  }

  getHealth(): ConnectionHealth {
    return { ...this.health };
  }

  isHealthy(): boolean {
    return this.health.isConnected && this.health.status !== 'down';
  }

  getStatus(): 'healthy' | 'degraded' | 'down' {
    return this.health.status;
  }

  async testDatabaseOperations(): Promise<{
    read: boolean;
    write: boolean;
    auth: boolean;
    details: Record<string, any>;
  }> {
    const results = {
      read: false,
      write: false,
      auth: false,
      details: {} as Record<string, any>
    };

    // Test read operation
    try {
      const { data, error } = await supabase
        .from('saved_designs')
        .select('id')
        .limit(1);
      
      if (!error) {
        results.read = true;
        results.details.read = 'Success';
      } else {
        results.details.read = error.message;
      }
    } catch (error) {
      results.details.read = (error as Error).message;
    }

    // Test auth operation
    try {
      const { data, error } = await supabase.auth.getUser();
      
      if (!error) {
        results.auth = true;
        results.details.auth = 'Success';
      } else {
        results.details.auth = error.message;
      }
    } catch (error) {
      results.details.auth = (error as Error).message;
    }

    // Test write operation (only if authenticated)
    if (results.auth) {
      try {
        // Try to insert a test record
        const testRecord = {
          user_id: '00000000-0000-0000-0000-000000000000', // Dummy UUID
          design_name: 'connection_test',
          canvas_data: {},
          tags: ['test'],
          is_public: false
        };

        const { error } = await supabase
          .from('saved_designs')
          .insert(testRecord)
          .select()
          .single();

        if (!error) {
          results.write = true;
          results.details.write = 'Success';
          
          // Clean up test record
          await supabase
            .from('saved_designs')
            .delete()
            .eq('design_name', 'connection_test')
            .eq('user_id', testRecord.user_id);
        } else {
          results.details.write = error.message;
        }
      } catch (error) {
        results.details.write = (error as Error).message;
      }
    } else {
      results.details.write = 'Skipped (not authenticated)';
    }

    return results;
  }
}

// Global monitor instance
export const supabaseMonitor = new SupabaseMonitor({
  checkInterval: 60000, // Check every minute
  healthCheckTimeout: 8000, // 8 second timeout
  maxConsecutiveFailures: 3,
  onStatusChange: (health) => {
    // Log significant status changes
    if (health.consecutiveFailures >= 3) {
      console.error('🚨 Supabase connection appears to be down - implementing fallback measures');
    } else if (health.status === 'healthy' && health.consecutiveFailures === 0) {
      logger.info('✅ Supabase connection restored');
    }
  },
  onError: (error) => {
    // Could integrate with error reporting service here
    console.error('Supabase monitor error:', error);
  }
});

// Auto-start monitor in browser environment
if (typeof window !== 'undefined') {
  // Start monitoring after a short delay to allow app initialization
  setTimeout(() => {
    supabaseMonitor.start();
  }, 2000);
  
  // Clean up on page unload
  window.addEventListener('beforeunload', () => {
    supabaseMonitor.stop();
  });
}

export default SupabaseMonitor;
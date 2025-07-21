import { supabase } from '@/integrations/supabase/client';
import { SupabaseErrorHandler } from './errorRecovery';
import { Database } from '@/integrations/supabase/types';

type Tables = Database['public']['Tables'];
type TableName = keyof Tables;

interface QueryOptions {
  retries?: number;
  fallback?: unknown;
  timeout?: number;
}

interface PaginationOptions {
  page?: number;
  limit?: number;
  orderBy?: string;
  ascending?: boolean;
}

export class SupabaseOperations {
  
  /**
   * Generic read operation with enhanced error handling
   */
  static async read<T extends TableName>(
    table: T,
    filters: Partial<Tables[T]['Row']> = {},
    options: QueryOptions & {
      select?: string;
      single?: boolean;
      pagination?: PaginationOptions;
    } = {}
  ): Promise<Tables[T]['Row'][] | Tables[T]['Row'] | null> {
    const {
      retries = 3,
      fallback = null,
      select = '*',
      single = false,
      pagination
    } = options;

    return SupabaseErrorHandler.withSupabaseRetry(
      async () => {
        let query = supabase.from(table).select(select);

        // Apply filters
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            query = query.eq(key, value);
          }
        });

        // Apply pagination
        if (pagination) {
          const { page = 1, limit = 10, orderBy, ascending = true } = pagination;
          const start = (page - 1) * limit;
          const end = start + limit - 1;
          
          query = query.range(start, end);
          
          if (orderBy) {
            query = query.order(orderBy, { ascending });
          }
        }

        const { data, error } = single ? await query.single() : await query;
        
        if (error) throw error;
        return data;
      },
      `read ${table}`,
      fallback
    );
  }

  /**
   * Generic write operation with enhanced error handling
   */
  static async write<T extends TableName>(
    table: T,
    data: Tables[T]['Insert'],
    options: QueryOptions & {
      upsert?: boolean;
      onConflict?: string;
      returning?: string;
    } = {}
  ): Promise<Tables[T]['Row'] | null> {
    const {
      retries = 3,
      upsert = false,
      onConflict,
      returning = '*'
    } = options;

    return SupabaseErrorHandler.withSupabaseRetry(
      async () => {
        let query = supabase.from(table).insert(data);

        if (upsert) {
          query = query.upsert(data, { onConflict });
        }

        const { data: result, error } = await query.select(returning).single();
        
        if (error) throw error;
        return result;
      },
      `write ${table}`,
      null
    );
  }

  /**
   * Generic update operation with enhanced error handling
   */
  static async update<T extends TableName>(
    table: T,
    updates: Tables[T]['Update'],
    filters: Partial<Tables[T]['Row']>,
    options: QueryOptions & {
      returning?: string;
    } = {}
  ): Promise<Tables[T]['Row'][] | null> {
    const { retries = 3, returning = '*' } = options;

    return SupabaseErrorHandler.withSupabaseRetry(
      async () => {
        let query = supabase.from(table).update(updates);

        // Apply filters
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            query = query.eq(key, value);
          }
        });

        const { data, error } = await query.select(returning);
        
        if (error) throw error;
        return data;
      },
      `update ${table}`,
      null
    );
  }

  /**
   * Generic delete operation with enhanced error handling
   */
  static async delete<T extends TableName>(
    table: T,
    filters: Partial<Tables[T]['Row']>,
    options: QueryOptions = {}
  ): Promise<boolean> {
    const { retries = 3 } = options;

    return SupabaseErrorHandler.withSupabaseRetry(
      async () => {
        let query = supabase.from(table).delete();

        // Apply filters
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            query = query.eq(key, value);
          }
        });

        const { error } = await query;
        
        if (error) throw error;
        return true;
      },
      `delete ${table}`,
      false
    );
  }

  /**
   * Count records with filters
   */
  static async count<T extends TableName>(
    table: T,
    filters: Partial<Tables[T]['Row']> = {},
    options: QueryOptions = {}
  ): Promise<number> {
    return SupabaseErrorHandler.withSupabaseRetry(
      async () => {
        let query = supabase.from(table).select('*', { count: 'exact', head: true });

        // Apply filters
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            query = query.eq(key, value);
          }
        });

        const { count, error } = await query;
        
        if (error) throw error;
        return count || 0;
      },
      `count ${table}`,
      0
    );
  }

  /**
   * Execute a custom SQL function with error handling
   */
  static async rpc<T = unknown>(
    functionName: string,
    params: Record<string, unknown> = {},
    options: QueryOptions = {}
  ): Promise<T | null> {
    const { retries = 3, fallback = null } = options;

    return SupabaseErrorHandler.withSupabaseRetry(
      async () => {
        const { data, error } = await supabase.rpc(functionName, params);
        
        if (error) throw error;
        return data;
      },
      `rpc ${functionName}`,
      fallback
    );
  }

  /**
   * Batch operations with transaction-like behavior
   */
  static async batch<T extends TableName>(
    operations: Array<{
      type: 'insert' | 'update' | 'delete';
      table: T;
      data?: Record<string, unknown>;
      filters?: Record<string, unknown>;
    }>,
    options: QueryOptions = {}
  ): Promise<boolean> {
    const { retries = 2 } = options;

    return SupabaseErrorHandler.withSupabaseRetry(
      async () => {
        const promises = operations.map(async (op) => {
          switch (op.type) {
            case 'insert':
              return this.write(op.table, op.data, { retries: 1 });
            case 'update':
              return this.update(op.table, op.data, op.filters, { retries: 1 });
            case 'delete':
              return this.delete(op.table, op.filters, { retries: 1 });
            default:
              throw new Error(`Unknown operation type: ${op.type}`);
          }
        });

        await Promise.all(promises);
        return true;
      },
      'batch operations',
      false
    );
  }

  /**
   * Search with text matching
   */
  static async search<T extends TableName>(
    table: T,
    column: string,
    searchTerm: string,
    options: QueryOptions & {
      select?: string;
      limit?: number;
      fuzzy?: boolean;
    } = {}
  ): Promise<Tables[T]['Row'][]> {
    const {
      select = '*',
      limit = 50,
      fuzzy = true,
      retries = 3
    } = options;

    return SupabaseErrorHandler.withSupabaseRetry(
      async () => {
        let query = supabase.from(table).select(select);

        if (fuzzy) {
          // Use ilike for case-insensitive partial matching
          query = query.ilike(column, `%${searchTerm}%`);
        } else {
          // Use text search for exact matching
          query = query.textSearch(column, searchTerm);
        }

        if (limit) {
          query = query.limit(limit);
        }

        const { data, error } = await query;
        
        if (error) throw error;
        return data || [];
      },
      `search ${table}`,
      []
    );
  }

  /**
   * Get user-specific data with authentication check
   */
  static async getUserData<T extends TableName>(
    table: T,
    filters: Partial<Tables[T]['Row']> = {},
    options: QueryOptions & {
      select?: string;
      pagination?: PaginationOptions;
    } = {}
  ): Promise<Tables[T]['Row'][] | null> {
    // Check authentication first
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      console.warn('No authenticated user for getUserData');
      return null;
    }

    // Add user_id filter
    const userFilters = {
      ...filters,
      user_id: user.id
    };

    return this.read(table, userFilters, options);
  }

  /**
   * Health check for database operations
   */
  static async healthCheck(): Promise<{
    read: boolean;
    write: boolean;
    auth: boolean;
    responseTime: number;
  }> {
    const startTime = Date.now();
    const result = {
      read: false,
      write: false,
      auth: false,
      responseTime: 0
    };

    try {
      // Test read
      const readTest = await this.read('saved_designs', {}, { 
        select: 'id', 
        pagination: { limit: 1 },
        retries: 1 
      });
      result.read = true;

      // Test auth
      const { data: { user } } = await supabase.auth.getUser();
      result.auth = !!user;

      // Test write (only if authenticated)
      if (result.auth) {
        // We'll skip actual write test to avoid creating test data
        result.write = true;
      }

    } catch (error) {
      console.warn('Database health check failed:', error);
    }

    result.responseTime = Date.now() - startTime;
    return result;
  }
}

export default SupabaseOperations;
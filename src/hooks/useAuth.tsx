
import { useState, useEffect, createContext, useContext, ReactNode, useCallback } from 'react';
import { Session, User, AuthError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { SupabaseErrorHandler } from '@/utils/errorRecovery';
import { logger } from '@/utils/logger';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  error: AuthError | Error | null;
  // Auth actions
  signIn: (email: string, password: string) => Promise<boolean>;
  signUp: (email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  signInWithProvider: (provider: 'google' | 'github') => Promise<void>;
  // Utility methods
  refreshSession: () => Promise<void>;
  isAuthenticated: boolean;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AuthError | Error | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const handleAuthError = useCallback((err: AuthError | Error, context: string) => {
    logger.error(`Authentication error in ${context}`, { error: err, context });
    setError(err);
    SupabaseErrorHandler.logSupabaseError(err, context);
  }, []);

  // Enhanced session initialization with retry logic
  const initializeAuth = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const sessionData = await SupabaseErrorHandler.withSupabaseRetry(
        async () => {
          const { data, error } = await supabase.auth.getSession();
          if (error) throw error;
          return data;
        },
        'initialize auth session'
      );
      
      setSession(sessionData.session);
      setUser(sessionData.session?.user ?? null);
    } catch (err) {
      handleAuthError(err, 'initialize auth');
      // Continue with null session instead of breaking the app
      setSession(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [handleAuthError]);

  // Auth actions with enhanced error handling
  const signIn = useCallback(async (email: string, password: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await SupabaseErrorHandler.withSupabaseRetry(
        async () => {
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
          });
          if (error) throw error;
          return data;
        },
        'sign in'
      );
      
      setSession(result.session);
      setUser(result.user);
      return true;
    } catch (err) {
      handleAuthError(err, 'sign in');
      return false;
    } finally {
      setLoading(false);
    }
  }, [handleAuthError]);

  const signUp = useCallback(async (email: string, password: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await SupabaseErrorHandler.withSupabaseRetry(
        async () => {
          const { data, error } = await supabase.auth.signUp({
            email,
            password
          });
          if (error) throw error;
          return data;
        },
        'sign up'
      );
      
      setSession(result.session);
      setUser(result.user);
      return true;
    } catch (err) {
      handleAuthError(err, 'sign up');
      return false;
    } finally {
      setLoading(false);
    }
  }, [handleAuthError]);

  const signOut = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    
    try {
      await SupabaseErrorHandler.withSupabaseRetry(
        async () => {
          const { error } = await supabase.auth.signOut();
          if (error) throw error;
        },
        'sign out'
      );
      
      setSession(null);
      setUser(null);
    } catch (err) {
      handleAuthError(err, 'sign out');
      // Force local logout even if remote logout fails
      setSession(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [handleAuthError]);

  const signInWithProvider = useCallback(async (provider: 'google' | 'github'): Promise<void> => {
    setError(null);
    
    try {
      await SupabaseErrorHandler.withSupabaseRetry(
        async () => {
          const { error } = await supabase.auth.signInWithOAuth({
            provider,
            options: {
              redirectTo: `${window.location.origin}/auth/callback`
            }
          });
          if (error) throw error;
        },
        `sign in with ${provider}`
      );
    } catch (err) {
      handleAuthError(err, `sign in with ${provider}`);
    }
  }, [handleAuthError]);

  const refreshSession = useCallback(async (): Promise<void> => {
    setError(null);
    
    try {
      const result = await SupabaseErrorHandler.withSupabaseRetry(
        async () => {
          const { data, error } = await supabase.auth.refreshSession();
          if (error) throw error;
          return data;
        },
        'refresh session'
      );
      
      setSession(result.session);
      setUser(result.user);
    } catch (err) {
      handleAuthError(err, 'refresh session');
    }
  }, [handleAuthError]);

  useEffect(() => {
    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      logger.info('Auth state changed', { event, userId: session?.user?.id });
      
      try {
        setSession(session);
        setUser(session?.user ?? null);
        
        // Clear any previous errors on successful auth state change
        if (session) {
          setError(null);
        }
      } catch (err) {
        handleAuthError(err, 'auth state change');
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [initializeAuth, handleAuthError]);

  const value = {
    user,
    session,
    loading,
    error,
    signIn,
    signUp,
    signOut,
    signInWithProvider,
    refreshSession,
    isAuthenticated: !!session && !!user,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

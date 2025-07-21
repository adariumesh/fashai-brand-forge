
import { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { StreamlinedLanding } from '@/components/landing/StreamlinedLanding';
import { usePhase1Analytics } from '@/utils/phase1Analytics';
import { Phase1CompletionSummary } from '@/components/admin/Phase1CompletionSummary';

const Index = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { getReport } = usePhase1Analytics();

  useEffect(() => {
    // Get initial session with timeout protection for preview environments
    const authTimeout = setTimeout(() => {
      console.warn('Auth session check timed out - continuing without auth');
      setLoading(false);
    }, 5000); // 5 second timeout

    const initAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        clearTimeout(authTimeout);
        
        if (error) {
          console.warn('Auth session error (non-blocking):', error.message);
        }
        
        setUser(session?.user ?? null);
        setLoading(false);
      } catch (err) {
        clearTimeout(authTimeout);
        console.warn('Auth initialization failed (non-blocking):', err);
        setLoading(false);
      }
    };

    initAuth();

    // Listen for auth changes with error handling
    let subscription: { unsubscribe: () => void } | undefined;
    try {
      const { data } = supabase.auth.onAuthStateChange(
        (event, session) => {
          setUser(session?.user ?? null);
        }
      );
      subscription = data.subscription;
    } catch (err) {
      console.warn('Auth state listener failed (non-blocking):', err);
    }

    return () => {
      clearTimeout(authTimeout);
      subscription?.unsubscribe();
    };
  }, []);

  // Phase 1 Analytics: Log current status on landing page
  useEffect(() => {
    const report = getReport();
    if (report.metrics.totalSessions > 0) {
      console.log('📈 Phase 1 Status on Landing:', {
        completionRate: `${report.metrics.completionRate.toFixed(1)}%`,
        status: report.status,
        totalSessions: report.metrics.totalSessions
      });
    }
  }, [getReport]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading Promptheos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} />
      
      {/* Phase 1 Status Summary - Development/Admin View */}
      {process.env.NODE_ENV === 'development' && (
        <div className="container mx-auto px-4 py-4">
          <Phase1CompletionSummary />
        </div>
      )}
      
      <StreamlinedLanding />
    </div>
  );
};

export default Index;

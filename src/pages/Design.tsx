import { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { UnifiedPhase1Flow } from '@/components/design/UnifiedPhase1Flow';
import { usePhase1Analytics } from '@/utils/phase1Analytics';
import { usePhase1Performance } from '@/utils/performanceMonitor';

const Design = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { startJourney } = usePhase1Analytics();
  const { startJourney: startPerformanceTracking } = usePhase1Performance();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // Phase 1 Critical: Start user journey tracking when entering design page
  useEffect(() => {
    if (!loading) {
      const sessionId = startJourney(user?.id);
      startPerformanceTracking();
      
      console.log('🎯 Phase 1 Unified Design Journey Started', {
        sessionId,
        userId: user?.id || 'anonymous',
        timestamp: new Date().toISOString()
      });
    }
  }, [loading, user, startJourney, startPerformanceTracking]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <Header user={user} />
      <UnifiedPhase1Flow />
    </div>
  );
};

export default Design;

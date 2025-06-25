
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { PromptForm } from '@/components/design/PromptForm';
import { LoadingState } from '@/components/design/LoadingState';

const Design = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
      if (!session?.user) {
        navigate('/auth');
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        if (!session?.user) {
          navigate('/auth');
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handlePromptSubmit = async (prompt: string) => {
    setIsGenerating(true);
    
    try {
      // Call Agent 1: Asset Agent
      const response = await fetch('/api/agent/create-asset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt }),
      });

      const result = await response.json();
      
      if (result.asset_url) {
        // Navigate to refine page with the asset URL
        navigate('/refine', { 
          state: { 
            assetUrl: result.asset_url, 
            prompt 
          } 
        });
      }
    } catch (error) {
      console.error('Error generating asset:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-12">
        {isGenerating ? (
          <LoadingState />
        ) : (
          <PromptForm onSubmit={handlePromptSubmit} />
        )}
      </div>
    </div>
  );
};

export default Design;

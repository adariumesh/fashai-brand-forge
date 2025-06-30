
import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { BackgroundToggle } from '@/components/refine/BackgroundToggle';
import { ImagePreview } from '@/components/refine/ImagePreview';
import { ActionButtons } from '@/components/refine/ActionButtons';

const Refine = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [darkBackground, setDarkBackground] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  const { assetUrl, prompt, designAnalysis, enhancedPrompt } = location.state || {};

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

  useEffect(() => {
    if (!assetUrl) {
      navigate('/design');
    }
  }, [assetUrl, navigate]);

  const handleProceed = () => {
    navigate('/place', { 
      state: { 
        assetUrl, 
        prompt,
        designAnalysis,
        enhancedPrompt
      } 
    });
  };

  const handleRegenerate = () => {
    navigate('/design');
  };

  if (loading) {
    return (
      <div className="min-h-screen marble-gradient divine-pattern flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-4 border-b-4 border-yellow-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen marble-gradient divine-pattern">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-slate-800 mb-4">
              Perfect Your Design
            </h1>
            <p className="text-xl text-slate-600">
              Review your design on different backgrounds
            </p>
            {prompt && (
              <div className="mt-4 bg-white/60 backdrop-blur-sm rounded-lg p-3 border border-accent marble-shadow">
                <p className="text-yellow-600 text-sm">
                  <span className="font-semibold">Your prompt:</span> "{prompt}"
                </p>
              </div>
            )}
          </div>

          <BackgroundToggle 
            darkBackground={darkBackground}
            onToggle={setDarkBackground}
          />

          <ImagePreview 
            assetUrl={assetUrl}
            darkBackground={darkBackground}
          />

          <ActionButtons 
            onProceed={handleProceed}
            onRegenerate={handleRegenerate}
          />
        </div>
      </div>
    </div>
  );
};

export default Refine;

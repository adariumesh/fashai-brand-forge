
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { PromptForm } from '@/components/design/PromptForm';
import { LoadingState } from '@/components/design/LoadingState';
import { DesignInsights } from '@/components/design/DesignInsights';
import { OnboardingTour } from '@/components/design/OnboardingTour';
import { apiClient, CreateAssetResponse } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const Design = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [designResult, setDesignResult] = useState<CreateAssetResponse | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
      if (!session?.user) {
        navigate('/auth');
      } else {
        // Check if user is new (show onboarding)
        const hasSeenOnboarding = localStorage.getItem(`promptheos_onboarding_${session.user.id}`);
        if (!hasSeenOnboarding) {
          setShowOnboarding(true);
        }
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
    setDesignResult(null);
    
    try {
      // Call Asset Agent via Supabase Edge Function
      const result = await apiClient.createAsset(prompt);
      setDesignResult(result);
      
      console.log('Design generation result:', result);
    } catch (error) {
      console.error('Error generating asset:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate design. Please try again with a different prompt.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleProceedToRefine = () => {
    if (designResult) {
      navigate('/refine', { 
        state: { 
          assetUrl: designResult.asset_url, 
          prompt: designResult.original_prompt,
          designAnalysis: designResult.design_analysis,
          enhancedPrompt: designResult.enhanced_prompt
        } 
      });
    }
  };

  const handleOnboardingComplete = () => {
    if (user) {
      localStorage.setItem(`promptheos_onboarding_${user.id}`, 'completed');
    }
    setShowOnboarding(false);
    toast({
      title: "Welcome to Promptheos!",
      description: "Ready to create amazing designs? Let's start!",
    });
  };

  const handleOnboardingSkip = () => {
    if (user) {
      localStorage.setItem(`promptheos_onboarding_${user.id}`, 'skipped');
    }
    setShowOnboarding(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen marble-gradient divine-pattern flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-4 border-b-4 border-yellow-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen marble-texture divine-pattern">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-12">
        {isGenerating ? (
          <LoadingState />
        ) : designResult ? (
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="text-center">
              <h2 className="text-4xl font-bold text-promptheos-charcoal mb-6">Divine Design Created!</h2>
              <div className="marble-texture border border-promptheos-gold/20 rounded-2xl p-8 divine-shadow">
                <img 
                  src={designResult.asset_url} 
                  alt="Generated design"
                  className="max-w-md mx-auto rounded-xl shadow-lg ring-2 ring-promptheos-gold/20"
                />
              </div>
            </div>
            
            {designResult.design_analysis && (
              <DesignInsights 
                analysis={designResult.design_analysis}
                originalPrompt={designResult.original_prompt}
                enhancedPrompt={designResult.enhanced_prompt}
                aiService={designResult.ai_service ? {
                  service: designResult.ai_service.service,
                  warning: designResult.ai_service.warning,
                  error: designResult.ai_service.error
                } : undefined}
              />
            )}
            
            <div className="flex gap-6 justify-center">
              <Button 
                onClick={() => setDesignResult(null)}
                variant="outline"
                size="lg"
                className="border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10 px-8 py-3"
              >
                Generate Another
              </Button>
              <Button 
                onClick={handleProceedToRefine}
                size="lg"
                className="gold-gradient hover:gold-glow text-promptheos-charcoal px-8 py-3 font-semibold"
              >
                Proceed to Refine
              </Button>
            </div>
          </div>
        ) : (
          <PromptForm onSubmit={handlePromptSubmit} />
        )}
      </div>
      
      {/* Onboarding Tour */}
      {showOnboarding && (
        <OnboardingTour
          onComplete={handleOnboardingComplete}
          onSkip={handleOnboardingSkip}
        />
      )}
    </div>
  );
};

export default Design;

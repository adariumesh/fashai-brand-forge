
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { SimplePromptForm } from '@/components/design/SimplePromptForm';
import { LoadingState } from '@/components/design/LoadingState';
import { DesignInsights } from '@/components/design/DesignInsights';
import { SimpleTooltip } from '@/components/design/SimpleTooltip';
import { StickyPurchaseButton } from '@/components/mobile/StickyPurchaseButton';
import { apiClient, CreateAssetResponse, QuickGenerateResponse } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const Design = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [designResult, setDesignResult] = useState<CreateAssetResponse | null>(null);
  const [quickResult, setQuickResult] = useState<QuickGenerateResponse | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  useEffect(() => {
    // Get initial session (but don't require authentication)
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
      
      // Check if user is new (show onboarding) - only for authenticated users
      if (session?.user) {
        const hasSeenOnboarding = localStorage.getItem(`promptheos_onboarding_${session.user.id}`);
        if (!hasSeenOnboarding) {
          setShowOnboarding(true);
        }
      } else {
        // Guest user - check if they've seen guest onboarding
        const hasSeenGuestOnboarding = localStorage.getItem('promptheos_guest_onboarding');
        if (!hasSeenGuestOnboarding) {
          setShowOnboarding(true);
        }
      }
    });

    // Listen for auth changes (but allow guests)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, [navigate]);

  // Auto-generate when coming from landing page
  useEffect(() => {
    const state = location.state;
    if (state?.autoGenerate && state?.prompt && !isGenerating && !designResult) {
      handlePromptSubmit(state.prompt);
    }
  }, [location.state, isGenerating, designResult]);

  const handlePromptSubmit = async (prompt: string) => {
    setIsGenerating(true);
    setDesignResult(null);
    setQuickResult(null);
    
    try {
      // Use unified quick generate function for 60-second flow
      const result = await apiClient.quickGenerate(prompt, user?.id);
      setQuickResult(result);
      
      // Also set legacy result for compatibility
      setDesignResult({
        asset_url: result.asset_url,
        original_prompt: result.original_prompt,
        enhanced_prompt: result.enhanced_prompt,
        design_analysis: result.design_analysis,
        ai_service: result.ai_service,
        status: result.success ? 'success' : 'failed',
        message: result.message,
        design_id: result.design_id
      });
      
      console.log('Quick generation result:', result);
      console.log('Processing time:', result.processing_time_ms + 'ms');
    } catch (error) {
      console.error('Error generating design:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate design. Please try again with a different prompt.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleProceedToPurchase = () => {
    if (designResult) {
      // Go to product customization page first - essential for custom apparel business
      navigate('/place', { 
        state: { 
          assetUrl: designResult.asset_url, 
          prompt: designResult.original_prompt,
          designId: designResult.design_id,
          designAnalysis: designResult.design_analysis,
          enhancedPrompt: designResult.enhanced_prompt
        } 
      });
    }
  };

  const handleOnboardingComplete = () => {
    if (user) {
      localStorage.setItem(`promptheos_onboarding_${user.id}`, 'completed');
    } else {
      localStorage.setItem('promptheos_guest_onboarding', 'completed');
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
    } else {
      localStorage.setItem('promptheos_guest_onboarding', 'skipped');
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
                aiService={typeof designResult.ai_service === 'string' ? undefined : designResult.ai_service}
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
                onClick={handleProceedToPurchase}
                size="lg"
                className="gold-gradient hover:gold-glow text-promptheos-charcoal px-8 py-3 font-semibold"
              >
                Customize & Buy
              </Button>
            </div>
          </div>
        ) : (
          <SimplePromptForm 
            onSubmit={handlePromptSubmit} 
            initialPrompt={location.state?.prompt || ''}
          />
        )}
      </div>
      
      {/* Simple Tooltip Tour */}
      {showOnboarding && (
        <SimpleTooltip
          onDismiss={handleOnboardingComplete}
          onSkip={handleOnboardingSkip}
        />
      )}
      
      {/* Sticky Purchase Button */}
      {!isGenerating && (
        <StickyPurchaseButton
          price={19.99}
          onPurchase={designResult ? handleProceedToPurchase : () => {}}
          disabled={!designResult}
          loading={isGenerating}
          variant={designResult ? 'purchase' : 'generate'}
        />
      )}
    </div>
  );
};

export default Design;

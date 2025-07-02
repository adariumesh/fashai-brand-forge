
import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { PlacementControls } from '@/components/place/PlacementControls';
import { ProductPreview } from '@/components/place/ProductPreview';
import { SaveDesignButton } from '@/components/place/SaveDesignButton';
import { PublishButton } from '@/components/design/PublishButton';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api';

const Place = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlacements, setSelectedPlacements] = useState<string[]>(['front']);
  const [mockups, setMockups] = useState<Array<{
    placement: string;
    mockupUrl: string;
    productView: string;
    printifyProductId: string;
    printifyPlacementId: string;
    variants: Array<{
      id: string;
      title: string;
      price: number;
      mockupUrl: string;
    }>;
    processing_info: {
      service_used: string;
      processing_time: number;
      cost: number;
    };
  }>>([]);
  const [generatingMockups, setGeneratingMockups] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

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

  useEffect(() => {
    if (selectedPlacements.length > 0) {
      generateMockups();
    }
  }, [selectedPlacements]);

  const generateMockups = async () => {
    setGeneratingMockups(true);
    
    try {
      // Call Publication Agent via Supabase Edge Function with design analysis
      const result = await apiClient.createPublication(
        assetUrl, 
        'basic-tshirt', 
        selectedPlacements,
        {
          design_analysis: designAnalysis,
          product_color: '#ffffff',
          style: '3d'
        }
      );
      
      if (result.mockups) {
        setMockups(result.mockups);
      }
    } catch (error) {
      console.error('Error generating mockups:', error);
      toast({
        title: "Mockup Generation Failed",
        description: "Using fallback preview. Your design is still saved.",
        variant: "destructive",
      });
      // Create fallback mockup so preview still works
      setMockups([{
        placement: 'front-center',
        mockupUrl: assetUrl,
        productView: 'front',
        printifyProductId: 'basic-tshirt',
        printifyPlacementId: 'front',
        variants: [],
        processing_info: {
          service_used: 'fallback',
          processing_time: 0,
          cost: 0
        }
      }]);
    } finally {
      setGeneratingMockups(false);
    }
  };

  const handleSaveAndSubmitForReview = async () => {
    if (!user) return;
    
    setSaving(true);
    
    try {
      // First, save the design to the database
      const { data: savedDesign, error: saveError } = await supabase
        .from('designs')
        .insert({
          user_id: user.id,
          prompt,
          asset_url: assetUrl,
          placements: selectedPlacements,
          mockups,
        })
        .select('id')
        .single();

      if (saveError || !savedDesign) {
        throw new Error(saveError?.message || 'Failed to save design');
      }

      // Then, submit for review using the new Edge Function
      const { data: submission, error: submitError } = await supabase.functions.invoke('submit-for-review', {
        body: {
          design_id: savedDesign.id,
          publication_metadata: {
            title: `Design: ${prompt?.slice(0, 50)}${prompt && prompt.length > 50 ? '...' : ''}`,
            description: `T-shirt design with placements: ${selectedPlacements.join(', ')}`,
            tags: ['t-shirt', 'custom-design', 'print-on-demand'],
            category: 'apparel',
            target_audience: 'general',
            pricing_tier: 'standard'
          }
        }
      });

      if (submitError) {
        console.warn('Design saved but submission failed:', submitError);
        toast({
          title: "Design Saved",
          description: "Your design was saved but could not be submitted for review. You can submit it later from your library.",
          variant: "default",
        });
      } else {
        toast({
          title: "Design Saved & Submitted!",
          description: `Your design has been saved and submitted for publication review. Estimated review time: ${submission.estimated_review_time}`,
        });
      }

      navigate('/library');
    } catch (error) {
      console.error('Error saving design:', error);
      toast({
        title: "Error",
        description: "Failed to save design. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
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
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-promptheos-charcoal mb-4">
              Place Your Divine Design
            </h1>
            <p className="text-xl text-promptheos-muted-blue">
              Choose where to place your design on the product
            </p>
            {prompt && (
              <div className="mt-4 marble-texture border border-promptheos-gold/20 rounded-lg p-4 divine-shadow">
                <p className="text-promptheos-gold text-sm">
                  <span className="font-semibold">Design:</span> "{prompt}"
                </p>
              </div>
            )}
          </div>

          <PlacementControls 
            selectedPlacements={selectedPlacements}
            onPlacementChange={setSelectedPlacements}
            designAnalysis={designAnalysis}
          />

          <ProductPreview 
            mockups={mockups}
            loading={generatingMockups}
            selectedPlacements={selectedPlacements}
          />

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <SaveDesignButton 
              onSave={handleSaveAndSubmitForReview}
              loading={saving}
              disabled={mockups.length === 0}
            />
            
            {mockups.length > 0 && (
              <PublishButton
                designId={prompt} // This should be the actual design ID
                designTitle={`Design from "${prompt?.slice(0, 30)}..."`}
                designPrompt={prompt}
                assetUrl={assetUrl}
              />
            )}
            
            {mockups.length > 0 && mockups[0]?.processing_info?.service_used === 'printify' && (
              <button
                onClick={() => {
                  toast({
                    title: "POD Integration Ready!",
                    description: "Printify integration complete. Order processing will be implemented next.",
                  });
                }}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
              >
                Proceed to Order
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Place;

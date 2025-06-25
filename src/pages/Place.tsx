
import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { PlacementControls } from '@/components/place/PlacementControls';
import { ProductPreview } from '@/components/place/ProductPreview';
import { SaveDesignButton } from '@/components/place/SaveDesignButton';
import { useToast } from '@/hooks/use-toast';

const Place = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlacements, setSelectedPlacements] = useState<string[]>(['front']);
  const [mockups, setMockups] = useState<Array<{placement: string, url: string}>>([]);
  const [generatingMockups, setGeneratingMockups] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const { assetUrl, prompt } = location.state || {};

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
      // Call Agent 2: Publishing Agent
      const response = await fetch('/api/agent/create-publication', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          asset_url: assetUrl,
          product_id: 'default-tshirt',
          placements: selectedPlacements
        }),
      });

      const result = await response.json();
      
      if (result.mockups) {
        setMockups(result.mockups);
      }
    } catch (error) {
      console.error('Error generating mockups:', error);
      toast({
        title: "Error",
        description: "Failed to generate product mockups. Please try again.",
        variant: "destructive",
      });
    } finally {
      setGeneratingMockups(false);
    }
  };

  const handleSaveDesign = async () => {
    if (!user) return;
    
    setSaving(true);
    
    try {
      const { error } = await supabase
        .from('designs')
        .insert({
          user_id: user.id,
          prompt,
          asset_url: assetUrl,
          placements: selectedPlacements,
          mockups,
        });

      if (error) throw error;

      toast({
        title: "Design Saved!",
        description: "Your design has been saved to your library.",
      });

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
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-white mb-4">
              Place Your Design
            </h1>
            <p className="text-xl text-gray-300">
              Choose where to place your design on the product
            </p>
            {prompt && (
              <div className="mt-4 bg-slate-800/50 rounded-lg p-3 border border-purple-800/30">
                <p className="text-purple-400 text-sm">
                  <span className="font-semibold">Design:</span> "{prompt}"
                </p>
              </div>
            )}
          </div>

          <PlacementControls 
            selectedPlacements={selectedPlacements}
            onPlacementChange={setSelectedPlacements}
          />

          <ProductPreview 
            mockups={mockups}
            loading={generatingMockups}
            selectedPlacements={selectedPlacements}
          />

          <SaveDesignButton 
            onSave={handleSaveDesign}
            loading={saving}
            disabled={mockups.length === 0}
          />
        </div>
      </div>
    </div>
  );
};

export default Place;

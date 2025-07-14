
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { DesignGrid } from '@/components/library/DesignGrid';
import { EmptyLibrary } from '@/components/library/EmptyLibrary';
import { DraftManager } from '@/components/library/DraftManager';

export interface Design {
  id: string;
  prompt: string;
  asset_url: string;
  placements: string[];
  mockups: Array<{placement: string, url: string}>;
  created_at: string;
}

const Library = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [designs, setDesigns] = useState<Design[]>([]);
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

  useEffect(() => {
    if (user) {
      fetchDesigns();
    }
  }, [user, fetchDesigns]);

  const fetchDesigns = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('designs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Remove duplicates and transform data
      const uniqueDesigns = data.filter((design, index, self) => 
        index === self.findIndex(d => d.asset_url === design.asset_url && d.prompt === design.prompt)
      );
      
      const transformedDesigns: Design[] = uniqueDesigns.map(design => ({
        id: design.id,
        prompt: design.prompt,
        asset_url: design.asset_url,
        placements: design.placements || [],
        mockups: Array.isArray(design.mockups) ? design.mockups as Array<{placement: string, url: string}> : [],
        created_at: design.created_at
      }));

      setDesigns(transformedDesigns);
    } catch (error) {
      console.error('Error fetching designs:', error);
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
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-promptheos-charcoal mb-4">
              Your Design Marketplace 🛍️
            </h1>
            <p className="text-xl text-promptheos-muted-blue mb-6">
              Buy again, share with friends, or earn money by selling your designs
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h3 className="font-semibold text-green-800 mb-2">🔄 Buy Again</h3>
                <p className="text-green-700 text-sm">Reorder your favorite designs on new products</p>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-800 mb-2">📤 Share & Gift</h3>
                <p className="text-blue-700 text-sm">Send designs to friends as personalized gifts</p>
              </div>
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <h3 className="font-semibold text-purple-800 mb-2">💰 Sell Designs</h3>
                <p className="text-purple-700 text-sm">List your designs in our marketplace for passive income</p>
              </div>
            </div>
          </div>

          {designs.length > 0 ? (
            <DesignGrid 
              designs={designs}
              onDesignSelect={(design) => {
                // Enhanced buy again flow
                navigate('/catalog', {
                  state: {
                    designId: design.id,
                    assetUrl: design.asset_url,
                    prompt: design.prompt,
                    source: 'buy-again'
                  }
                });
              }}
              onShareDesign={(design) => {
                // TODO: Implement sharing functionality
                navigator.clipboard.writeText(
                  `Check out this amazing design I created: ${design.prompt}`
                );
              }}
              onSellDesign={(design) => {
                // TODO: Implement marketplace listing
                navigate('/creator', {
                  state: {
                    listDesign: design
                  }
                });
              }}
            />
          ) : (
            <EmptyLibrary onCreateFirst={() => navigate('/design')} />
          )}
          
          <DraftManager 
            onLoadDraft={(draft) => {
              // Navigate to design page with draft data
              navigate('/design', { 
                state: { 
                  loadDraft: true,
                  draftId: draft.id,
                  prompt: draft.prompt,
                  assetUrl: draft.asset_url,
                  designAnalysis: draft.ai_metadata?.prompt_analysis,
                  enhancedPrompt: draft.ai_metadata?.enhanced_prompt
                }
              })
            }}
            onCreateNew={() => navigate('/design')}
          />
        </div>
      </div>
    </div>
  );
};

export default Library;

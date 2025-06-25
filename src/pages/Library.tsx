
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { DesignGrid } from '@/components/library/DesignGrid';
import { EmptyLibrary } from '@/components/library/EmptyLibrary';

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
  }, [user]);

  const fetchDesigns = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('designs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Transform the data to match the expected format
      const transformedDesigns: Design[] = data.map(design => ({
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
              Your Design Library
            </h1>
            <p className="text-xl text-gray-300">
              All your created designs in one place
            </p>
          </div>

          {designs.length > 0 ? (
            <DesignGrid designs={designs} />
          ) : (
            <EmptyLibrary onCreateNew={() => navigate('/design')} />
          )}
        </div>
      </div>
    </div>
  );
};

export default Library;

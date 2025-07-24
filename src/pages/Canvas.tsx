// Canvas Page - Main enhanced canvas
import { useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { CanvasEditor } from '@/components/canvas/CanvasEditor';
import { CanvasProvider } from '@/contexts/CanvasContext';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface SelectedAsset {
  id: string;
  prompt: string;
  asset_url: string;
}

const CanvasPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Get selected assets from library navigation
  const selectedAssets = (location.state?.selectedAssets as SelectedAsset[]) || [];

  useEffect(() => {
    const initAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      setLoading(false);
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const handleBack = () => {
    navigate('/library');
  };

  const handleDesignChange = (designData: string) => {
    // Handle design changes for auto-save
    console.log('🎨 Better Professional Canvas design updated:', { timestamp: Date.now() });
  };

  const handleExport = async (exportUrl: string) => {
    console.log('📤 Better Professional Canvas design exported:', exportUrl);
    toast.success('Enhanced professional mockup created successfully!');
    
    // Here you could save the mockup to the database or trigger download
    const link = document.createElement('a');
    link.download = `promptheos-enhanced-mockup-${Date.now()}.png`;
    link.href = exportUrl;
    link.click();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="w-16 h-16 border-4 border-promptheos-gold border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Main Canvas Editor with Enhanced Features */}
      <CanvasProvider
        initialDesign={selectedAssets[0] ? {
          imageUrl: selectedAssets[0].asset_url,
          prompt: selectedAssets[0].prompt,
          enhancedPrompt: selectedAssets[0].prompt
        } : undefined}
        user={user}
      >
        <CanvasEditor selectedAssets={selectedAssets} />
      </CanvasProvider>
    </div>
  );
};

export default CanvasPage;
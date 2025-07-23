// MVP Canvas Editor - Professional canvas for layering assets on product templates
import { useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ArrowLeft, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/layout/Header';
import { LazyCanvasLoader } from '@/components/canvas/LazyCanvasLoader';
import { CanvasProvider } from '@/contexts/CanvasContext';
import { CanvasEventHandler } from '@/components/canvas/CanvasEventHandler';
import { AutoLoadAssets } from '@/components/canvas/AutoLoadAssets';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';

interface SelectedAsset {
  id: string;
  prompt: string;
  asset_url: string;
}

const CanvasEditor = () => {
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
    console.log('🎨 Canvas design updated:', { timestamp: Date.now() });
  };

  const handleExport = async (exportUrl: string) => {
    console.log('📤 Design exported:', exportUrl);
    toast.success('Mockup created successfully!');
    
    // Here you could save the mockup to the database or trigger download
    const link = document.createElement('a');
    link.download = `promptheos-mockup-${Date.now()}.png`;
    link.href = exportUrl;
    link.click();
  };

  const handleCreateMockup = () => {
    toast.info('Exporting your design mockup...');
    // This would typically trigger the canvas export functionality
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
      {/* Simplified: Remove main header and asset selection bars for maximum canvas space */}
      {/* Assets can be selected/highlighted in the gallery instead */}
      
      {/* Professional Canvas with Context Provider - Always Show */}
      <CanvasProvider
        initialDesign={selectedAssets[0] ? {
          imageUrl: selectedAssets[0].asset_url,
          prompt: selectedAssets[0].prompt,
          enhancedPrompt: selectedAssets[0].prompt
        } : undefined}
        user={user}
      >
        <CanvasEventHandler 
          onDesignChange={handleDesignChange}
          onExport={handleExport}
          onBack={handleBack}
        />
        <AutoLoadAssets selectedAssets={selectedAssets} />
        <LazyCanvasLoader />
      </CanvasProvider>
    </div>
  );
};

export default CanvasEditor;
// MVP Canvas Editor - Professional canvas for layering assets on product templates
import { useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ArrowLeft, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/layout/Header';
import { LazyCanvasLoader } from '@/components/canvas/LazyCanvasLoader';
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
      <Header user={user} />
      
      {/* Canvas Editor Header */}
      <div className="bg-white border-b px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              onClick={handleBack}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Gallery
            </Button>
            
            <div className="text-sm text-gray-600">
              {selectedAssets.length > 0 ? (
                <span>Editing with {selectedAssets.length} asset{selectedAssets.length > 1 ? 's' : ''}</span>
              ) : (
                <span>Professional Canvas Editor</span>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              onClick={handleCreateMockup}
              size="sm"
              className="gold-gradient text-promptheos-charcoal font-semibold"
            >
              <Download className="w-4 h-4 mr-2" />
              Create Mockup
            </Button>
          </div>
        </div>
      </div>

      {/* Instructions for Assets */}
      {selectedAssets.length === 0 && (
        <div className="container mx-auto px-4 py-8">
          <Card className="text-center py-12 bg-blue-50 border-blue-200">
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-blue-900">
                No Assets Selected
              </h3>
              <p className="text-blue-800 max-w-md mx-auto">
                Go back to your gallery and select design assets to layer on product templates.
              </p>
              <Button
                onClick={handleBack}
                variant="outline"
                className="border-blue-300 text-blue-700 hover:bg-blue-100"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Gallery
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Canvas Editor - Only show if assets are selected */}
      {selectedAssets.length > 0 && (
        <div>
          {/* Selected Assets Info */}
          <div className="bg-white border-b px-4 py-3">
            <div className="container mx-auto">
              <h3 className="font-semibold text-gray-800 mb-2">Selected Assets for Canvas:</h3>
              <div className="flex flex-wrap gap-2">
                {selectedAssets.map((asset, index) => (
                  <div key={asset.id} className="flex items-center gap-2 bg-promptheos-gold/10 px-3 py-1 rounded-full">
                    <img 
                      src={asset.asset_url} 
                      alt={asset.prompt}
                      className="w-6 h-6 rounded object-contain bg-white"
                    />
                    <span className="text-sm text-promptheos-charcoal">
                      Asset {index + 1}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Professional Canvas */}
          <LazyCanvasLoader
            initialDesignUrl={selectedAssets[0]?.asset_url}
            onDesignChange={handleDesignChange}
            onExport={handleExport}
            designId={`canvas-${Date.now()}`}
            productId="t-shirt-basic"
            user={user}
          />
        </div>
      )}
    </div>
  );
};

export default CanvasEditor;
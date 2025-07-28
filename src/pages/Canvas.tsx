// Canvas Page - Main enhanced canvas
import { useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { CanvasEditor } from '@/components/canvas/CanvasEditor';
import { CanvasProvider } from '@/contexts/CanvasContext';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Upload } from 'lucide-react';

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
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      {/* Canvas System Disabled - Using Printify Integration */}
      <div className="max-w-2xl mx-auto text-center p-8">
        <div className="bg-white rounded-2xl shadow-lg p-12">
          <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Upload className="w-12 h-12 text-blue-600" />
          </div>
          
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Canvas System Disabled
          </h1>
          
          <p className="text-lg text-gray-600 mb-6">
            This tool now uses direct Printify integration for faster design workflow.
          </p>
          
          <div className="bg-blue-50 rounded-lg p-6 mb-8 text-left">
            <h3 className="font-semibold text-blue-900 mb-3">New Workflow:</h3>
            <ol className="space-y-2 text-blue-800">
              <li className="flex items-center">
                <span className="bg-blue-200 text-blue-900 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">1</span>
                Generate AI designs using the Design page
              </li>
              <li className="flex items-center">
                <span className="bg-blue-200 text-blue-900 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">2</span>
                Save designs to your Library
              </li>
              <li className="flex items-center">
                <span className="bg-blue-200 text-blue-900 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">3</span>
                Select assets and click "Upload to Printify"
              </li>
              <li className="flex items-center">
                <span className="bg-blue-200 text-blue-900 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">4</span>
                Design products manually in your Printify dashboard
              </li>
            </ol>
          </div>
          
          <div className="flex gap-4 justify-center">
            <button
              onClick={() => navigate('/library')}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
            >
              Go to Library
            </button>
            <button
              onClick={() => navigate('/design')}
              className="bg-gray-100 hover:bg-gray-200 text-gray-900 px-6 py-3 rounded-lg font-semibold transition-colors"
            >
              Generate Designs
            </button>
          </div>
          
          <p className="text-sm text-gray-500 mt-6">
            This personal automation tool streamlines your design-to-print workflow
          </p>
        </div>
      </div>
    </div>
  );
};

export default CanvasPage;
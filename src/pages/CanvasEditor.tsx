import { useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/layout/Header';
import { UnifiedCanvasEditor } from '@/components/canvas/UnifiedCanvasEditor';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

const CanvasEditor = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Get state from navigation (from Phase1DesignFlow)
  const { initialDesignUrl, originalPrompt, aiAnalysis } = location.state || {};

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const handleBack = () => {
    navigate('/design');
  };

  const handleDesignChange = (designData: string) => {
    // Handle design changes for auto-save
    console.log('Design changed:', designData);
  };

  const handleExport = (exportUrl: string) => {
    // Handle export functionality
    console.log('Design exported:', exportUrl);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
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
              Back to Design
            </Button>
            
            <div className="text-sm text-gray-600">
              {originalPrompt && (
                <span>Editing: "{originalPrompt.substring(0, 50)}{originalPrompt.length > 50 ? '...' : ''}"</span>
              )}
            </div>
          </div>
          
          <div className="text-sm text-gray-500">
            Professional Canvas Editor
          </div>
        </div>
      </div>

      {/* Canvas Editor */}
      <UnifiedCanvasEditor
        initialDesignUrl={initialDesignUrl}
        onDesignChange={handleDesignChange}
        onExport={handleExport}
        designId={`design-${Date.now()}`}
        productId="t-shirt-basic"
      />
    </div>
  );
};

export default CanvasEditor;
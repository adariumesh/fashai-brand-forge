// MVP Landing Page - Simple marketing with "Start Designing" button
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/layout/Header';
import { Sparkles, Zap, ArrowRight, Star, LogIn } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';

const Index = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      setLoading(false);
    };

    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const handleStartDesigning = () => {
    navigate('/design');
  };

  const handleLogin = () => {
    navigate('/auth');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <Header user={user} />
      
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          
          {/* Hero Section */}
          <div className="space-y-6">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Sparkles className="w-8 h-8 text-promptheos-gold animate-pulse" />
              <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-promptheos-charcoal to-promptheos-gold bg-clip-text text-transparent">
                Promptheos
              </h1>
              <Sparkles className="w-8 h-8 text-promptheos-gold animate-pulse" />
            </div>
            
            <h2 className="text-3xl md:text-4xl font-bold text-promptheos-charcoal max-w-4xl mx-auto leading-tight">
              Turn Any Idea Into
              <span className="text-promptheos-gold"> Custom T-Shirts</span>
              <br />In 30 Seconds
            </h2>
            
            <p className="text-xl text-promptheos-muted-blue max-w-2xl mx-auto">
              Generate design assets with AI, layer them on professional templates, and create stunning mockups for custom products.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-promptheos-muted-blue">
              <span>✨ AI-powered assets</span>
              <span>•</span>
              <span>🎨 Professional canvas</span>
              <span>•</span>
              <span>📐 Layered designs</span>
              <span>•</span>
              <span>🖼️ Export mockups</span>
            </div>
          </div>

          {/* Main CTA */}
          <Card className="bg-white/80 backdrop-blur-sm border-2 border-promptheos-gold/30 shadow-lg max-w-2xl mx-auto">
            <div className="p-8 space-y-6 text-center">
              <h3 className="text-2xl font-semibold text-promptheos-charcoal">
                Ready to Create Professional Designs?
              </h3>
              
              <p className="text-promptheos-muted-blue">
                Start by generating AI design assets, save them to your gallery, then layer them on professional templates.
              </p>
              
              {user ? (
                <div className="space-y-4">
                  <Button
                    onClick={handleStartDesigning}
                    size="lg"
                    className="w-full gold-gradient text-promptheos-charcoal font-semibold py-6 text-xl rounded-lg"
                  >
                    <Zap className="w-6 h-6 mr-3" />
                    Start Designing
                    <ArrowRight className="w-6 h-6 ml-3" />
                  </Button>
                  
                  <p className="text-sm text-promptheos-muted-blue">
                    Generate → Save → Layer → Export • Your assets will be saved automatically
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <Button
                      onClick={handleStartDesigning}
                      size="lg"
                      variant="outline"
                      className="border-2 border-promptheos-gold text-promptheos-gold hover:bg-promptheos-gold/10 font-semibold py-6 text-lg"
                    >
                      <Zap className="w-5 h-5 mr-2" />
                      Try Without Saving
                    </Button>
                    
                    <Button
                      onClick={handleLogin}
                      size="lg"
                      className="gold-gradient text-promptheos-charcoal font-semibold py-6 text-lg"
                    >
                      <LogIn className="w-5 h-5 mr-2" />
                      Login to Save Designs
                    </Button>
                  </div>
                  
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-800">
                      💡 <strong>Login to save your generated designs!</strong> Create an account to build your asset library and access them in the canvas editor.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto pt-8">
            <div className="text-center space-y-3">
              <div className="w-12 h-12 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6 text-promptheos-gold" />
              </div>
              <h5 className="font-semibold text-promptheos-charcoal">AI-Generated Assets</h5>
              <p className="text-sm text-promptheos-muted-blue">Create transparent design assets from simple text prompts</p>
            </div>
            
            <div className="text-center space-y-3">
              <div className="w-12 h-12 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto">
                <Zap className="w-6 h-6 text-promptheos-gold" />
              </div>
              <h5 className="font-semibold text-promptheos-charcoal">Professional Canvas</h5>
              <p className="text-sm text-promptheos-muted-blue">Layer assets on product templates with precision controls</p>
            </div>
            
            <div className="text-center space-y-3">
              <div className="w-12 h-12 bg-promptheos-gold/20 rounded-full flex items-center justify-center mx-auto">
                <Star className="w-6 h-6 text-promptheos-gold" />
              </div>
              <h5 className="font-semibold text-promptheos-charcoal">Export Mockups</h5>
              <p className="text-sm text-promptheos-muted-blue">Generate professional product mockups for marketing</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
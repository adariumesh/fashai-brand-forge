import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { createDesignInsert, validateDesignInsert } from '@/lib/database-utils';
import { CheckCircle, XCircle, RotateCcw, ShoppingBag } from 'lucide-react';

const Review = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const { assetUrl, prompt, designAnalysis, enhancedPrompt } = location.state || {};

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
      if (!session?.user) {
        navigate('/auth');
      }
    });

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

  const handleApprove = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const validation = validateDesignInsert({
        user_id: user.id,
        prompt: prompt || 'Approved design',
        asset_url: assetUrl
      });

      if (!validation.isValid) {
        throw new Error(`Invalid design data: ${validation.errors.join(', ')}`);
      }

      const designInsert = createDesignInsert({
        user_id: user.id,
        prompt: prompt || 'Approved design',
        asset_url: assetUrl,
        title: prompt ? `Design: ${prompt.slice(0, 50)}${prompt.length > 50 ? '...' : ''}` : 'Approved Design',
        description: 'AI-generated streetwear design approved for production',
        design_metadata: { designAnalysis, enhancedPrompt },
        status: 'approved',
        tags: ['ai-generated', 'streetwear', 'approved']
      });

      const { data: savedDesign, error } = await supabase
        .from('designs')
        .insert(designInsert)
        .select('id')
        .single();

      if (error || !savedDesign) {
        throw new Error(error?.message || 'Failed to save design');
      }

      toast({
        title: "Design Approved!",
        description: "Your design has been saved. Now select a product to print on.",
      });

      navigate('/catalog', { 
        state: { 
          designId: savedDesign.id,
          assetUrl,
          prompt
        } 
      });

    } catch (error) {
      console.error('Error approving design:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save approved design. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReject = () => {
    navigate('/design');
  };

  const handleRegenerateVariation = () => {
    navigate('/design', { 
      state: { 
        regeneratePrompt: prompt,
        previousAsset: assetUrl
      } 
    });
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
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-promptheos-charcoal mb-4">
              Review Your Design
            </h1>
            <p className="text-xl text-promptheos-muted-blue">
              Approve this design to continue to product selection
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card className="marble-texture border-promptheos-gold/20">
              <CardHeader>
                <CardTitle className="text-promptheos-charcoal">Generated Design</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="aspect-square bg-white rounded-lg overflow-hidden divine-shadow">
                  <img 
                    src={assetUrl} 
                    alt="Generated design"
                    className="w-full h-full object-contain"
                  />
                </div>
                {prompt && (
                  <div className="mt-4 p-4 bg-promptheos-cloud-grey/20 rounded-lg">
                    <p className="text-sm text-promptheos-charcoal">
                      <span className="font-semibold">Original Prompt:</span> "{prompt}"
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="marble-texture border-promptheos-gold/20">
              <CardHeader>
                <CardTitle className="text-promptheos-charcoal">Design Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <Button
                    onClick={handleApprove}
                    disabled={saving}
                    size="lg"
                    className="w-full gold-gradient text-promptheos-charcoal font-semibold py-4"
                  >
                    <CheckCircle className="w-5 h-5 mr-2" />
                    {saving ? 'Saving...' : 'Approve & Continue to Products'}
                  </Button>

                  <Button
                    onClick={handleRegenerateVariation}
                    variant="outline"
                    size="lg"
                    className="w-full border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10 py-4"
                  >
                    <RotateCcw className="w-5 h-5 mr-2" />
                    Generate Variation
                  </Button>

                  <Button
                    onClick={handleReject}
                    variant="outline"
                    size="lg"
                    className="w-full border-red-300 text-red-600 hover:bg-red-50 py-4"
                  >
                    <XCircle className="w-5 h-5 mr-2" />
                    Start Over
                  </Button>
                </div>

                <div className="pt-6 border-t border-promptheos-gold/20">
                  <h3 className="font-semibold text-promptheos-charcoal mb-3">Next Steps:</h3>
                  <div className="space-y-2 text-sm text-promptheos-muted-blue">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">1</Badge>
                      <span>Approve this design</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">2</Badge>
                      <span>Browse product catalog</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">3</Badge>
                      <span>Configure placement</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">4</Badge>
                      <span>Generate mockup & order</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Review;
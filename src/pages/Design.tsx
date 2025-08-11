// MVP Design Page - Generate assets and save to gallery
import { useState, useEffect } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { SimpleConversationalTest } from '@/components/design/SimpleConversationalTest';
import { GenerationErrorBoundary } from '@/components/ui/AIErrorBoundary';
import { imageStorageService } from '@/lib/imageStorageService';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SafeImage } from '@/components/ui/SafeImage';
import { ArrowRight, Save, Plus, Palette } from 'lucide-react';
import { toast } from 'sonner';
import { logger } from '@/utils/logger';
import { useNavigate } from 'react-router-dom';

// Type definitions for API responses
interface BackgroundRemovalResult {
  success: boolean;
  processedImage?: string;
  method?: string;
  message?: string;
}

interface SupabaseInvokeResponse<T> {
  data: T | null;
  error: Error | null;
}

const Design = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatedAsset, setGeneratedAsset] = useState<{
    imageUrl: string;
    prompt: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      setLoading(false);
    };

    void getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // Handle OCIL conversation completion and generation
  const handleOCILComplete = (
    originalPrompt: string,
    enhancedPrompt: string,
    context: any,
    imageUrl?: string,
    metadata?: any
  ) => {
    if (!imageUrl) {
      toast.error('OCIL generation failed');
      return;
    }

    logger.business('OCIL conversational design generated', {
      originalPrompt,
      enhancedPrompt,
      context,
      imageUrl,
      metadata,
      userId: user?.id,
      timestamp: new Date().toISOString()
    });
    
    setGeneratedAsset({ 
      imageUrl, 
      prompt: enhancedPrompt || originalPrompt 
    });
    
    toast.success('🤖 OCIL conversation completed! Design asset created with enhanced context.');
  };

  // Save asset to gallery/library with background removal
  const handleSaveToGallery = async () => {
    if (!generatedAsset || !user) {
      toast.error('Please login and generate an asset first');
      return;
    }

    setIsSaving(true);
    try {
      let finalImageUrl = generatedAsset.imageUrl;
      
      // Step 1: Remove background for transparent assets
      logger.info('Attempting background removal for transparent asset');
      try {
        const response: SupabaseInvokeResponse<BackgroundRemovalResult> = await supabase.functions.invoke('remove-background', {
          body: { imageUrl: generatedAsset.imageUrl }
        });
        const bgRemovalResult = response.data;
        const bgError = response.error;

        if (!bgError && bgRemovalResult?.success && bgRemovalResult?.processedImage) {
          logger.info('Background removed successfully', {
            method: bgRemovalResult.method ?? 'unknown'
          });
          finalImageUrl = bgRemovalResult.processedImage; // This will be base64
          
          if (bgRemovalResult.method === 'remove_bg_api') {
            toast.success('🎯 Professional background removal completed!');
          } else if (bgRemovalResult.method === 'simple_passthrough') {
            toast.info('⚠️ Using original image - Remove.bg API not configured');
          }
        } else {
          logger.warn('Background removal service failed', {
            error: bgError?.message ?? bgRemovalResult?.message ?? 'Unknown error'
          });
          toast.info('Using original image - background removal service unavailable');
        }
      } catch (bgRemovalError) {
        logger.warn('Background removal error', {
          error: bgRemovalError instanceof Error ? bgRemovalError.message : String(bgRemovalError)
        });
        toast.info('Using original image - background removal service failed');
      }

      // Step 2: Convert to permanent storage (supports both URL and base64)
      logger.info('Converting to permanent storage');
      const storageResult = await imageStorageService.storeImagePermanently(
        finalImageUrl,
        user.id,
        generatedAsset.prompt
      );

      if (!storageResult.success || !storageResult.permanentUrl) {
        throw new Error(storageResult.errorMessage ?? 'Failed to store image permanently');
      }

      logger.info('Image stored permanently', {
        permanentUrl: storageResult.permanentUrl,
        storagePath: storageResult.storagePath
      });

      // Step 2: Save asset with permanent URL AND base64 to database
      const { error } = await supabase
        .from('assets')
        .insert({
          user_id: user.id,
          name: generatedAsset.prompt.substring(0, 50) + (generatedAsset.prompt.length > 50 ? '...' : ''),
          type: 'image',
          category: 'ai_generated',
          url: storageResult.permanentUrl, // Use permanent URL instead of temporary
          tags: ['ai', 'generated', 'design'],
          metadata: {
            original_prompt: generatedAsset.prompt,
            generated_by: 'dall_e_3',
            created_from: 'design_page',
            transparent_background: finalImageUrl !== generatedAsset.imageUrl, // True if background was removed
            background_removed: finalImageUrl !== generatedAsset.imageUrl,
            storage_path: storageResult.storagePath,
            original_temp_url: generatedAsset.imageUrl, // Keep for debugging
            processed_with_bg_removal: finalImageUrl !== generatedAsset.imageUrl,
            // Store base64 for direct Printify upload (avoid re-fetching)
            base64_data: finalImageUrl.startsWith('data:') ? finalImageUrl : null
          }
        });

      if (error) throw error;
      
      toast.success('Design asset saved to gallery with permanent URL!');
      logger.business('Asset saved to gallery', {
        permanentUrl: storageResult.permanentUrl,
        userId: user.id,
        prompt: generatedAsset.prompt,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Failed to save asset to gallery', {
        error: error instanceof Error ? error.message : String(error),
        userId: user?.id
      });
      toast.error(`Failed to save asset: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Generate another asset
  const handleGenerateMore = () => {
    setGeneratedAsset(null);
    toast.info('Generate another design asset');
  };

  // Continue to canvas
  const handleContinueToCanvas = () => {
    navigate('/library');
    toast.info('Select assets from your gallery to use in canvas');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="w-16 h-16 border-4 border-promptheos-gold border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        
        {/* Page Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-promptheos-charcoal mb-2">
            🤖 Conversational AI Design Studio
          </h1>
          <p className="text-promptheos-muted-blue">
            Chat with our intelligent OCIL assistant to create production-ready design assets with enhanced context understanding
          </p>
        </div>

        {/* Simple Conversational Test */}
        <div className="mb-8">
          <SimpleConversationalTest />
        </div>

        {/* Generated Asset Display */}
        {generatedAsset && (
          <div className="space-y-6">
            <Card className="bg-white/95 backdrop-blur-sm border-2 border-promptheos-gold/30 shadow-lg">
              <div className="p-6 space-y-6">
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-promptheos-charcoal mb-2">
                    ✨ Design Asset Created!
                  </h2>
                  <p className="text-promptheos-muted-blue">
                    Your asset is ready to be saved and used in the canvas
                  </p>
                </div>

                {/* Asset Preview */}
                <div className="aspect-square max-w-md mx-auto bg-white rounded-lg border-2 border-gray-200 overflow-hidden">
                  <SafeImage
                    src={generatedAsset.imageUrl} 
                    alt={generatedAsset.prompt}
                    className="w-full h-full object-contain"
                    showErrorMessage={true}
                    onUrlExpired={(message: string) => {
                      toast.warning(message);
                    }}
                  />
                </div>

                <div className="text-center">
                  <p className="text-sm text-promptheos-muted-blue mb-4">
                    <strong>Prompt:</strong> {generatedAsset.prompt}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="grid md:grid-cols-3 gap-4">
                  <Button
                    onClick={() => void handleSaveToGallery()}
                    disabled={isSaving}
                    size="lg"
                    className="gold-gradient text-promptheos-charcoal font-semibold"
                  >
                    <Save className="w-5 h-5 mr-2" />
                    {isSaving ? 'Saving...' : 'Save to Gallery'}
                  </Button>

                  <Button
                    onClick={handleGenerateMore}
                    variant="outline"
                    size="lg"
                    className="border-promptheos-gold/30 text-promptheos-charcoal"
                  >
                    <Plus className="w-5 h-5 mr-2" />
                    Generate More
                  </Button>

                  <Button
                    onClick={handleContinueToCanvas}
                    variant="outline"
                    size="lg"
                    className="border-promptheos-gold/30 text-promptheos-charcoal"
                  >
                    <Palette className="w-5 h-5 mr-2" />
                    Continue to Canvas
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </div>
              </div>
            </Card>

            {/* Instructions */}
            <Card className="bg-promptheos-gold/10 border-promptheos-gold/30">
              <div className="p-4 text-center">
                <p className="text-sm text-promptheos-charcoal mb-2">
                  💡 <strong>Next Steps:</strong> Save your print-optimized asset to the gallery, then go to Canvas to layer it on product templates
                </p>
                {/* Note: Cost savings display removed for simple generation workflow */}
              </div>
            </Card>
          </div>
        )}

        {/* Help Section */}
        {!generatedAsset && (
          <Card className="bg-blue-50 border-blue-200">
            <div className="p-6 text-center">
              <h3 className="font-semibold text-blue-900 mb-2">
                🤖 Print-Production OCIL Assistant
              </h3>
              <p className="text-sm text-blue-800 mb-3">
                Our intelligent conversation system optimizes your designs for print production with placement intelligence and cost-effective AI routing.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                <div className="bg-white/50 rounded p-2">
                  <div className="font-medium text-blue-900">🎯 Smart Questions</div>
                  <div className="text-blue-700">1-2 rounds avg</div>
                </div>
                <div className="bg-white/50 rounded p-2">
                  <div className="font-medium text-blue-900">💰 Cost Optimized</div>
                  <div className="text-blue-700">AI model selection</div>
                </div>
                <div className="bg-white/50 rounded p-2">
                  <div className="font-medium text-blue-900">📐 Placement Ready</div>
                  <div className="text-blue-700">Print specifications</div>
                </div>
                <div className="bg-white/50 rounded p-2">
                  <div className="font-medium text-blue-900">⚡ Enhanced Results</div>
                  <div className="text-blue-700">Research-driven</div>
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Design;
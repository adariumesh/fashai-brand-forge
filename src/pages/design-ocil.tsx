// OCIL Design Page - Conversational AI-powered design generation
import { useState, useEffect } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { ConversationalPromptForm } from '@/components/design/ConversationalPromptForm-OCIL';
import { imageStorageService } from '@/lib/imageStorageService';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SafeImage } from '@/components/ui/SafeImage';
import { ArrowRight, Save, Palette, MessageCircle, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { OCILCostDashboard } from '@/components/debug/OCILCostDashboard';
import { logger } from '@/utils/logger';

interface OCILAnalysisResult {
  modelUsed: string;
  costSavings: number;
  reasoning: string;
  conversationLength: number;
}

interface BackgroundRemovalResult {
  success: boolean;
  processedImage: string;
  method: string;
}

// OCIL-specific interfaces
interface ConversationContext {
  designType: 'logo' | 'graphic' | 'illustration' | 'pattern' | 'text' | 'general';
  businessType?: string;
  stylePreference: 'minimalist' | 'detailed' | 'artistic' | 'corporate' | 'modern' | 'vintage';
  colorPreferences?: string[];
  useCase: 'digital' | 'print' | 'both';
  urgency: 'standard' | 'urgent';
  budget: 'free' | 'standard' | 'premium';
  brandGuidelines?: string;
  targetAudience?: string;
  additionalNotes?: string;
}

interface OCILGeneratedAsset {
  imageUrl: string;
  prompt: string;
  enhancedPrompt: string;
  context: ConversationContext;
  ocilMetadata: {
    modelUsed: string;
    costSavings?: number;
    reasoning: string;
    conversationLength: number;
  };
}

const DesignOCIL = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatedAsset, setGeneratedAsset] = useState<OCILGeneratedAsset | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showConversation, setShowConversation] = useState(true);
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
  const handleOCILGeneration = (
    prompt: string, 
    enhancedPrompt: string,
    context: ConversationContext,
    imageUrl?: string,
    metadata?: OCILAnalysisResult
  ) => {
    if (!imageUrl) {
      toast.error('OCIL asset generation failed');
      return;
    }

    logger.business('OCIL Asset generated successfully', { 
      originalPrompt: prompt, 
      enhancedPrompt,
      designType: context.designType,
      stylePreference: context.stylePreference,
      modelUsed: metadata?.modelUsed,
      imageUrl: imageUrl ? 'present' : 'missing'
    });
    
    setGeneratedAsset({ 
      imageUrl, 
      prompt,
      enhancedPrompt,
      context,
      ocilMetadata: {
        modelUsed: metadata?.modelUsed ?? 'unknown',
        costSavings: metadata?.costSavings ?? 0,
        reasoning: metadata?.reasoning ?? 'OCIL routing applied',
        conversationLength: metadata?.conversationLength ?? 0
      }
    });
    
    setShowConversation(false);
    
    // Enhanced success message with OCIL insights
    const savingsMessage = metadata?.costSavings > 0 
      ? ` (Saved ${metadata.costSavings}¢ with smart routing!)` 
      : '';
    
    toast.success(`🤖 OCIL design created with ${metadata?.modelUsed ?? 'AI'}${savingsMessage}`);
  };

  // Save OCIL asset to gallery with enhanced metadata
  const handleSaveToGallery = async () => {
    if (!generatedAsset || !user) {
      toast.error('Please login and generate an asset first');
      return;
    }

    setIsSaving(true);
    try {
      let finalImageUrl = generatedAsset.imageUrl;
      
      // Step 1: Remove background for transparent assets
      logger.info('Attempting OCIL background removal', { assetUrl: generatedAsset.imageUrl });
      try {
        const response = await supabase.functions.invoke<BackgroundRemovalResult>('remove-background', {
          body: { imageUrl: generatedAsset.imageUrl }
        });
        const bgRemovalResult = response.data;
        const bgError = response.error as Error | null;

        if (!bgError && bgRemovalResult?.success && bgRemovalResult?.processedImage) {
          logger.info('Background removed for OCIL asset', { method: bgRemovalResult.method });
          finalImageUrl = bgRemovalResult.processedImage;
          
          if (bgRemovalResult.method === 'remove_bg_api') {
            toast.success('🎯 Professional background removal completed!');
          }
        }
      } catch (bgRemovalError) {
        logger.warn('Background removal error for OCIL asset', { 
          error: bgRemovalError instanceof Error ? bgRemovalError.message : String(bgRemovalError)
        });
        toast.info('Using original OCIL image - background removal service failed');
      }

      // Step 2: Convert to permanent storage
      logger.info('Converting OCIL asset to permanent storage');
      const storageResult = await imageStorageService.storeImagePermanently(
        finalImageUrl,
        user.id,
        generatedAsset.enhancedPrompt // Use enhanced prompt for storage
      );

      if (!storageResult.success || !storageResult.permanentUrl) {
        throw new Error(storageResult.errorMessage ?? 'Failed to store OCIL image permanently');
      }

      logger.info('OCIL image stored permanently', { permanentUrl: storageResult.permanentUrl });

      // Step 3: Save OCIL asset with enhanced metadata
      const { error } = await supabase
        .from('assets')
        .insert({
          user_id: user.id,
          name: generatedAsset.prompt.substring(0, 50) + (generatedAsset.prompt.length > 50 ? '...' : ''),
          type: 'image',
          category: 'ocil_generated', // Different category for OCIL assets
          url: storageResult.permanentUrl,
          tags: ['ocil', 'ai', 'conversational', 'generated', generatedAsset.context.designType],
          metadata: {
            // Enhanced OCIL metadata
            original_prompt: generatedAsset.prompt,
            enhanced_prompt: generatedAsset.enhancedPrompt,
            generated_by: generatedAsset.ocilMetadata.modelUsed,
            created_from: 'design_ocil_page',
            
            // Conversation context
            conversation_context: generatedAsset.context,
            design_type: generatedAsset.context.designType,
            style_preference: generatedAsset.context.stylePreference,
            use_case: generatedAsset.context.useCase,
            target_audience: generatedAsset.context.targetAudience,
            
            // OCIL routing metadata
            ocil_routing: {
              model_used: generatedAsset.ocilMetadata.modelUsed,
              cost_savings: generatedAsset.ocilMetadata.costSavings,
              routing_reasoning: generatedAsset.ocilMetadata.reasoning,
              conversation_length: generatedAsset.ocilMetadata.conversationLength
            },
            
            // Standard metadata
            transparent_background: finalImageUrl !== generatedAsset.imageUrl,
            background_removed: finalImageUrl !== generatedAsset.imageUrl,
            storage_path: storageResult.storagePath,
            original_temp_url: generatedAsset.imageUrl,
            processed_with_bg_removal: finalImageUrl !== generatedAsset.imageUrl
          }
        });

      if (error) throw error;
      
      const savingsText = generatedAsset.ocilMetadata.costSavings > 0 
        ? ` (${generatedAsset.ocilMetadata.costSavings}¢ saved!)` 
        : '';
      
      toast.success(`🤖 OCIL design asset saved to gallery${savingsText}`);
      logger.business('OCIL Asset saved with enhanced metadata', { 
        permanentUrl: storageResult.permanentUrl,
        userId: user.id,
        designType: generatedAsset.context.designType
      });
    } catch (error) {
      logger.error('OCIL Save error', {
        error: error instanceof Error ? error.message : String(error),
        userId: user.id
      });
      toast.error(`Failed to save OCIL asset: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Start new OCIL conversation
  const handleStartNewConversation = () => {
    setGeneratedAsset(null);
    setShowConversation(true);
    toast.info('🤖 Starting new OCIL conversation');
  };

  // Continue to canvas
  const handleContinueToCanvas = () => {
    navigate('/library');
    toast.info('🎨 Select your OCIL assets from gallery to use in canvas');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-blue-600 font-medium">Loading OCIL Design Assistant...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        
        {/* OCIL Page Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <MessageCircle className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-blue-900">
              OCIL Design Assistant
            </h1>
            <Sparkles className="w-8 h-8 text-blue-600" />
          </div>
          <p className="text-blue-700 text-lg">
            Conversational AI-powered design generation with intelligent model routing
          </p>
          <div className="flex items-center justify-center gap-4 mt-4 text-sm text-blue-600">
            <span className="flex items-center gap-1">
              <MessageCircle className="w-4 h-4" />
              Smart Conversation
            </span>
            <span className="flex items-center gap-1">
              <Sparkles className="w-4 h-4" />
              Cost Optimization
            </span>
            <span className="flex items-center gap-1">
              <ArrowRight className="w-4 h-4" />
              Enhanced Results
            </span>
          </div>
        </div>

        {/* Conversational Generation Form */}
        {showConversation && (
          <div className="mb-8">
            <ConversationalPromptForm 
              onOCILComplete={handleOCILGeneration}
              user={user}
            />
          </div>
        )}

        {/* Generated OCIL Asset Display */}
        {generatedAsset && (
          <div className="space-y-6">
            <Card className="bg-white/95 backdrop-blur-sm border-2 border-blue-500/30 shadow-lg">
              <div className="p-6 space-y-6">
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-blue-900 mb-2 flex items-center justify-center gap-2">
                    🤖 OCIL Design Generated!
                    {generatedAsset.ocilMetadata.costSavings > 0 && (
                      <span className="text-green-600 text-lg">
                        (Saved {generatedAsset.ocilMetadata.costSavings}¢)
                      </span>
                    )}
                  </h2>
                  <p className="text-blue-700">
                    Created with {generatedAsset.ocilMetadata.modelUsed} through intelligent conversation
                  </p>
                </div>

                {/* Asset Preview */}
                <div className="aspect-square max-w-md mx-auto bg-white rounded-lg border-2 border-blue-200 overflow-hidden shadow-inner">
                  <SafeImage
                    src={generatedAsset.imageUrl} 
                    alt={generatedAsset.enhancedPrompt}
                    className="w-full h-full object-contain"
                    showErrorMessage={true}
                    onUrlExpired={(message: string) => {
                      toast.warning(message);
                    }}
                  />
                </div>

                {/* OCIL Metadata Display */}
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <h4 className="font-semibold text-blue-900 mb-2">Original Request</h4>
                    <p className="text-blue-800">{generatedAsset.prompt}</p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <h4 className="font-semibold text-green-900 mb-2">Enhanced Prompt</h4>
                    <p className="text-green-800">{generatedAsset.enhancedPrompt}</p>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-4">
                    <h4 className="font-semibold text-purple-900 mb-2">Design Context</h4>
                    <p className="text-purple-800">
                      {generatedAsset.context.designType} • {generatedAsset.context.stylePreference} • 
                      For {generatedAsset.context.useCase}
                    </p>
                  </div>
                  <div className="bg-orange-50 rounded-lg p-4">
                    <h4 className="font-semibold text-orange-900 mb-2">OCIL Routing</h4>
                    <p className="text-orange-800">
                      {generatedAsset.ocilMetadata.reasoning}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid md:grid-cols-3 gap-4">
                  <Button
                    onClick={() => void handleSaveToGallery()}
                    disabled={isSaving}
                    size="lg"
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                  >
                    <Save className="w-5 h-5 mr-2" />
                    {isSaving ? 'Saving...' : 'Save OCIL Asset'}
                  </Button>

                  <Button
                    onClick={handleStartNewConversation}
                    variant="outline"
                    size="lg"
                    className="border-blue-600/30 text-blue-800 hover:bg-blue-50"
                  >
                    <MessageCircle className="w-5 h-5 mr-2" />
                    New Conversation
                  </Button>

                  <Button
                    onClick={handleContinueToCanvas}
                    variant="outline"
                    size="lg"
                    className="border-blue-600/30 text-blue-800 hover:bg-blue-50"
                  >
                    <Palette className="w-5 h-5 mr-2" />
                    Continue to Canvas
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </div>
              </div>
            </Card>

            {/* OCIL Instructions */}
            <Card className="bg-blue-500/10 border-blue-500/30">
              <div className="p-4 text-center">
                <p className="text-sm text-blue-900">
                  🤖 <strong>OCIL Advantage:</strong> Your design was optimized through AI conversation for better results and cost efficiency
                </p>
              </div>
            </Card>
          </div>
        )}

        {/* OCIL Help Section */}
        {showConversation && (
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
            <div className="p-6 text-center">
              <h3 className="font-semibold text-blue-900 mb-3 flex items-center justify-center gap-2">
                <Sparkles className="w-5 h-5" />
                How OCIL Works
              </h3>
              <div className="grid md:grid-cols-3 gap-4 text-sm text-blue-800">
                <div>
                  <MessageCircle className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <strong>Conversation</strong><br />
                  AI asks smart questions to understand your design needs
                </div>
                <div>
                  <Sparkles className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <strong>Optimization</strong><br />
                  Intelligent routing selects the best AI model for your request
                </div>
                <div>
                  <ArrowRight className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <strong>Enhanced Results</strong><br />
                  Better quality designs with cost savings and perfect prompts
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>
      
      {/* Development Cost Dashboard */}
      <OCILCostDashboard />
    </div>
  );
};

export default DesignOCIL;
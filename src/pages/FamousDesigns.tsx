import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { FamousDesignsGallery } from '@/components/gallery/FamousDesignsGallery';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { type FamousDesign } from '@/data/famousDesigns';
import { logger } from '@/utils/logger';

export const FamousDesigns = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleDesignSelect = (design: FamousDesign) => {
    logger.info('Selected design:', design);
  };

  const handleStyleTransfer = (design: FamousDesign) => {
    toast({
      title: "Style Transfer",
      description: `Applying ${design.movement} style to your next design`,
      duration: 3000
    });
  };

  const handleRecreateWithAI = (prompt: string) => {
    // Navigate directly to design page with AI prompt for instant purchase flow
    navigate('/design', { 
      state: { 
        initialPrompt: prompt,
        source: 'famous-designs',
        autoGenerate: true
      }
    });
    
    toast({
      title: "🎨 Recreating Masterpiece",
      description: "Creating your personalized version. This will take ~30 seconds.",
      duration: 4000
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-promptheos-cream to-promptheos-off-white">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-8">
        {/* Enhanced conversion-focused header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-promptheos-charcoal mb-4">
            Recreate Famous Art with AI 🎨
          </h1>
          <p className="text-xl text-promptheos-muted-blue mb-6">
            Transform masterpieces into custom products in under 60 seconds
          </p>
          <div className="bg-promptheos-gold/10 border border-promptheos-gold/20 rounded-lg p-4 inline-block">
            <p className="text-promptheos-charcoal font-semibold text-lg">
              ⚡ Click "Recreate" → AI generates your design → Choose product → Buy instantly
            </p>
          </div>
        </div>
        
        <FamousDesignsGallery
          onDesignSelect={handleDesignSelect}
          onStyleTransfer={handleStyleTransfer}
          onRecreateWithAI={handleRecreateWithAI}
          showHeader={false}
        />
      </div>
    </div>
  );
};

export default FamousDesigns;
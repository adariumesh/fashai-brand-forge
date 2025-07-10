import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { FamousDesignsGallery } from '@/components/gallery/FamousDesignsGallery';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { type FamousDesign } from '@/data/famousDesigns';

export const FamousDesigns = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleDesignSelect = (design: FamousDesign) => {
    console.log('Selected design:', design);
  };

  const handleStyleTransfer = (design: FamousDesign) => {
    toast({
      title: "Style Transfer",
      description: `Applying ${design.movement} style to your next design`,
      duration: 3000
    });
  };

  const handleRecreateWithAI = (prompt: string) => {
    // Navigate to design page with the AI prompt
    navigate('/design', { 
      state: { 
        initialPrompt: prompt,
        source: 'famous-designs'
      }
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-promptheos-cream to-promptheos-off-white">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-8">
        <FamousDesignsGallery
          onDesignSelect={handleDesignSelect}
          onStyleTransfer={handleStyleTransfer}
          onRecreateWithAI={handleRecreateWithAI}
          showHeader={true}
        />
      </div>
    </div>
  );
};

export default FamousDesigns;
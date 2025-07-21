
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Upload, Loader2, CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { logger } from '@/utils/logger';

interface PublishButtonProps {
  designId: string;
  imageUrl: string;
  title: string;
  description?: string;
  onPublishComplete?: (publicationId: string) => void;
}

export const PublishButton: React.FC<PublishButtonProps> = ({
  designId,
  imageUrl,
  title,
  description,
  onPublishComplete
}) => {
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const { toast } = useToast();

  const handlePublish = async () => {
    if (isPublishing || isPublished) return;

    setIsPublishing(true);
    
    try {
      logger.info('Publishing design:', { designId, title });

      // Get current user
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('User must be authenticated to publish designs');
      }

      // Create publication record
      const { data: publication, error: publishError } = await supabase
        .from('publications')
        .insert({
          design_id: designId,
          user_id: user.id,
          title: title,
          description: description || '',
          image_url: imageUrl,
          status: 'published',
          published_at: new Date().toISOString()
        })
        .select()
        .single();

      if (publishError) {
        throw publishError;
      }

      setIsPublished(true);
      
      toast({
        title: "Design Published!",
        description: "Your design has been successfully published to the gallery.",
      });

      if (onPublishComplete && publication) {
        onPublishComplete(publication.id);
      }

    } catch (error) {
      logger.error('Publication error:', error);
      
      toast({
        title: "Publication Failed",
        description: error instanceof Error ? error.message : "Failed to publish design",
        variant: "destructive",
      });
    } finally {
      setIsPublishing(false);
    }
  };

  if (isPublished) {
    return (
      <Button 
        variant="outline" 
        className="w-full bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
        disabled
      >
        <CheckCircle className="w-4 h-4 mr-2" />
        Published
      </Button>
    );
  }

  return (
    <Button 
      onClick={handlePublish}
      disabled={isPublishing}
      className="w-full"
    >
      {isPublishing ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          Publishing...
        </>
      ) : (
        <>
          <Upload className="w-4 h-4 mr-2" />
          Publish to Gallery
        </>
      )}
    </Button>
  );
};

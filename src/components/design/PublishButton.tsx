
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Share2, Upload, Eye, Globe } from 'lucide-react';
import { toast } from 'sonner';
import { logger } from '@/utils/logger';

interface PublishButtonProps {
  designId?: string;
  designUrl?: string;
  designTitle?: string;
  onPublish?: (published: boolean) => void;
}

export const PublishButton = ({ 
  designId, 
  designUrl, 
  designTitle, 
  onPublish 
}: PublishButtonProps) => {
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPublished, setIsPublished] = useState(false);

  const handlePublish = async () => {
    if (!designId || !designUrl) {
      toast.error('Design information is missing');
      return;
    }

    setIsPublishing(true);
    
    try {
      // Simulate publishing
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setIsPublished(true);
      toast.success('Design published successfully!');
      
      if (onPublish) {
        onPublish(true);
      }
      
      logger.info('Design published', {
        designId,
        designTitle: designTitle || 'Untitled Design'
      });
      
    } catch (error) {
      console.error('Publishing error:', error);
      toast.error('Failed to publish design');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    setIsPublishing(true);
    
    try {
      // Simulate unpublishing
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setIsPublished(false);
      toast.success('Design unpublished');
      
      if (onPublish) {
        onPublish(false);
      }
      
    } catch (error) {
      console.error('Unpublishing error:', error);
      toast.error('Failed to unpublish design');
    } finally {
      setIsPublishing(false);
    }
  };

  if (isPublished) {
    return (
      <div className="flex items-center gap-2">
        <Button
          onClick={handleUnpublish}
          disabled={isPublishing}
          variant="outline"
          size="sm"
          className="border-green-500 text-green-600 hover:bg-green-50"
        >
          <Globe className="w-4 h-4 mr-2" />
          {isPublishing ? 'Unpublishing...' : 'Published'}
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (designUrl) {
              navigator.clipboard.writeText(window.location.href);
              toast.success('Link copied to clipboard!');
            }
          }}
        >
          <Share2 className="w-4 h-4" />
        </Button>
      </div>
    );
  }

  return (
    <Button
      onClick={handlePublish}
      disabled={isPublishing || !designId}
      size="sm"
      className="bg-blue-600 hover:bg-blue-700 text-white"
    >
      {isPublishing ? (
        <>
          <Upload className="w-4 h-4 mr-2 animate-spin" />
          Publishing...
        </>
      ) : (
        <>
          <Eye className="w-4 h-4 mr-2" />
          Publish Design
        </>
      )}
    </Button>
  );
};

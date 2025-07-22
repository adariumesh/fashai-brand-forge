
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Share2, Eye, Globe, Lock } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { designService } from '@/lib/designService';
import { toast } from 'sonner';

interface PublishButtonProps {
  design: {
    id?: string;
    imageUrl: string;
    prompt: string;
    enhancedPrompt?: string;
  };
  onPublished?: (publishedDesign: any) => void;
}

export const PublishButton = ({ design, onPublished }: PublishButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const { user } = useAuth();

  const handlePublish = async () => {
    if (!user) {
      toast.error('Please sign in to publish designs');
      return;
    }

    if (!title.trim()) {
      toast.error('Please enter a title for your design');
      return;
    }

    setIsPublishing(true);

    try {
      const publishData = {
        title: title.trim(),
        description: description.trim(),
        tags: tags.split(',').map(tag => tag.trim()).filter(Boolean),
        isPublic,
        imageUrl: design.imageUrl,
        prompt: design.prompt,
        enhancedPrompt: design.enhancedPrompt
      };

      const result = await designService.publishDesign(user, publishData);

      if (result) {
        toast.success('Design published successfully!');
        setIsOpen(false);
        
        if (onPublished) {
          onPublished(result);
        }
      } else {
        toast.error('Failed to publish design');
      }

    } catch (error) {
      console.error('Publish error:', error);
      toast.error('Failed to publish design');
    } finally {
      setIsPublishing(false);
    }
  };

  const generateTitle = () => {
    const words = design.prompt.split(' ').slice(0, 4);
    const generatedTitle = words.map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
    setTitle(generatedTitle);
  };

  const generateTags = () => {
    const promptWords = design.prompt.toLowerCase().split(' ');
    const relevantWords = promptWords.filter(word => 
      word.length > 3 && 
      !['the', 'and', 'with', 'for', 'are', 'but', 'not'].includes(word)
    );
    setTags(relevantWords.slice(0, 5).join(', '));
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="flex items-center gap-2 border-promptheos-gold/30 text-promptheos-gold hover:bg-promptheos-gold/10"
        >
          <Share2 className="w-4 h-4" />
          Publish Design
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-promptheos-gold" />
            Publish Your Design
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Preview */}
          <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
            <img 
              src={design.imageUrl} 
              alt="Design preview"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <div className="flex gap-2">
              <Input
                id="title"
                placeholder="Enter a catchy title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={generateTitle}
                className="text-xs whitespace-nowrap"
              >
                Auto
              </Button>
            </div>
            <div className="text-xs text-gray-500">{title.length}/100</div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Describe your design..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={500}
            />
            <div className="text-xs text-gray-500">{description.length}/500</div>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label htmlFor="tags">Tags</Label>
            <div className="flex gap-2">
              <Input
                id="tags"
                placeholder="art, design, cool, vintage..."
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={generateTags}
                className="text-xs whitespace-nowrap"
              >
                Auto
              </Button>
            </div>
            <div className="text-xs text-gray-500">Separate with commas</div>
          </div>

          {/* Visibility */}
          <div className="space-y-2">
            <Label>Visibility</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={isPublic ? "default" : "outline"}
                size="sm"
                onClick={() => setIsPublic(true)}
                className="flex-1"
              >
                <Globe className="w-4 h-4 mr-2" />
                Public
              </Button>
              <Button
                type="button"
                variant={!isPublic ? "default" : "outline"}
                size="sm"
                onClick={() => setIsPublic(false)}
                className="flex-1"
              >
                <Lock className="w-4 h-4 mr-2" />
                Private
              </Button>
            </div>
          </div>

          {/* Publish Button */}
          <Button
            onClick={handlePublish}
            disabled={isPublishing || !title.trim()}
            className="w-full gold-gradient text-promptheos-charcoal font-semibold"
          >
            {isPublishing ? (
              <>
                <Eye className="w-4 h-4 mr-2 animate-pulse" />
                Publishing...
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 mr-2" />
                Publish Design
              </>
            )}
          </Button>

          <div className="text-xs text-center text-gray-500">
            {isPublic ? 'Everyone can see this design' : 'Only you can see this design'}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

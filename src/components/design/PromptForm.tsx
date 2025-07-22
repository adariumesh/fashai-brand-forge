
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Sparkles, Zap, Shuffle } from 'lucide-react';
import { openaiService } from '@/lib/openaiService';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface PromptFormProps {
  onSubmit: (prompt: string, imageUrl?: string) => void;
  initialPrompt?: string;
}

const SAMPLE_PROMPTS = [
  'Majestic dragon breathing fire',
  'Cool cat with sunglasses',
  'Abstract geometric pattern',
  'Vintage sunset landscape',
  'Minimalist mountain silhouette',
  'Neon cyberpunk skull'
];

export const PromptForm = ({ onSubmit, initialPrompt = '' }: PromptFormProps) => {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [isGenerating, setIsGenerating] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const urlPrompt = urlParams.get('prompt');
    if (urlPrompt) {
      const decodedPrompt = decodeURIComponent(urlPrompt.replace(/\+/g, ' '));
      setPrompt(decodedPrompt || '');
    }
  }, []);

  const handleSurpriseMe = () => {
    const randomPrompt = SAMPLE_PROMPTS[Math.floor(Math.random() * SAMPLE_PROMPTS.length)];
    setPrompt(randomPrompt);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!prompt.trim()) {
      document.getElementById('prompt-input')?.focus();
      return;
    }

    setIsGenerating(true);

    try {
      // Create enhanced prompt for t-shirt design
      const enhancedPrompt = `${prompt.trim()}, t-shirt design, isolated on transparent background, professional quality, print-ready, high contrast, centered composition`;

      const result = await openaiService.generateImage({
        prompt: enhancedPrompt,
        userId: user?.id || 'anonymous',
        size: '1024x1024' as const,
        quality: 'standard' as const,
        style: 'vivid' as const
      });

      if (result.success && result.imageUrl) {
        toast.success('✨ Design created successfully!');
        onSubmit(enhancedPrompt, result.imageUrl);
      } else {
        toast.error(result.errorMessage || 'Generation failed. Please try again.');
      }

    } catch (error) {
      console.error('Generation error:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card className="p-6 md:p-8 border-2 border-promptheos-gold/30 bg-white/95 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="space-y-6">
        
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Sparkles className="w-6 h-6 text-promptheos-gold" />
            <h2 className="text-2xl font-bold text-promptheos-charcoal">
              Create Your Design
            </h2>
          </div>
          <p className="text-promptheos-muted-blue">
            Describe what you want on your t-shirt
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="prompt-input" className="text-sm font-medium text-promptheos-charcoal block text-left">
            What do you want to create?
          </label>
          <Input
            id="prompt-input"
            type="text"
            placeholder="e.g., cool dragon, vintage sunset, geometric pattern..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="text-lg py-4 bg-white border-2 border-promptheos-gold/20 focus:border-promptheos-gold"
            maxLength={200}
          />
          <div className="text-right text-xs text-promptheos-muted-blue">
            {prompt.length}/200 characters
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-promptheos-charcoal block text-left">
            Try these ideas:
          </label>
          <div className="grid grid-cols-2 gap-2">
            {SAMPLE_PROMPTS.slice(0, 6).map((samplePrompt, index) => (
              <Button
                key={index}
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setPrompt(samplePrompt)}
                className="text-xs text-promptheos-muted-blue hover:text-promptheos-gold hover:bg-promptheos-gold/10 px-2 py-1 h-auto text-left justify-start"
              >
                "{samplePrompt}"
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <Button
            type="submit"
            disabled={!prompt.trim() || isGenerating}
            size="lg"
            className="w-full gold-gradient text-promptheos-charcoal font-semibold py-4 text-lg"
          >
            {isGenerating ? (
              <>
                <Sparkles className="w-5 h-5 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Zap className="w-5 h-5 mr-2" />
                Generate Design
              </>
            )}
          </Button>

          <Button
            type="button"
            onClick={handleSurpriseMe}
            variant="outline"
            size="lg"
            className="w-full border-promptheos-gold/30 text-promptheos-gold hover:bg-promptheos-gold/10"
            disabled={isGenerating}
          >
            <Shuffle className="w-5 h-5 mr-2" />
            Surprise Me!
          </Button>
        </div>

        <div className="text-center text-xs text-promptheos-muted-blue">
          <p>💡 <strong>Tip:</strong> Simple descriptions work best!</p>
        </div>
      </form>
    </Card>
  );
};

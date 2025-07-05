
import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { 
  Upload, 
  X, 
  Sparkles, 
  Palette, 
  Type, 
  Image as ImageIcon,
  Wand2,
  Play
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface StyleTag {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

interface ColorMood {
  id: string;
  name: string;
  colors: string[];
  preview: string;
}

const STYLE_TAGS: StyleTag[] = [
  { id: 'psychedelic', name: 'Psychedelic', emoji: '🌈', description: 'Trippy, colorful, surreal' },
  { id: 'cyberpunk', name: 'Cyberpunk', emoji: '🤖', description: 'Neon, futuristic, digital' },
  { id: 'retro-gaming', name: 'Retro Gaming', emoji: '🕹️', description: '8-bit, pixel art, nostalgic' },
  { id: 'y2k', name: 'Y2K', emoji: '💫', description: 'Chrome, holograms, 2000s' },
  { id: 'street-art', name: 'Street Art', emoji: '🎨', description: 'Graffiti, urban, bold' },
  { id: 'minimalist', name: 'Minimalist', emoji: '⚪', description: 'Clean, simple, elegant' },
  { id: 'abstract', name: 'Abstract', emoji: '🎭', description: 'Geometric, artistic, modern' },
  { id: 'vintage', name: 'Vintage', emoji: '📻', description: 'Retro, aged, classic' }
];

const COLOR_MOODS: ColorMood[] = [
  { 
    id: 'neon', 
    name: 'Neon', 
    colors: ['#FF00FF', '#00FFFF', '#FFFF00', '#FF4500'],
    preview: 'linear-gradient(45deg, #FF00FF, #00FFFF, #FFFF00)'
  },
  { 
    id: 'pastel', 
    name: 'Pastel', 
    colors: ['#FFB6C1', '#E6E6FA', '#98FB98', '#F0E68C'],
    preview: 'linear-gradient(45deg, #FFB6C1, #E6E6FA, #98FB98)'
  },
  { 
    id: 'monochrome', 
    name: 'Monochrome', 
    colors: ['#000000', '#FFFFFF', '#808080', '#C0C0C0'],
    preview: 'linear-gradient(45deg, #000000, #808080, #FFFFFF)'
  },
  { 
    id: 'vibrant', 
    name: 'Vibrant', 
    colors: ['#FF4500', '#32CD32', '#1E90FF', '#FFD700'],
    preview: 'linear-gradient(45deg, #FF4500, #32CD32, #1E90FF)'
  },
  { 
    id: 'earth', 
    name: 'Earth Tones', 
    colors: ['#8B4513', '#DEB887', '#6B8E23', '#CD853F'],
    preview: 'linear-gradient(45deg, #8B4513, #DEB887, #6B8E23)'
  }
];

interface UploadedImage {
  id: string;
  file: File;
  url: string;
  type: 'reference' | 'sketch' | 'logo' | 'artwork';
}

interface CreativeBriefBuilderProps {
  onBriefComplete: (brief: CreativeBrief) => void;
  initialPrompt?: string;
}

export interface CreativeBrief {
  textPrompt: string;
  uploadedImages: UploadedImage[];
  selectedStyles: string[];
  colorMood: string;
  creativeCombination: string;
  enhancedPrompt: string;
}

export const CreativeBriefBuilder = ({ onBriefComplete, initialPrompt = '' }: CreativeBriefBuilderProps) => {
  const [textPrompt, setTextPrompt] = useState(initialPrompt);
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [colorMood, setColorMood] = useState<string>('');
  const [creativeCombination, setCreativeCombination] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    files.forEach((file) => {
      if (file.type.startsWith('image/')) {
        const imageUrl = URL.createObjectURL(file);
        const newImage: UploadedImage = {
          id: Date.now().toString() + Math.random(),
          file,
          url: imageUrl,
          type: 'reference' // Default type, user can change later
        };
        
        setUploadedImages(prev => [...prev, newImage]);
      }
    });
    
    // Reset input
    if (event.target) {
      event.target.value = '';
    }
  };

  const removeImage = (imageId: string) => {
    setUploadedImages(prev => {
      const imageToRemove = prev.find(img => img.id === imageId);
      if (imageToRemove) {
        URL.revokeObjectURL(imageToRemove.url);
      }
      return prev.filter(img => img.id !== imageId);
    });
  };

  const toggleStyle = (styleId: string) => {
    setSelectedStyles(prev => 
      prev.includes(styleId) 
        ? prev.filter(id => id !== styleId)
        : [...prev, styleId]
    );
  };

  const generateEnhancedPrompt = () => {
    let enhanced = textPrompt;
    
    // Add style context
    if (selectedStyles.length > 0) {
      const styleNames = selectedStyles.map(id => 
        STYLE_TAGS.find(s => s.id === id)?.name
      ).filter(Boolean);
      enhanced += `, in ${styleNames.join(' and ')} style`;
    }
    
    // Add color mood
    if (colorMood) {
      const mood = COLOR_MOODS.find(m => m.id === colorMood);
      enhanced += `, with ${mood?.name.toLowerCase()} color palette`;
    }
    
    // Add image context
    if (uploadedImages.length > 0) {
      enhanced += `, incorporating elements from uploaded reference images`;
    }
    
    // Add creative combination instructions
    if (creativeCombination) {
      enhanced += `, ${creativeCombination}`;
    }
    
    return enhanced;
  };

  const handleCreateDesign = () => {
    if (!textPrompt.trim() && uploadedImages.length === 0) {
      toast({
        title: "Creative Brief Needed",
        description: "Add some text or upload images to get started!",
        variant: "destructive",
      });
      return;
    }

    const enhancedPrompt = generateEnhancedPrompt();
    
    const brief: CreativeBrief = {
      textPrompt,
      uploadedImages,
      selectedStyles,
      colorMood,
      creativeCombination,
      enhancedPrompt
    };

    setIsGenerating(true);
    onBriefComplete(brief);
  };

  const hasContent = textPrompt.trim() || uploadedImages.length > 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-3">
          <Wand2 className="h-8 w-8 text-promptheos-gold" />
          <h1 className="text-4xl font-bold text-promptheos-charcoal">
            Creative Brief Builder
          </h1>
        </div>
        <p className="text-xl text-promptheos-muted-blue max-w-2xl mx-auto">
          Combine text, images, and styles to create your perfect design. 
          Play, experiment, and let your creativity flow!
        </p>
      </div>

      {/* Text Input */}
      <Card className="marble-texture border-promptheos-gold/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-promptheos-charcoal">
            <Type className="h-5 w-5" />
            Describe Your Vision
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="Tell us what you want to create... 'samurai frog', 'cosmic butterfly', 'geometric mountains', anything goes!"
            value={textPrompt}
            onChange={(e) => setTextPrompt(e.target.value)}
            className="min-h-24 bg-white/80 border-promptheos-gold/30 resize-none"
            maxLength={500}
          />
          <div className="text-right text-sm text-promptheos-muted-blue">
            {textPrompt.length}/500 characters
          </div>
        </CardContent>
      </Card>

      {/* Image Upload */}
      <Card className="marble-texture border-promptheos-gold/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-promptheos-charcoal">
            <ImageIcon className="h-5 w-5" />
            Upload References
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div 
            className="border-2 border-dashed border-promptheos-gold/30 rounded-lg p-8 text-center hover:border-promptheos-gold/50 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-12 w-12 text-promptheos-gold mx-auto mb-4" />
            <p className="text-lg font-medium text-promptheos-charcoal mb-2">
              Drop images or click to upload
            </p>
            <p className="text-sm text-promptheos-muted-blue">
              Sketches, logos, reference photos, existing artwork - anything that inspires you!
            </p>
          </div>
          
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          
          {uploadedImages.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {uploadedImages.map((image) => (
                <div key={image.id} className="relative group">
                  <img
                    src={image.url}
                    alt="Uploaded reference"
                    className="w-full h-24 object-cover rounded-lg border border-promptheos-gold/20"
                  />
                  <button
                    onClick={() => removeImage(image.id)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Style Tags */}
      <Card className="marble-texture border-promptheos-gold/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-promptheos-charcoal">
            <Sparkles className="h-5 w-5" />
            Style Vibes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {STYLE_TAGS.map((style) => (
              <Button
                key={style.id}
                variant={selectedStyles.includes(style.id) ? "default" : "outline"}
                onClick={() => toggleStyle(style.id)}
                className={`h-auto p-4 flex flex-col items-center gap-2 ${
                  selectedStyles.includes(style.id)
                    ? 'bg-promptheos-gold/20 border-promptheos-gold text-promptheos-charcoal'
                    : 'border-promptheos-gold/20 hover:border-promptheos-gold/40'
                }`}
              >
                <span className="text-2xl">{style.emoji}</span>
                <span className="text-sm font-medium">{style.name}</span>
                <span className="text-xs text-center opacity-70">{style.description}</span>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Color Moods */}
      <Card className="marble-texture border-promptheos-gold/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-promptheos-charcoal">
            <Palette className="h-5 w-5" />
            Color Mood
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {COLOR_MOODS.map((mood) => (
              <Button
                key={mood.id}
                variant={colorMood === mood.id ? "default" : "outline"}
                onClick={() => setColorMood(colorMood === mood.id ? '' : mood.id)}
                className={`h-16 flex flex-col items-center gap-1 ${
                  colorMood === mood.id
                    ? 'bg-promptheos-gold/20 border-promptheos-gold'
                    : 'border-promptheos-gold/20 hover:border-promptheos-gold/40'
                }`}
              >
                <div 
                  className="w-8 h-4 rounded"
                  style={{ background: mood.preview }}
                />
                <span className="text-sm font-medium">{mood.name}</span>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Creative Combination */}
      <Card className="marble-texture border-promptheos-gold/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-promptheos-charcoal">
            <Wand2 className="h-5 w-5" />
            Creative Combo
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Any special creative instructions? 'make it look hand-drawn', 'add glitch effects', 'blend with watercolor texture'..."
            value={creativeCombination}
            onChange={(e) => setCreativeCombination(e.target.value)}
            className="bg-white/80 border-promptheos-gold/30 resize-none"
            rows={3}
          />
        </CardContent>
      </Card>

      {/* Enhanced Prompt Preview */}
      {hasContent && (
        <Card className="marble-texture border-promptheos-gold/20 bg-promptheos-gold/5">
          <CardHeader>
            <CardTitle className="text-promptheos-charcoal text-lg">AI Will Create:</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-promptheos-muted-blue italic">
              "{generateEnhancedPrompt()}"
            </p>
            {uploadedImages.length > 0 && (
              <Badge variant="outline" className="mt-2">
                + {uploadedImages.length} reference image{uploadedImages.length > 1 ? 's' : ''}
              </Badge>
            )}
          </CardContent>
        </Card>
      )}

      {/* Create Button */}
      <div className="text-center">
        <Button
          onClick={handleCreateDesign}
          disabled={!hasContent || isGenerating}
          size="lg"
          className="gold-gradient text-promptheos-charcoal font-semibold px-12 py-4 text-lg"
        >
          {isGenerating ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-promptheos-charcoal mr-3"></div>
              Creating Your Design...
            </>
          ) : (
            <>
              <Play className="h-5 w-5 mr-3" />
              Let's Create Magic!
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

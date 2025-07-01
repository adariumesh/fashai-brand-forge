
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, Lightbulb } from 'lucide-react';

interface PromptFormProps {
  onSubmit: (prompt: string) => void;
}

export const PromptForm = ({ onSubmit }: PromptFormProps) => {
  const [prompt, setPrompt] = useState('');

  const examplePrompts = [
    "A cyberpunk owl wearing headphones, vector art, neon glow",
    "Minimalist mountain landscape, black and white, geometric style", 
    "Vintage roses with thorns, watercolor style, gothic aesthetic",
    "Retro synthwave palm trees, sunset gradient, 80s vibe",
    "Abstract geometric mandala, sacred geometry, gold and blue",
    "Japanese wave pattern, hokusai style, traditional ink",
    "Space cat astronaut, cosmic background, cartoon style",
    "Typography design 'DREAM BIG', bold modern font, motivational"
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim()) {
      onSubmit(prompt.trim());
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-white mb-4">
          Describe Your Vision
        </h1>
        <p className="text-xl text-gray-300">
          Tell our AI what design you want to create
        </p>
      </div>

      <Card className="bg-slate-800/50 border-purple-800/30 mb-8">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Sparkles className="h-5 w-5 mr-2 text-purple-400" />
            Create Your Design
          </CardTitle>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Textarea
                placeholder="Describe your design in detail... Try: 'Minimalist mountain landscape with sunset colors', 'Retro 80s neon cat with synthwave background', or 'Abstract geometric pattern in blue and gold'"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="min-h-32 bg-slate-700/50 border-purple-800/30 text-white placeholder:text-gray-400 resize-none"
                maxLength={5000}
              />
              <div className="text-right text-sm text-gray-400 mt-1">
                {prompt.length}/5000 characters
              </div>
            </div>
            
            <Button
              type="submit"
              disabled={!prompt.trim()}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-3 text-lg font-semibold"
            >
              Generate Design
              <Sparkles className="ml-2 h-5 w-5" />
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="bg-slate-800/50 border-purple-800/30">
        <CardHeader>
          <CardTitle className="text-white flex items-center text-lg">
            <Lightbulb className="h-5 w-5 mr-2 text-yellow-400" />
            Need Inspiration?
          </CardTitle>
        </CardHeader>
        
        <CardContent>
          <div className="grid grid-cols-1 gap-3">
            {examplePrompts.map((example, index) => (
              <button
                key={index}
                onClick={() => setPrompt(example)}
                className="text-left p-3 bg-slate-700/30 hover:bg-slate-700/50 border border-purple-800/20 hover:border-purple-600/40 rounded-lg transition-all duration-200 text-gray-300 hover:text-white text-sm"
              >
                "{example}"
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

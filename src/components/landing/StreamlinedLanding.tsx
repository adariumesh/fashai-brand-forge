import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Sparkles, ArrowRight, Zap } from 'lucide-react';

interface StyleOption {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

const STYLE_OPTIONS: StyleOption[] = [
  { id: 'minimal', name: 'Minimal', emoji: '✨', description: 'Clean, simple, modern' },
  { id: 'bold', name: 'Bold', emoji: '🔥', description: 'Vibrant, eye-catching' },
  { id: 'artistic', name: 'Artistic', emoji: '🎨', description: 'Creative, expressive' },
  { id: 'vintage', name: 'Vintage', emoji: '📻', description: 'Retro, classic style' }
];

const INSPIRATION_PROMPTS = [
  'Cute coffee shop logo',
  'Mountain landscape sunset',
  'Abstract geometric pattern',
  'Friendly robot character',
  'Minimalist flower design'
];

export const StreamlinedLanding = () => {
  const [idea, setIdea] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const navigate = useNavigate();

  const handleStartCreating = async () => {
    if (!idea.trim()) {
      // Focus the input
      return;
    }

    setIsGenerating(true);

    // Navigate to design page with the idea and style
    const searchParams = new URLSearchParams({
      prompt: idea,
      ...(selectedStyle && { style: selectedStyle })
    });
    
    navigate(`/design?${searchParams.toString()}`);
  };

  const handleInspirationClick = (prompt: string) => {
    setIdea(prompt);
  };

  const handleSurpriseMe = () => {
    const randomPrompt = INSPIRATION_PROMPTS[Math.floor(Math.random() * INSPIRATION_PROMPTS.length)];
    const randomStyle = STYLE_OPTIONS[Math.floor(Math.random() * STYLE_OPTIONS.length)];
    setIdea(randomPrompt);
    setSelectedStyle(randomStyle.id);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Hero Section */}
      <div className="container mx-auto px-4 pt-20 pb-16">
        <div className="max-w-4xl mx-auto text-center">
          {/* Main Headline */}
          <div className="mb-8">
            <h1 className="text-4xl md:text-6xl font-bold text-slate-900 dark:text-white mb-4">
              Turn Any Idea Into
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                {' '}Professional Designs
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-slate-600 dark:text-slate-300 mb-6">
              AI-powered design creation in 30 seconds. No design skills required.
            </p>
          </div>

          {/* Main Creation Interface */}
          <Card className="p-8 mb-8 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-0 shadow-xl">
            <div className="space-y-6">
              {/* Idea Input */}
              <div>
                <label htmlFor="idea-input" className="block text-left text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Describe your design idea
                </label>
                <div className="relative">
                  <Input
                    id="idea-input"
                    type="text"
                    placeholder="e.g., a friendly coffee shop logo with mountains..."
                    value={idea}
                    onChange={(e) => setIdea(e.target.value)}
                    className="text-lg py-4 pr-12 border-2 focus:border-blue-500 dark:focus:border-blue-400"
                    onKeyDown={(e) => e.key === 'Enter' && handleStartCreating()}
                  />
                  <Sparkles className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                </div>
              </div>

              {/* Style Selection */}
              <div>
                <label className="block text-left text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                  Choose a style (optional)
                </label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {STYLE_OPTIONS.map((style) => (
                    <button
                      key={style.id}
                      onClick={() => setSelectedStyle(selectedStyle === style.id ? '' : style.id)}
                      className={`p-3 rounded-lg border-2 transition-all duration-200 text-left ${
                        selectedStyle === style.id
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                          : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500'
                      }`}
                    >
                      <div className="text-lg mb-1">{style.emoji}</div>
                      <div className="font-medium text-sm text-slate-900 dark:text-white">{style.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{style.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <Button
                  onClick={handleStartCreating}
                  disabled={!idea.trim() || isGenerating}
                  className="flex-1 py-4 text-lg font-semibold bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50"
                  size="lg"
                >
                  {isGenerating ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Creating...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Zap className="w-5 h-5" />
                      Create Design
                      <ArrowRight className="w-5 h-5" />
                    </div>
                  )}
                </Button>
                
                <Button
                  onClick={handleSurpriseMe}
                  variant="outline"
                  disabled={isGenerating}
                  className="py-4 px-6 text-lg font-medium border-2"
                  size="lg"
                >
                  <Sparkles className="w-5 h-5 mr-2" />
                  Surprise Me
                </Button>
              </div>
            </div>
          </Card>

          {/* Inspiration Section */}
          <div className="mb-12">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
              Need inspiration? Try these ideas:
            </h3>
            <div className="flex flex-wrap justify-center gap-3">
              {INSPIRATION_PROMPTS.map((prompt, index) => (
                <button
                  key={index}
                  onClick={() => handleInspirationClick(prompt)}
                  className="px-4 py-2 bg-white dark:bg-slate-700 rounded-full text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:border-blue-300 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all duration-200"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Simple Value Props */}
          <div className="grid md:grid-cols-3 gap-6 max-w-3xl mx-auto">
            <div className="text-center">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-3">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">AI-Powered</h4>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Professional designs generated by advanced AI in seconds
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">Mobile-First</h4>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Touch-optimized interface works perfectly on any device
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                </svg>
              </div>
              <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">Export Ready</h4>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Download high-quality files ready for print or digital use
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import { Loader2, Sparkles, Wand2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export const LoadingState = () => {
  return (
    <div className="max-w-2xl mx-auto">
      <Card className="bg-white/80 backdrop-blur-sm border-accent marble-shadow">
        <CardContent className="p-12 text-center">
          <div className="relative mb-8">
            <div className="absolute inset-0 bg-gradient-to-r from-yellow-600/20 to-accent/20 rounded-full blur-3xl"></div>
            <div className="relative bg-accent/30 rounded-full p-6 w-24 h-24 mx-auto flex items-center justify-center">
              <Loader2 className="h-12 w-12 text-yellow-600 animate-spin" />
            </div>
          </div>
          
          <h2 className="text-2xl font-bold text-slate-800 mb-4">
            Creating Your Design
          </h2>
          
          <p className="text-slate-600 mb-8">
            Our AI is working its magic to bring your vision to life...
          </p>
          
          <div className="space-y-4">
            <div className="flex items-center justify-center text-yellow-600">
              <Sparkles className="h-4 w-4 mr-2" />
              <span className="text-sm">Generating artwork with AI</span>
            </div>
            <div className="flex items-center justify-center text-yellow-600">
              <Wand2 className="h-4 w-4 mr-2" />
              <span className="text-sm">Removing background for transparency</span>
            </div>
          </div>
          
          <div className="mt-8 bg-accent/30 rounded-lg p-4">
            <div className="text-sm text-slate-600">
              This usually takes 30-60 seconds
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

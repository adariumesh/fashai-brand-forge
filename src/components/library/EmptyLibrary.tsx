
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Palette, Plus } from 'lucide-react';

interface EmptyLibraryProps {
  onCreateNew: () => void;
}

export const EmptyLibrary = ({ onCreateNew }: EmptyLibraryProps) => {
  return (
    <Card className="bg-white/80 backdrop-blur-sm border-accent marble-shadow max-w-md mx-auto">
      <CardContent className="p-12 text-center">
        <div className="bg-yellow-600/10 rounded-full p-6 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
          <Palette className="h-12 w-12 text-yellow-600" />
        </div>
        
        <h3 className="text-xl font-bold text-slate-800 mb-2">
          No Designs Yet
        </h3>
        
        <p className="text-slate-600 mb-6">
          Start creating your first AI-powered design and build your creative library.
        </p>
        
        <Button
          onClick={onCreateNew}
          className="gold-gradient text-slate-800 hover:gold-glow font-semibold"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Your First Design
        </Button>
      </CardContent>
    </Card>
  );
};


import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Palette, Plus } from 'lucide-react';

interface EmptyLibraryProps {
  onCreateNew: () => void;
}

export const EmptyLibrary = ({ onCreateNew }: EmptyLibraryProps) => {
  return (
    <Card className="bg-slate-800/50 border-purple-800/30 max-w-md mx-auto">
      <CardContent className="p-12 text-center">
        <div className="bg-purple-600/20 rounded-full p-6 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
          <Palette className="h-12 w-12 text-purple-400" />
        </div>
        
        <h3 className="text-xl font-bold text-white mb-2">
          No Designs Yet
        </h3>
        
        <p className="text-gray-300 mb-6">
          Start creating your first AI-powered design and build your creative library.
        </p>
        
        <Button
          onClick={onCreateNew}
          className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Your First Design
        </Button>
      </CardContent>
    </Card>
  );
};

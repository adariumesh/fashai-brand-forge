
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface PlacementControlsProps {
  selectedPlacements: string[];
  onPlacementChange: (placements: string[]) => void;
}

export const PlacementControls = ({ selectedPlacements, onPlacementChange }: PlacementControlsProps) => {
  const togglePlacement = (placement: string) => {
    if (selectedPlacements.includes(placement)) {
      const newPlacements = selectedPlacements.filter(p => p !== placement);
      if (newPlacements.length > 0) {
        onPlacementChange(newPlacements);
      }
    } else {
      onPlacementChange([...selectedPlacements, placement]);
    }
  };

  return (
    <Card className="bg-slate-800/50 border-purple-800/30 mb-8">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span>Placement Options</span>
          <Badge variant="secondary" className="bg-purple-600/20 text-purple-400">
            {selectedPlacements.length} selected
          </Badge>
        </CardTitle>
      </CardHeader>
      
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button
            variant={selectedPlacements.includes('front') ? 'default' : 'outline'}
            onClick={() => togglePlacement('front')}
            className={`
              h-20 text-lg font-semibold transition-all duration-200
              ${selectedPlacements.includes('front')
                ? 'bg-purple-600 hover:bg-purple-700 text-white'
                : 'border-purple-600 text-purple-400 hover:bg-purple-600 hover:text-white'
              }
            `}
          >
            Front Placement
          </Button>
          
          <Button
            variant={selectedPlacements.includes('back') ? 'default' : 'outline'}
            onClick={() => togglePlacement('back')}
            className={`
              h-20 text-lg font-semibold transition-all duration-200
              ${selectedPlacements.includes('back')
                ? 'bg-purple-600 hover:bg-purple-700 text-white'
                : 'border-purple-600 text-purple-400 hover:bg-purple-600 hover:text-white'
              }
            `}
          >
            Back Placement
          </Button>
        </div>
        
        <div className="mt-4 text-center">
          <p className="text-gray-400 text-sm">
            Select one or both placements to see your design on the product
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

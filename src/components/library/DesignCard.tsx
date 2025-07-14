
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Design } from '@/pages/Library';
import { Calendar, ShoppingCart, Share2, DollarSign } from 'lucide-react';

interface DesignCardProps {
  design: Design;
  onSelect?: (design: Design) => void;
  onShare?: (design: Design) => void;
  onSell?: (design: Design) => void;
}

export const DesignCard = ({ design, onSelect, onShare, onSell }: DesignCardProps) => {
  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <Card className="bg-white/80 backdrop-blur-sm border-accent marble-shadow hover:gold-glow transition-all duration-300 hover:transform hover:scale-105">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <Badge variant="secondary" className="bg-yellow-600/10 text-yellow-700 border-yellow-600/20">
            {design.placements.join(' + ')}
          </Badge>
          <div className="flex items-center text-slate-500 text-xs">
            <Calendar className="h-3 w-3 mr-1" />
            {formatDate(design.created_at)}
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="bg-white rounded-lg p-4 mb-4 border border-accent">
          <img
            src={design.asset_url}
            alt="Design"
            className="w-full h-32 object-contain"
          />
        </div>
        
        <p className="text-slate-600 text-sm mb-4 line-clamp-2">
          "{design.prompt}"
        </p>
        
        {design.mockups.length > 0 && (
          <div className="grid grid-cols-2 gap-2 mb-4">
            {design.mockups.slice(0, 2).map((mockup, index) => (
              <div key={index} className="bg-accent/30 rounded p-2">
                <img
                  src={mockup.url}
                  alt={`${mockup.placement} placement`}
                  className="w-full h-16 object-contain"
                />
                <p className="text-xs text-slate-500 text-center mt-1 capitalize">
                  {mockup.placement}
                </p>
              </div>
            ))}
          </div>
        )}
        
        {/* Monetization Action Buttons */}
        <div className="flex gap-2 mt-4">
          <Button 
            size="sm" 
            onClick={() => onSelect?.(design)}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white"
          >
            <ShoppingCart className="w-3 h-3 mr-1" />
            Buy Again
          </Button>
          <Button 
            size="sm" 
            variant="outline"
            onClick={() => onShare?.(design)}
            className="border-blue-500 text-blue-600 hover:bg-blue-50"
          >
            <Share2 className="w-3 h-3" />
          </Button>
          <Button 
            size="sm" 
            variant="outline"
            onClick={() => onSell?.(design)}
            className="border-purple-500 text-purple-600 hover:bg-purple-50"
          >
            <DollarSign className="w-3 h-3" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};


import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Design } from '@/pages/Library';
import { Calendar } from 'lucide-react';

interface DesignCardProps {
  design: Design;
}

export const DesignCard = ({ design }: DesignCardProps) => {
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
          <div className="grid grid-cols-2 gap-2">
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
      </CardContent>
    </Card>
  );
};

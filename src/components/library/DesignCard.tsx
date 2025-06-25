
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Design } from '@/pages/Library';
import { Calendar } from 'lucide-react';

interface DesignCardProps {
  design: Design;
}

export const DesignCard = ({ design }: DesignCardProps) => {
  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';
    return new Date(timestamp.seconds * 1000).toLocaleDateString();
  };

  return (
    <Card className="bg-slate-800/50 border-purple-800/30 hover:border-purple-600/50 transition-all duration-300 hover:transform hover:scale-105">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <Badge variant="secondary" className="bg-purple-600/20 text-purple-400">
            {design.placements.join(' + ')}
          </Badge>
          <div className="flex items-center text-gray-400 text-xs">
            <Calendar className="h-3 w-3 mr-1" />
            {formatDate(design.createdAt)}
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="bg-white rounded-lg p-4 mb-4">
          <img
            src={design.assetUrl}
            alt="Design"
            className="w-full h-32 object-contain"
          />
        </div>
        
        <p className="text-gray-300 text-sm mb-4 line-clamp-2">
          "{design.prompt}"
        </p>
        
        {design.mockups.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {design.mockups.slice(0, 2).map((mockup, index) => (
              <div key={index} className="bg-slate-700/30 rounded p-2">
                <img
                  src={mockup.url}
                  alt={`${mockup.placement} placement`}
                  className="w-full h-16 object-contain"
                />
                <p className="text-xs text-gray-400 text-center mt-1 capitalize">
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

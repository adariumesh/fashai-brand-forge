
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface InspirationItem {
  id: string;
  subject: string;
  style: string;
  category: string;
  imageUrl: string;
  variations?: string[];
}

interface InspirationGalleryProps {
  inspirations: InspirationItem[];
  onLoadInspiration: (inspiration: InspirationItem) => void;
  onGenerateVariation: (inspirationId: string) => void;
}

export const InspirationGallery = ({ 
  inspirations, 
  onLoadInspiration, 
  onGenerateVariation 
}: InspirationGalleryProps) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {inspirations.map((inspiration) => (
        <Card
          key={inspiration.id}
          className="cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:shadow-lg border-promptheos-gold/20 hover:border-promptheos-gold/40 group"
          onClick={() => onLoadInspiration(inspiration)}
        >
          <CardContent className="p-4 space-y-3">
            {/* Visual Preview */}
            <div className="aspect-video rounded-lg overflow-hidden bg-promptheos-cloud-grey/20 relative">
              <img 
                src={inspiration.imageUrl} 
                alt={inspiration.subject}
                className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-110"
                onError={(e) => {
                  // Fallback to generated placeholder
                  (e.target as HTMLImageElement).src = `https://via.placeholder.com/300x200/F3F4F6/6B7280?text=${inspiration.category}`;
                }}
              />
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-8 w-8 p-0 bg-white/80 hover:bg-white"
                  onClick={(e) => {
                    e.stopPropagation();
                    onGenerateVariation(inspiration.id);
                  }}
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            {/* Content */}
            <div className="space-y-2">
              <div className="flex items-start justify-between">
                <Badge 
                  variant="outline" 
                  className="text-xs text-promptheos-gold border-promptheos-gold/30"
                >
                  {inspiration.category}
                </Badge>
                <Sparkles className="h-4 w-4 text-promptheos-gold/60 group-hover:text-promptheos-gold transition-colors" />
              </div>
              
              <p className="text-promptheos-charcoal font-medium text-sm leading-relaxed line-clamp-2">
                {inspiration.subject}
              </p>
              
              <p className="text-promptheos-muted-blue text-xs">
                Style: {inspiration.style}
              </p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};


import { Card, CardContent } from '@/components/ui/card';

interface StyleExampleProps {
  name: string;
  description: string;
  imageUrl: string;
  isSelected: boolean;
  onClick: () => void;
}

export const StyleExample = ({ name, description, imageUrl, isSelected, onClick }: StyleExampleProps) => {
  return (
    <Card 
      className={`cursor-pointer transition-all duration-200 hover:scale-105 ${
        isSelected 
          ? 'ring-2 ring-promptheos-gold border-promptheos-gold shadow-lg' 
          : 'border-promptheos-gold/20 hover:border-promptheos-gold/40'
      }`}
      onClick={onClick}
    >
      <CardContent className="p-3">
        <div className="aspect-square mb-2 rounded-lg overflow-hidden bg-promptheos-cloud-grey/20">
          <img 
            src={imageUrl} 
            alt={name}
            className="w-full h-full object-cover"
            onError={(e) => {
              // Fallback to placeholder if image fails to load
              (e.target as HTMLImageElement).src = `https://via.placeholder.com/120x120/E5E7EB/6B7280?text=${name.split(' ')[0]}`;
            }}
          />
        </div>
        <h4 className="font-semibold text-sm text-promptheos-charcoal mb-1">{name}</h4>
        <p className="text-xs text-promptheos-muted-blue">{description}</p>
      </CardContent>
    </Card>
  );
};

interface StyleGridProps {
  styles: Array<{
    name: string;
    description: string;
    imageUrl: string;
  }>;
  selectedStyles: string[];
  onStyleToggle: (styleName: string) => void;
}

export const StyleGrid = ({ styles, selectedStyles, onStyleToggle }: StyleGridProps) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
      {styles.map((style) => (
        <StyleExample
          key={style.name}
          name={style.name}
          description={style.description}
          imageUrl={style.imageUrl}
          isSelected={selectedStyles.includes(style.name)}
          onClick={() => onStyleToggle(style.name)}
        />
      ))}
    </div>
  );
};

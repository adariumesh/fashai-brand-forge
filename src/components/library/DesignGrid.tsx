
import { DesignCard } from './DesignCard';
import { Design } from '@/pages/Library';

interface DesignGridProps {
  designs: Design[];
  onDesignSelect?: (design: Design) => void;
  onShareDesign?: (design: Design) => void;
  onSellDesign?: (design: Design) => void;
}

export const DesignGrid = ({ 
  designs, 
  onDesignSelect, 
  onShareDesign, 
  onSellDesign 
}: DesignGridProps) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {designs.map((design) => (
        <DesignCard 
          key={design.id} 
          design={design}
          onSelect={onDesignSelect}
          onShare={onShareDesign}
          onSell={onSellDesign}
        />
      ))}
    </div>
  );
};

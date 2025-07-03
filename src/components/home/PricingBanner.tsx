
import { Package, Clock } from 'lucide-react';

export const PricingBanner = () => {
  return (
    <div className="bg-white/80 backdrop-blur-sm border border-promptheos-gold/30 rounded-xl p-6 marble-shadow hover:divine-shadow transition-all duration-300">
      <div className="text-center space-y-4">
        <div className="flex justify-center items-center gap-3">
          <div className="bg-promptheos-gold/20 rounded-lg p-2">
            <Package className="h-6 w-6 text-promptheos-gold" />
          </div>
          <div>
            <div className="text-2xl font-bold text-promptheos-charcoal">
              $19.99 per shirt
            </div>
            <div className="text-sm text-promptheos-muted-blue">+ shipping</div>
          </div>
        </div>
        
        <div className="flex justify-center items-center gap-2 text-promptheos-muted-blue">
          <Clock className="h-4 w-4" />
          <span className="text-sm">Ships in 3-5 business days</span>
        </div>
      </div>
    </div>
  );
};

import { Truck, DollarSign } from 'lucide-react';
import { Card } from '@/components/ui/card';

export const PricingBanner = () => {
  return (
    <Card className="w-full max-w-4xl mx-auto bg-gradient-to-r from-promptheos-gold/10 to-promptheos-gold/5 border-2 border-promptheos-gold/30 shadow-lg mb-8">
      <div className="flex flex-col md:flex-row items-center justify-center gap-6 p-6">
        {/* Price */}
        <div className="flex items-center gap-3 text-center md:text-left">
          <div className="bg-promptheos-gold/20 p-3 rounded-full">
            <DollarSign className="w-6 h-6 text-promptheos-gold" />
          </div>
          <div>
            <div className="text-2xl md:text-3xl font-bold text-promptheos-charcoal">
              $19.99 per shirt
            </div>
            <div className="text-sm text-promptheos-muted-blue">
              + shipping
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="hidden md:block w-px h-12 bg-promptheos-gold/30"></div>
        <div className="md:hidden w-12 h-px bg-promptheos-gold/30"></div>

        {/* Delivery */}
        <div className="flex items-center gap-3 text-center md:text-left">
          <div className="bg-promptheos-gold/20 p-3 rounded-full">
            <Truck className="w-6 h-6 text-promptheos-gold" />
          </div>
          <div>
            <div className="text-xl md:text-2xl font-semibold text-promptheos-charcoal">
              Ships in 3-5 days
            </div>
            <div className="text-sm text-promptheos-muted-blue">
              Business days
            </div>
          </div>
        </div>
      </div>

      {/* Mobile-optimized guarantee strip */}
      <div className="bg-promptheos-gold/20 py-2 px-6 text-center border-t border-promptheos-gold/20">
        <span className="text-sm font-medium text-promptheos-charcoal">
          💯 100% Satisfaction Guarantee
        </span>
      </div>
    </Card>
  );
};
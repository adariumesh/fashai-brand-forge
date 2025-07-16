import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { ShoppingCart, Sparkles } from 'lucide-react';

interface StickyPurchaseButtonProps {
  price: number;
  onPurchase: () => void;
  disabled?: boolean;
  loading?: boolean;
  showPrice?: boolean;
  variant?: 'generate' | 'purchase';
}

export const StickyPurchaseButton = ({
  price,
  onPurchase,
  disabled = false,
  loading = false,
  showPrice = true,
  variant = 'purchase'
}: StickyPurchaseButtonProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      
      // Show button when scrolled past header
      setIsVisible(scrollTop > 200);
      
      // Hide when near bottom to avoid overlapping with footer
      setIsAtBottom(scrollTop + windowHeight > documentHeight - 100);
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Initial check
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (!isVisible || isAtBottom) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 md:hidden">
      <div className="bg-white/95 backdrop-blur-sm border border-promptheos-gold/20 rounded-2xl p-3 shadow-lg">
        <Button
          onClick={onPurchase}
          disabled={disabled || loading}
          size="lg"
          className="w-full gold-gradient text-promptheos-charcoal font-semibold py-4 text-lg relative overflow-hidden"
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-promptheos-charcoal"></div>
              {variant === 'generate' ? 'Creating...' : 'Processing...'}
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2">
              {variant === 'generate' ? (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Generate Design</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-5 h-5" />
                  <span>Create Order</span>
                  {showPrice && (
                    <span className="ml-2 px-2 py-1 bg-promptheos-charcoal text-promptheos-gold text-sm rounded-full">
                      ${price.toFixed(2)}
                    </span>
                  )}
                </>
              )}
            </div>
          )}
        </Button>
        
        {/* Shipping info */}
        <div className="text-center mt-2">
          <p className="text-xs text-promptheos-muted-blue">
            📦 Orders created without payment • Contact support for processing
          </p>
        </div>
      </div>
    </div>
  );
};
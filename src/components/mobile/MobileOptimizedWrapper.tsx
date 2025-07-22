
import { ReactNode, useEffect, useState } from 'react';
import { MobileNavigationBar } from './MobileNavigationBar';
import { StickyPurchaseButton } from './StickyPurchaseButton';
import { MobilePerformanceMonitor } from './MobilePerformanceMonitor';

interface MobileOptimizedWrapperProps {
  children: ReactNode;
  showPurchaseButton?: boolean;
  purchaseData?: {
    price: number;
    onPurchase: () => void;
  };
}

export const MobileOptimizedWrapper = ({
  children,
  showPurchaseButton = false,
  purchaseData
}: MobileOptimizedWrapperProps) => {
  const [isMobile, setIsMobile] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      const landscape = window.innerWidth > window.innerHeight && window.innerWidth < 1024;
      setIsMobile(mobile);
      setIsLandscape(landscape);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    window.addEventListener('orientationchange', checkMobile);

    return () => {
      window.removeEventListener('resize', checkMobile);
      window.removeEventListener('orientationchange', checkMobile);
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Performance Monitor for mobile */}
      {isMobile && <MobilePerformanceMonitor />}
      
      {/* Main Content with mobile padding */}
      <div className={`${isMobile ? 'mobile-nav-padding' : ''} ${isLandscape ? 'landscape-optimized' : ''}`}>
        {children}
      </div>

      {/* Mobile Navigation */}
      {isMobile && <MobileNavigationBar />}

      {/* Sticky Purchase Button */}
      {showPurchaseButton && purchaseData && isMobile && (
        <StickyPurchaseButton
          price={purchaseData.price}
          onPurchase={purchaseData.onPurchase}
        />
      )}

      {/* Mobile-specific styles */}
      <style dangerouslySetInnerHTML={{
        __html: `
          .mobile-nav-padding {
            padding-bottom: 4rem;
          }
          
          .landscape-optimized {
            padding-top: 0.5rem;
            padding-bottom: 3rem;
          }
          
          @media (min-width: 768px) {
            .mobile-nav-padding {
              padding-bottom: 0;
            }
            
            .landscape-optimized {
              padding-top: 0;
              padding-bottom: 0;
            }
          }

          /* Touch target improvements */
          @media (max-width: 767px) {
            button, .clickable {
              min-height: 44px;
              min-width: 44px;
            }
            
            input, textarea, select {
              font-size: 16px; /* Prevent zoom on iOS */
            }
            
            /* Improve text readability */
            body {
              -webkit-font-smoothing: antialiased;
              -moz-osx-font-smoothing: grayscale;
            }
            
            /* Safe area handling for newer iPhones */
            .safe-area-bottom {
              padding-bottom: env(safe-area-inset-bottom);
            }
            
            .safe-area-top {
              padding-top: env(safe-area-inset-top);
            }
          }

          /* Performance optimizations */
          @media (max-width: 767px) {
            * {
              -webkit-tap-highlight-color: transparent;
            }
            
            img {
              image-rendering: -webkit-optimize-contrast;
            }
            
            .will-change-transform {
              will-change: transform;
            }
            
            /* Reduce motion for better performance */
            @media (prefers-reduced-motion: reduce) {
              *, *::before, *::after {
                animation-duration: 0.01ms !important;
                animation-iteration-count: 1 !important;
                transition-duration: 0.01ms !important;
              }
            }
          }
        `
      }} />
    </div>
  );
};

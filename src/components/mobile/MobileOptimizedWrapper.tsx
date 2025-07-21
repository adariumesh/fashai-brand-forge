// Mobile-First Optimization Wrapper - Phase 1 Compliance
// Features: Touch-first, thumb-reachable UI, 60fps animations, <2s load

import { useState, useEffect, useCallback } from 'react';
import { usePhase1WorkflowStore } from '@/stores/phase1WorkflowStore';

interface MobileOptimizedWrapperProps {
  children: React.ReactNode;
}

interface ViewportDimensions {
  width: number;
  height: number;
  isMobile: boolean;
  isLandscape: boolean;
  safeAreaTop: number;
  safeAreaBottom: number;
}

export const MobileOptimizedWrapper = ({ children }: MobileOptimizedWrapperProps) => {
  const [viewport, setViewport] = useState<ViewportDimensions>({
    width: typeof window !== 'undefined' ? window.innerWidth : 375,
    height: typeof window !== 'undefined' ? window.innerHeight : 667,
    isMobile: typeof window !== 'undefined' ? window.innerWidth < 768 : true,
    isLandscape: typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : false,
    safeAreaTop: 0,
    safeAreaBottom: 0
  });

  const [touchCapabilities, setTouchCapabilities] = useState({
    hasTouch: false,
    maxTouchPoints: 0,
    thumbReach: 0
  });

  const { actions } = usePhase1WorkflowStore();

  // Detect device capabilities
  const detectMobileCapabilities = useCallback(() => {
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const maxTouchPoints = navigator.maxTouchPoints || 0;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const isMobile = width < 768;
    const isLandscape = width > height;
    
    // Calculate thumb reach zones (75px from bottom on mobile)
    const thumbReach = isMobile ? Math.min(width * 0.6, 300) : 0;
    
    // Safe area calculations for notched devices
    const safeAreaTop = parseInt(getComputedStyle(document.documentElement)
      .getPropertyValue('--safe-area-inset-top').replace('px', '')) || 0;
    const safeAreaBottom = parseInt(getComputedStyle(document.documentElement)
      .getPropertyValue('--safe-area-inset-bottom').replace('px', '')) || 0;

    setViewport({
      width,
      height,
      isMobile,
      isLandscape,
      safeAreaTop,
      safeAreaBottom
    });

    setTouchCapabilities({
      hasTouch,
      maxTouchPoints,
      thumbReach
    });

    // Update store with mobile optimization settings
    actions.setMobileOptimization(isMobile, hasTouch);

    // Apply CSS custom properties for mobile optimization
    document.documentElement.style.setProperty('--viewport-width', `${width}px`);
    document.documentElement.style.setProperty('--viewport-height', `${height}px`);
    document.documentElement.style.setProperty('--thumb-reach', `${thumbReach}px`);
    document.documentElement.style.setProperty('--safe-area-top', `${safeAreaTop}px`);
    document.documentElement.style.setProperty('--safe-area-bottom', `${safeAreaBottom}px`);

    // Apply mobile-specific classes
    document.body.classList.toggle('mobile-optimized', isMobile);
    document.body.classList.toggle('touch-enabled', hasTouch);
    document.body.classList.toggle('landscape-mode', isLandscape);

  }, [actions]);

  // Optimized resize handler with debouncing
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    
    const handleResize = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(detectMobileCapabilities, 16); // ~60fps
    };

    // Initial detection
    detectMobileCapabilities();

    // Listen for resize and orientation changes
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      clearTimeout(timeoutId);
    };
  }, [detectMobileCapabilities]);

  // Performance optimizations for mobile
  useEffect(() => {
    if (viewport.isMobile) {
      // Enable hardware acceleration for 60fps animations
      document.documentElement.style.setProperty('transform', 'translateZ(0)');
      
      // Optimize scrolling performance
      document.documentElement.style.setProperty('-webkit-overflow-scrolling', 'touch');
      document.documentElement.style.setProperty('scroll-behavior', 'smooth');
      
      // Prevent zoom on input focus (iOS)
      const metaViewport = document.querySelector('meta[name="viewport"]');
      if (metaViewport) {
        metaViewport.setAttribute('content', 
          'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
        );
      }
      
      // Optimize touch responsiveness
      document.documentElement.style.setProperty('touch-action', 'manipulation');
      document.documentElement.style.setProperty('-ms-touch-action', 'manipulation');
    }
  }, [viewport.isMobile]);

  // Mobile-specific styles
  const mobileStyles = viewport.isMobile ? {
    paddingTop: viewport.safeAreaTop,
    paddingBottom: Math.max(viewport.safeAreaBottom, 20),
    minHeight: '100vh',
    WebkitOverflowScrolling: 'touch' as const
  } : {};

  return (
    <div 
      className={`
        mobile-wrapper
        ${viewport.isMobile ? 'mobile-optimized' : 'desktop-optimized'}
        ${touchCapabilities.hasTouch ? 'touch-enabled' : 'pointer-enabled'}
        ${viewport.isLandscape ? 'landscape' : 'portrait'}
      `}
      style={mobileStyles}
    >
      {/* Mobile performance and capability indicators */}
      {viewport.isMobile && (
        <div className="mobile-debug-info fixed bottom-0 left-0 z-50 bg-black bg-opacity-50 text-white text-xs p-2 rounded-tr opacity-20 hover:opacity-100 transition-opacity">
          <div>📱 {viewport.width}×{viewport.height}</div>
          <div>👆 {touchCapabilities.maxTouchPoints} touch points</div>
          <div>🔄 {viewport.isLandscape ? 'Landscape' : 'Portrait'}</div>
          <div>📏 Thumb: {touchCapabilities.thumbReach}px</div>
        </div>
      )}
      
      {children}
      
      {/* Mobile-specific styles injection */}
      <style jsx>{`
        .mobile-wrapper {
          --mobile-tap-size: 44px;
          --mobile-margin: 16px;
          --mobile-padding: 12px;
          --thumb-zone-height: 120px;
          --safe-tap-area: 8px;
        }
        
        .mobile-optimized {
          font-size: 16px; /* Prevent zoom on iOS */
        }
        
        .touch-enabled * {
          /* Optimize touch targets */
          min-height: var(--mobile-tap-size);
          min-width: var(--mobile-tap-size);
        }
        
        .touch-enabled button,
        .touch-enabled .clickable {
          /* Touch-friendly buttons */
          padding: var(--mobile-padding);
          margin: var(--safe-tap-area);
          border-radius: 8px;
          transition: transform 0.1s ease-out, background-color 0.1s ease-out;
          will-change: transform;
        }
        
        .touch-enabled button:active,
        .touch-enabled .clickable:active {
          transform: scale(0.98);
        }
        
        /* Thumb-reachable zones */
        .thumb-zone {
          position: fixed;
          bottom: var(--safe-area-bottom, 0);
          left: 0;
          right: 0;
          height: var(--thumb-zone-height);
          pointer-events: none;
          z-index: 1000;
        }
        
        .thumb-zone > * {
          pointer-events: auto;
        }
        
        /* Performance optimizations */
        .mobile-optimized * {
          -webkit-tap-highlight-color: transparent;
          -webkit-touch-callout: none;
          -webkit-user-select: none;
          user-select: none;
        }
        
        .mobile-optimized input,
        .mobile-optimized textarea {
          -webkit-user-select: text;
          user-select: text;
        }
        
        /* 60fps animations */
        .mobile-optimized .animated {
          will-change: transform, opacity;
          backface-visibility: hidden;
          perspective: 1000px;
        }
        
        /* Landscape optimizations */
        .landscape .mobile-wrapper {
          --mobile-margin: 8px;
          --mobile-padding: 8px;
        }
        
        /* Dark mode optimization for OLED */
        @media (prefers-color-scheme: dark) {
          .mobile-optimized {
            background-color: #000000;
          }
        }
        
        /* High DPI optimizations */
        @media (-webkit-min-device-pixel-ratio: 2) {
          .mobile-optimized {
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
          }
        }
        
        /* Reduce motion for accessibility */
        @media (prefers-reduced-motion: reduce) {
          .mobile-optimized * {
            transition: none !important;
            animation: none !important;
          }
        }
        
        /* Focus management for accessibility */
        .mobile-optimized :focus-visible {
          outline: 2px solid #3b82f6;
          outline-offset: 2px;
        }
      `}</style>
    </div>
  );
};
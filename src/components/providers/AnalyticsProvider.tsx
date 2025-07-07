import React, { createContext, useContext, useEffect, ReactNode } from 'react';
import { AnalyticsService } from '@/utils/analyticsService';

interface AnalyticsContextType {
  analytics: AnalyticsService;
}

const AnalyticsContext = createContext<AnalyticsContextType | null>(null);

interface AnalyticsProviderProps {
  children: ReactNode;
}

const analyticsService = new AnalyticsService();

export const AnalyticsProvider: React.FC<AnalyticsProviderProps> = ({ children }) => {
  useEffect(() => {
    // Initialize analytics when provider mounts
    if (analyticsService.isEnabled()) {
      // Track app initialization
      analyticsService.track('App Initialized', {
        timestamp: new Date().toISOString(),
        user_agent: navigator.userAgent,
        screen_resolution: `${screen.width}x${screen.height}`,
        viewport_size: `${window.innerWidth}x${window.innerHeight}`,
        language: navigator.language,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      });

      // Set up automatic tracking
      analyticsService.setupAutoTracking();

      // Track page view
      analyticsService.trackPageView('Canvas Editor');
    }

    // Cleanup on unmount
    return () => {
      if (analyticsService.isEnabled()) {
        analyticsService.trackSessionEnd();
      }
    };
  }, []);

  return (
    <AnalyticsContext.Provider value={{ analytics: analyticsService }}>
      {children}
    </AnalyticsContext.Provider>
  );
};

export const useAnalytics = (): AnalyticsService => {
  const context = useContext(AnalyticsContext);
  if (!context) {
    throw new Error('useAnalytics must be used within an AnalyticsProvider');
  }
  return context.analytics;
};
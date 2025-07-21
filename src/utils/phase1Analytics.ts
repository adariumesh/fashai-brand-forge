/**
 * Phase 1 Analytics System
 * Tracks 90% first-design completion rate from CLAUDE.md
 */

interface DesignJourneyStep {
  step: 'prompt' | 'generation' | 'canvas' | 'export' | 'complete';
  timestamp: number;
  success: boolean;
  errorMessage?: string;
  metadata?: Record<string, any>;
}

interface UserSession {
  sessionId: string;
  userId?: string;
  startTime: number;
  endTime?: number;
  completed: boolean;
  currentStep: string;
  steps: DesignJourneyStep[];
  deviceInfo: {
    isMobile: boolean;
    userAgent: string;
    viewport: { width: number; height: number };
    networkSpeed?: string;
  };
}

interface Phase1Metrics {
  totalSessions: number;
  completedSessions: number;
  completionRate: number;
  averageCompletionTime: number;
  dropoffPoints: Record<string, number>;
  mobileCompletionRate: number;
  desktopCompletionRate: number;
}

class Phase1Analytics {
  private currentSession: UserSession | null = null;
  private sessions: UserSession[] = [];
  private storageKey = 'promptheos_phase1_analytics';

  constructor() {
    this.loadStoredSessions();
    this.logPhase1Status();
  }

  private generateSessionId(): string {
    return `p1_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private loadStoredSessions(): void {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        this.sessions = JSON.parse(stored);
      }
    } catch (error) {
      console.warn('Failed to load stored analytics sessions:', error);
    }
  }

  private saveSessions(): void {
    try {
      // Keep only last 100 sessions for performance
      const sessionsToStore = this.sessions.slice(-100);
      localStorage.setItem(this.storageKey, JSON.stringify(sessionsToStore));
    } catch (error) {
      console.warn('Failed to save analytics sessions:', error);
    }
  }

  private getDeviceInfo() {
    return {
      isMobile: window.innerWidth <= 768,
      userAgent: navigator.userAgent,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight
      },
      networkSpeed: (navigator as any).connection?.effectiveType || 'unknown'
    };
  }

  // Phase 1 Critical: Start tracking user journey
  startDesignJourney(userId?: string): string {
    const sessionId = this.generateSessionId();
    
    this.currentSession = {
      sessionId,
      userId,
      startTime: Date.now(),
      completed: false,
      currentStep: 'prompt',
      steps: [],
      deviceInfo: this.getDeviceInfo()
    };

    console.log('🎯 Phase 1 Analytics: Design journey started', {
      sessionId,
      isMobile: this.currentSession.deviceInfo.isMobile,
      networkSpeed: this.currentSession.deviceInfo.networkSpeed
    });

    return sessionId;
  }

  // Track each step of the design process
  recordStep(
    step: DesignJourneyStep['step'], 
    success: boolean, 
    errorMessage?: string,
    metadata?: Record<string, any>
  ): void {
    if (!this.currentSession) {
      console.warn('No active session for step recording');
      return;
    }

    const stepData: DesignJourneyStep = {
      step,
      timestamp: Date.now(),
      success,
      errorMessage,
      metadata
    };

    this.currentSession.steps.push(stepData);
    this.currentSession.currentStep = step;

    console.log(`📊 Phase 1 Step: ${step}`, {
      success,
      sessionId: this.currentSession.sessionId,
      stepNumber: this.currentSession.steps.length,
      timeFromStart: Date.now() - this.currentSession.startTime
    });

    // Auto-save progress
    this.saveSessions();
  }

  // Phase 1 Critical: Mark design journey as completed
  completeDesignJourney(): void {
    if (!this.currentSession) {
      console.warn('No active session to complete');
      return;
    }

    this.currentSession.completed = true;
    this.currentSession.endTime = Date.now();
    
    const completionTime = this.currentSession.endTime - this.currentSession.startTime;

    // Add completion step
    this.recordStep('complete', true, undefined, {
      totalTime: completionTime,
      stepCount: this.currentSession.steps.length
    });

    // Add to sessions history
    this.sessions.push({ ...this.currentSession });
    
    console.log('✅ Phase 1 Analytics: Design journey completed', {
      sessionId: this.currentSession.sessionId,
      completionTime: `${Math.round(completionTime / 1000)}s`,
      steps: this.currentSession.steps.length,
      isMobile: this.currentSession.deviceInfo.isMobile
    });

    // Calculate and log updated completion rate
    const metrics = this.getPhase1Metrics();
    console.log(`📈 Phase 1 Completion Rate: ${metrics.completionRate.toFixed(1)}% (Target: 90%)`);

    this.currentSession = null;
    this.saveSessions();
  }

  // Track journey abandonment
  abandonDesignJourney(reason?: string): void {
    if (!this.currentSession) {
      return;
    }

    this.currentSession.completed = false;
    this.currentSession.endTime = Date.now();

    // Record the abandonment step
    this.recordStep(this.currentSession.currentStep as any, false, reason || 'User abandoned journey');

    // Add to sessions for analytics
    this.sessions.push({ ...this.currentSession });

    console.warn('❌ Phase 1 Analytics: Design journey abandoned', {
      sessionId: this.currentSession.sessionId,
      abandonedAt: this.currentSession.currentStep,
      reason,
      timeSpent: Date.now() - this.currentSession.startTime
    });

    this.currentSession = null;
    this.saveSessions();
  }

  // Phase 1 KPI: Calculate completion rate and metrics
  getPhase1Metrics(): Phase1Metrics {
    const totalSessions = this.sessions.length;
    const completedSessions = this.sessions.filter(s => s.completed).length;
    const completionRate = totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0;

    // Calculate average completion time
    const completedWithTime = this.sessions.filter(s => s.completed && s.endTime);
    const averageCompletionTime = completedWithTime.length > 0
      ? completedWithTime.reduce((sum, s) => sum + (s.endTime! - s.startTime), 0) / completedWithTime.length
      : 0;

    // Calculate dropoff points
    const dropoffPoints: Record<string, number> = {};
    this.sessions.filter(s => !s.completed).forEach(session => {
      const lastStep = session.currentStep;
      dropoffPoints[lastStep] = (dropoffPoints[lastStep] || 0) + 1;
    });

    // Mobile vs Desktop completion rates
    const mobileSessions = this.sessions.filter(s => s.deviceInfo.isMobile);
    const desktopSessions = this.sessions.filter(s => !s.deviceInfo.isMobile);
    
    const mobileCompletionRate = mobileSessions.length > 0
      ? (mobileSessions.filter(s => s.completed).length / mobileSessions.length) * 100
      : 0;
    
    const desktopCompletionRate = desktopSessions.length > 0
      ? (desktopSessions.filter(s => s.completed).length / desktopSessions.length) * 100
      : 0;

    return {
      totalSessions,
      completedSessions,
      completionRate,
      averageCompletionTime,
      dropoffPoints,
      mobileCompletionRate,
      desktopCompletionRate
    };
  }

  // Phase 1 Status Check
  isPhase1CompletionTarget(): boolean {
    const metrics = this.getPhase1Metrics();
    return metrics.completionRate >= 90 && metrics.totalSessions >= 10; // Need at least 10 sessions for reliable data
  }

  // Get detailed analytics report for Phase 1
  getPhase1Report(): {
    status: 'meeting_target' | 'below_target' | 'insufficient_data';
    metrics: Phase1Metrics;
    recommendations: string[];
  } {
    const metrics = this.getPhase1Metrics();
    
    let status: 'meeting_target' | 'below_target' | 'insufficient_data';
    const recommendations: string[] = [];

    if (metrics.totalSessions < 10) {
      status = 'insufficient_data';
      recommendations.push('Need more user sessions for reliable Phase 1 completion rate');
    } else if (metrics.completionRate >= 90) {
      status = 'meeting_target';
      recommendations.push('Phase 1 completion rate target achieved! 🎯');
    } else {
      status = 'below_target';
      
      // Specific recommendations based on data
      if (metrics.mobileCompletionRate < metrics.desktopCompletionRate - 10) {
        recommendations.push('Focus on mobile UX improvements - mobile completion rate significantly lower');
      }
      
      const topDropoffPoint = Object.entries(metrics.dropoffPoints)
        .sort(([,a], [,b]) => b - a)[0];
      if (topDropoffPoint) {
        recommendations.push(`Address ${topDropoffPoint[0]} step - highest dropoff point`);
      }
      
      if (metrics.averageCompletionTime > 300000) { // 5 minutes
        recommendations.push('Optimize flow speed - completion time over 5 minutes');
      }
    }

    return { status, metrics, recommendations };
  }

  private logPhase1Status(): void {
    const report = this.getPhase1Report();
    
    console.log('📊 Phase 1 Analytics Status:', {
      completionRate: `${report.metrics.completionRate.toFixed(1)}%`,
      target: '90%',
      status: report.status,
      totalSessions: report.metrics.totalSessions,
      recommendations: report.recommendations
    });
  }

  // Auto-track page unload as potential abandonment
  setupAutoTracking(): void {
    // Track when user leaves during active session
    window.addEventListener('beforeunload', () => {
      if (this.currentSession && !this.currentSession.completed) {
        this.abandonDesignJourney('Page unload');
      }
    });

    // Track visibility changes (tab switching)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.currentSession) {
        console.log('🔍 Phase 1: User switched away from tab during design journey');
      }
    });
  }

  // Clear analytics data (for testing)
  clearAnalytics(): void {
    this.sessions = [];
    this.currentSession = null;
    localStorage.removeItem(this.storageKey);
    console.log('🧹 Phase 1 Analytics: Data cleared');
  }
}

// Singleton instance
export const phase1Analytics = new Phase1Analytics();

// React hook for Phase 1 analytics
export const usePhase1Analytics = () => {
  const startJourney = (userId?: string) => phase1Analytics.startDesignJourney(userId);
  const recordStep = (step: DesignJourneyStep['step'], success: boolean, error?: string, metadata?: Record<string, any>) => 
    phase1Analytics.recordStep(step, success, error, metadata);
  const completeJourney = () => phase1Analytics.completeDesignJourney();
  const abandonJourney = (reason?: string) => phase1Analytics.abandonDesignJourney(reason);
  const getMetrics = () => phase1Analytics.getPhase1Metrics();
  const getReport = () => phase1Analytics.getPhase1Report();
  const isTargetMet = () => phase1Analytics.isPhase1CompletionTarget();

  return {
    startJourney,
    recordStep,
    completeJourney,
    abandonJourney,
    getMetrics,
    getReport,
    isTargetMet
  };
};

// Initialize auto-tracking
phase1Analytics.setupAutoTracking();

export default phase1Analytics;
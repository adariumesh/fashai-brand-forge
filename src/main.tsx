
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import './styles/mobile-optimizations.css'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { AuthProvider } from '@/hooks/useAuth';
import { performanceMonitor } from '@/utils/performanceMonitor';

// Enhanced error logging with preview environment detection
const isPreviewEnv = typeof window !== 'undefined' && (
  window.location.hostname.includes('lovable') ||
  window.location.hostname.includes('preview') ||
  window.location.hostname.includes('staging')
);

const logError = (error: Error, errorInfo: React.ErrorInfo) => {
  if (isPreviewEnv) {
    console.error('🔍 Preview Environment - App initialization error:', {
      message: error.message,
      stack: error.stack,
      errorInfo,
      timestamp: new Date().toISOString(),
      url: window.location.href
    });
  } else {
    console.error('App initialization error:', error, errorInfo);
  }
};

// Phase 1 Performance Monitoring - Start immediately
console.log('🚀 Phase 1 Promptheos - Performance monitoring active');
const phase1Status = performanceMonitor.getPhase1Status();
if (!phase1Status.overallPhase1Ready) {
  console.warn('⚠️ Phase 1 Performance: Monitoring for <2s load time requirement');
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary fallback={<div className="p-8 text-center">
      <h2 className="text-xl font-bold mb-4">Something went wrong</h2>
      <p className="text-gray-600">Please refresh the page to try again.</p>
    </div>}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ErrorBoundary>
  </StrictMode>
);

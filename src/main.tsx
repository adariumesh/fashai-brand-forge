
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { ErrorBoundary } from './components/ui/ErrorBoundary'
import { AuthProvider } from '@/hooks/useAuth';

// Enhanced error logging with preview environment detection
const isPreviewEnv = typeof window !== 'undefined' && (
  window.location.hostname.includes('lovable') ||
  window.location.hostname.includes('preview') ||
  window.location.hostname.includes('staging')
);

const logError = (error: Error, errorInfo: any) => {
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

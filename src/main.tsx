import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { initializePerformanceMonitoring } from './utils/performance'
import { ErrorBoundary } from './components/ui/ErrorBoundary'

// Initialize performance monitoring
initializePerformanceMonitoring();

import { AuthProvider } from '@/hooks/useAuth.tsx';

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <AuthProvider>
      <App />
    </AuthProvider>
  </ErrorBoundary>
);

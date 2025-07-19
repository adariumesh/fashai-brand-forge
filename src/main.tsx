
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { ErrorBoundary } from './components/ui/ErrorBoundary'
import { AuthProvider } from '@/hooks/useAuth';

// Basic error logging
const logError = (error: Error, errorInfo: any) => {
  console.error('App initialization error:', error, errorInfo);
};

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary fallback={<div className="p-8 text-center">
    <h2 className="text-xl font-bold mb-4">Something went wrong</h2>
    <p className="text-gray-600">Please refresh the page to try again.</p>
  </div>}>
    <AuthProvider>
      <App />
    </AuthProvider>
  </ErrorBoundary>
);


import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/sonner';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { Suspense, lazy } from 'react';

// Lazy load pages to prevent blocking
const Index = lazy(() => import('./pages/Index'));
// Design page with heavy canvas components - extra lazy loading for preview performance
const Design = lazy(() => import('./pages/Design').then(module => ({
  default: module.default
})));
const Catalog = lazy(() => import('./pages/Catalog'));
const Place = lazy(() => import('./pages/Place'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Library = lazy(() => import('./pages/Library'));
const Auth = lazy(() => import('./pages/Auth'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const LoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="text-center">
      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary mx-auto mb-4"></div>
      <p className="text-muted-foreground">Loading...</p>
    </div>
  </div>
);

const CanvasLoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="text-center max-w-md">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mx-auto mb-4"></div>
      <p className="text-muted-foreground mb-2">Loading Design Editor...</p>
      <p className="text-xs text-muted-foreground/60">Initializing canvas and drawing tools</p>
    </div>
  </div>
);


function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <Router>
          <div className="min-h-screen bg-background">
            <ErrorBoundary>
              <Routes>
                <Route path="/" element={
                  <Suspense fallback={<LoadingFallback />}>
                    <Index />
                  </Suspense>
                } />
                <Route path="/design" element={
                  <Suspense fallback={<CanvasLoadingFallback />}>
                    <Design />
                  </Suspense>
                } />
                <Route path="/catalog" element={
                  <Suspense fallback={<LoadingFallback />}>
                    <Catalog />
                  </Suspense>
                } />
                <Route path="/place" element={
                  <Suspense fallback={<CanvasLoadingFallback />}>
                    <Place />
                  </Suspense>
                } />
                <Route path="/checkout" element={
                  <Suspense fallback={<LoadingFallback />}>
                    <Checkout />
                  </Suspense>
                } />
                <Route path="/library" element={
                  <Suspense fallback={<LoadingFallback />}>
                    <Library />
                  </Suspense>
                } />
                <Route path="/auth" element={
                  <Suspense fallback={<LoadingFallback />}>
                    <Auth />
                  </Suspense>
                } />
              </Routes>
            </ErrorBoundary>
            <Toaster />
          </div>
        </Router>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;

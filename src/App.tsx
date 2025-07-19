
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/sonner';
import { Suspense, lazy } from 'react';

// Lazy load pages to prevent blocking
const Index = lazy(() => import('./pages/Index'));
const Design = lazy(() => import('./pages/Design'));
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
  <div className="min-h-screen flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
      <p className="text-gray-600">Loading...</p>
    </div>
  </div>
);

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <div className="min-h-screen bg-white">
          <Suspense fallback={<LoadingFallback />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/design" element={<Design />} />
              <Route path="/catalog" element={<Catalog />} />
              <Route path="/place" element={<Place />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/library" element={<Library />} />
              <Route path="/auth" element={<Auth />} />
            </Routes>
          </Suspense>
          <Toaster />
        </div>
      </Router>
    </QueryClientProvider>
  );
}

export default App;

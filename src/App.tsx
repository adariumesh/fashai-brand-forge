
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/sonner';
import { Suspense, lazy, Component, type ReactNode } from 'react';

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
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="text-center">
      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary mx-auto mb-4"></div>
      <p className="text-muted-foreground">Loading...</p>
    </div>
  </div>
);

const ErrorFallback = ({ error }: { error: Error }) => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="text-center max-w-md mx-auto p-6">
      <div className="text-red-500 text-4xl mb-4">⚠️</div>
      <h2 className="text-2xl font-semibold text-foreground mb-2">Something went wrong</h2>
      <p className="text-muted-foreground mb-4">We're sorry, but there was an error loading the application.</p>
      <details className="text-sm text-left bg-muted p-4 rounded-lg mb-4">
        <summary className="cursor-pointer font-medium">Error details</summary>
        <pre className="mt-2 text-xs overflow-auto">{error.message}</pre>
      </details>
      <button 
        onClick={() => window.location.reload()} 
        className="bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
      >
        Reload Page
      </button>
    </div>
  </div>
);

class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Only log errors in development
    if (process.env.NODE_ENV === 'development') {
      console.error('Error caught by boundary:', error, errorInfo);
    }
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error || new Error('Unknown error')} />;
    }

    return this.props.children;
  }
}

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <Router>
          <div className="min-h-screen bg-background">
            <ErrorBoundary>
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
            </ErrorBoundary>
            <Toaster />
          </div>
        </Router>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;

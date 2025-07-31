
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/sonner';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { Suspense, lazy, useEffect } from 'react';
import { logger } from '@/utils/logger';
import {
  LoadingFallback,
  // CanvasLoadingFallback,     // Removed - canvas disabled
  // CatalogLoadingFallback,    // PHASE 1: Disabled
  AuthLoadingFallback,
  CheckoutLoadingFallback,
  // LibraryLoadingFallback,    // PHASE 1: Disabled  
  // DashboardLoadingFallback,  // PHASE 1: Disabled
  RouteErrorFallback
} from '@/components/ui/RouteLoadingStates';

// Optimized lazy loading with error boundaries and preloading hints
const Index = lazy(() => import('./pages/Index'));

// Design page - heavy canvas components, prioritize loading optimization
const Design = lazy(() => 
  import('./pages/Design').then(module => ({
    default: module.default
  })).catch(err => {
    logger.error('Failed to load Design page', { error: err.message });
    throw err;
  })
);

// OCIL Design page - Conversational AI-powered design generation
const DesignOCIL = lazy(() => 
  import('./pages/design-ocil').then(module => ({
    default: module.default
  })).catch(err => {
    logger.error('Failed to load OCIL Design page', { error: err.message });
    throw err;
  })
);

// PHASE 1: Disabled - Catalog page
// const Catalog = lazy(() => 
//   import('./pages/Catalog').catch(err => {
//     console.error('Failed to load Catalog page:', err);
//     throw err;
//   })
// );

// Canvas editor removed - using direct Printify integration instead

// LegacyCanvas removed during Phase 3 optimization

// CanvasDemo removed during Phase 3 optimization

// Checkout flow - critical for conversion
const Checkout = lazy(() => 
  import('./pages/Checkout').catch(err => {
    logger.error('Failed to load Checkout page', { error: err.message });
    throw err;
  })
);

const GuestCheckout = lazy(() => 
  import('./pages/GuestCheckout').catch(err => {
    logger.error('Failed to load GuestCheckout page', { error: err.message });
    throw err;
  })
);

const OrderConfirmation = lazy(() => 
  import('./pages/OrderConfirmation').catch(err => {
    logger.error('Failed to load OrderConfirmation page', { error: err.message });
    throw err;
  })
);

// MVP Library page - Essential for asset management
const Library = lazy(() => 
  import('./pages/Library').catch(err => {
    logger.error('Failed to load Library page', { error: err.message });
    throw err;
  })
);

const Auth = lazy(() => 
  import('./pages/Auth').catch(err => {
    logger.error('Failed to load Auth page', { error: err.message });
    throw err;
  })
);

// PHASE 1: Disabled - Profile pages
// const UserProfile = lazy(() => 
//   import('./pages/UserProfile').catch(err => {
//     console.error('Failed to load UserProfile page:', err);
//     throw err;
//   })
// );

// const EditProfile = lazy(() => 
//   import('./pages/EditProfile').catch(err => {
//     console.error('Failed to load EditProfile page:', err);
//     throw err;
//   })
// );

// PHASE 1: Disabled - Dashboard pages
// const AdminDashboard = lazy(() => 
//   import('./pages/AdminDashboard').catch(err => {
//     console.error('Failed to load AdminDashboard page:', err);
//     throw err;
//   })
// );

// const CreatorDashboard = lazy(() => 
//   import('./pages/CreatorDashboard').catch(err => {
//     console.error('Failed to load CreatorDashboard page:', err);
//     throw err;
//   })
// );

// PHASE 1: Disabled - Additional pages
// const Place = lazy(() => 
//   import('./pages/Place').catch(err => {
//     console.error('Failed to load Place page:', err);
//     throw err;
//   })
// );

// const FamousDesigns = lazy(() => 
//   import('./pages/FamousDesigns').catch(err => {
//     console.error('Failed to load FamousDesigns page:', err);
//     throw err;
//   })
// );

// const DesignFeedPage = lazy(() => 
//   import('./pages/DesignFeedPage').catch(err => {
//     console.error('Failed to load DesignFeedPage page:', err);
//     throw err;
//   })
// );

const NotFound = lazy(() => 
  import('./pages/NotFound').catch(err => {
    logger.error('Failed to load NotFound page', { error: err.message });
    throw err;
  })
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

// Route preloading for critical user journeys
const useRoutePreloading = () => {
  useEffect(() => {
    // Preload critical routes after initial page load
    const preloadRoutes = () => {
      // Preload checkout on any product interaction
      const productButtons = document.querySelectorAll('[data-product-action]');
      productButtons.forEach(button => {
        button.addEventListener('click', () => {
          void import('./pages/Checkout');
        }, { once: true });
      });
    };

    // Delay preloading to not interfere with initial load
    const timer = setTimeout(preloadRoutes, 2000);
    return () => clearTimeout(timer);
  }, []);
};


function App() {
  useRoutePreloading();

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <Router>
          <div className="min-h-screen bg-background">
            <ErrorBoundary>
              <Routes>
                {/* Landing page - minimal loading */}
                <Route path="/" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Home" />}>
                    <Suspense fallback={<LoadingFallback />}>
                      <Index />
                    </Suspense>
                  </ErrorBoundary>
                } />

                {/* Design and canvas routes - heavy components */}
                <Route path="/design" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Design Editor" />}>
                    <Suspense fallback={<LoadingFallback />}>
                      <Design />
                    </Suspense>
                  </ErrorBoundary>
                } />

                {/* OCIL Design - Conversational AI-powered design generation */}
                <Route path="/design-ocil" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="OCIL Design Assistant" />}>
                    <Suspense fallback={<LoadingFallback />}>
                      <DesignOCIL />
                    </Suspense>
                  </ErrorBoundary>
                } />
                
                {/* Canvas route removed - using direct Printify integration instead */}

                {/* LegacyCanvas route removed during Phase 3 optimization */}

                {/* CanvasDemo route removed during Phase 3 optimization */}

                {/* PHASE 1: Disabled - Non-essential route */}
                {/* <Route path="/place" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Place Design" />}>
                    <Suspense fallback={<CanvasLoadingFallback />}>
                      <Place />
                    </Suspense>
                  </ErrorBoundary>
                } /> */}

                {/* PHASE 1: Disabled - Non-essential discovery routes */}
                {/* <Route path="/catalog" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Catalog" />}>
                    <Suspense fallback={<CatalogLoadingFallback />}>
                      <Catalog />
                    </Suspense>
                  </ErrorBoundary>
                } />

                <Route path="/famous-designs" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Famous Designs" />}>
                    <Suspense fallback={<CatalogLoadingFallback />}>
                      <FamousDesigns />
                    </Suspense>
                  </ErrorBoundary>
                } />

                <Route path="/feed" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Design Feed" />}>
                    <Suspense fallback={<LibraryLoadingFallback />}>
                      <DesignFeedPage />
                    </Suspense>
                  </ErrorBoundary>
                } /> */}

                {/* Checkout flow - critical for conversion */}
                <Route path="/checkout" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Checkout" />}>
                    <Suspense fallback={<CheckoutLoadingFallback />}>
                      <Checkout />
                    </Suspense>
                  </ErrorBoundary>
                } />

                <Route path="/guest-checkout" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Guest Checkout" />}>
                    <Suspense fallback={<CheckoutLoadingFallback />}>
                      <GuestCheckout />
                    </Suspense>
                  </ErrorBoundary>
                } />

                <Route path="/order-confirmation" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Order Confirmation" />}>
                    <Suspense fallback={<LoadingFallback />}>
                      <OrderConfirmation />
                    </Suspense>
                  </ErrorBoundary>
                } />

                {/* User authentication and profile */}
                <Route path="/auth" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Authentication" />}>
                    <Suspense fallback={<AuthLoadingFallback />}>
                      <Auth />
                    </Suspense>
                  </ErrorBoundary>
                } />

                {/* PHASE 1: Disabled - Non-essential profile routes */}
                {/* <Route path="/profile" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="User Profile" />}>
                    <Suspense fallback={<LoadingFallback />}>
                      <UserProfile />
                    </Suspense>
                  </ErrorBoundary>
                } />

                <Route path="/profile/edit" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Edit Profile" />}>
                    <Suspense fallback={<LoadingFallback />}>
                      <EditProfile />
                    </Suspense>
                  </ErrorBoundary>
                } /> */}

                {/* MVP Library route - Essential for asset gallery */}
                <Route path="/library" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Library" />}>
                    <Suspense fallback={<LoadingFallback />}>
                      <Library />
                    </Suspense>
                  </ErrorBoundary>
                } />

                {/* PHASE 1: Disabled - Admin and creator dashboards */}
                {/* <Route path="/admin" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Admin Dashboard" />}>
                    <Suspense fallback={<DashboardLoadingFallback />}>
                      <AdminDashboard />
                    </Suspense>
                  </ErrorBoundary>
                } />

                <Route path="/creator" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Creator Dashboard" />}>
                    <Suspense fallback={<DashboardLoadingFallback />}>
                      <CreatorDashboard />
                    </Suspense>
                  </ErrorBoundary>
                } /> */}

                {/* 404 fallback */}
                <Route path="*" element={
                  <ErrorBoundary fallback={<RouteErrorFallback route="Page Not Found" />}>
                    <Suspense fallback={<LoadingFallback />}>
                      <NotFound />
                    </Suspense>
                  </ErrorBoundary>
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

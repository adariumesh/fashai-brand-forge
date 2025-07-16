import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerComponent } from "@/components/ui/sonner";
import { PayPalScriptProvider } from "@paypal/react-paypal-js";
import { environmentValidator } from "@/lib/environmentValidation";
import { LoadingFallback } from "@/components/ui/LoadingFallback";
// import { Elements as StripeElements } from "@stripe/react-stripe-js";
// import { loadStripe } from "@stripe/stripe-js";

// Import critical pages immediately (landing page only)
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

// Lazy load all other pages for better performance
const Auth = React.lazy(() => import("./pages/Auth"));
const Design = React.lazy(() => import("./pages/Design"));
const Catalog = React.lazy(() => import("./pages/Catalog"));
// Refine page removed - functionality integrated into design flow
const Place = React.lazy(() => import("./pages/Place"));
const Library = React.lazy(() => import("./pages/Library"));
const Checkout = React.lazy(() => import("./pages/Checkout"));
const GuestCheckout = React.lazy(() => import("./pages/GuestCheckout"));
const OrderConfirmation = React.lazy(() => import("./pages/OrderConfirmation"));
const DevTesting = React.lazy(() => import("./pages/DevTesting"));
const AdminDashboard = React.lazy(() => import("./pages/AdminDashboard"));
const CreatorDashboard = React.lazy(() => import("./pages/CreatorDashboard").then(module => ({ default: module.CreatorDashboard })));
const UserProfile = React.lazy(() => import("./pages/UserProfile").then(module => ({ default: module.UserProfile })));
const EditProfile = React.lazy(() => import("./pages/EditProfile").then(module => ({ default: module.EditProfile })));
const FamousDesigns = React.lazy(() => import("./pages/FamousDesigns").then(module => ({ default: module.FamousDesigns })));
const DesignFeedPage = React.lazy(() => import("./pages/DesignFeedPage"));

const queryClient = new QueryClient();

// Determine active payment gateway
const activePaymentGateway = import.meta.env.VITE_ACTIVE_PAYMENT_GATEWAY || "paypal"; // Default to PayPal

// PayPal configuration with validation
const paypalClientId = import.meta.env.VITE_PAYPAL_CLIENT_ID;
const isPayPalConfigured = paypalClientId && paypalClientId !== "your_paypal_client_id_here" && paypalClientId !== "test";

if (!isPayPalConfigured) {
  console.warn('⚠️ PayPal not configured. Running in design-only mode - users can create and explore designs without payment processing.');
}

const paypalOptions = {
  clientId: paypalClientId || "test",
  currency: "USD",
  intent: "capture",
  components: "buttons",
  "enable-funding": "venmo,paylater",
  "disable-funding": "card", // Disable card funding for cleaner UI
  "data-sdk-integration-source": "button-factory"
};

// Stripe configuration (placeholder for now)
// const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "");

function App() {
  // Validate environment configuration on startup (non-blocking)
  React.useEffect(() => {
    // Use async validation without blocking render
    const validateEnvironment = async () => {
      try {
        const { validateEnvironmentOnStartup } = await import('./utils/environmentValidator');
        await validateEnvironmentOnStartup();
      } catch (error) {
        // Don't block the app if validation fails
        console.warn('Environment validation warning:', error);
      }
    };
    
    validateEnvironment();
  }, []);

  const CommonProviders = ({ children }) => (
    <TooltipProvider>
      <Toaster />
          <SonnerComponent />
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </TooltipProvider>
  );

  const AppRoutes = () => (
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/auth" element={
        <React.Suspense fallback={<LoadingFallback message="Loading authentication..." />}>
          <Auth />
        </React.Suspense>
      } />
      <Route path="/design" element={
        <React.Suspense fallback={<LoadingFallback message="Loading design studio..." />}>
          <Design />
        </React.Suspense>
      } />
      <Route path="/catalog" element={
        <React.Suspense fallback={<LoadingFallback message="Loading catalog..." />}>
          <Catalog />
        </React.Suspense>
      } />
      <Route path="/refine" element={<Navigate to="/design" replace />} /> {/* Integrated into design flow */}
      <Route path="/place" element={
        <React.Suspense fallback={<LoadingFallback message="Loading placement..." />}>
          <Place />
        </React.Suspense>
      } />
      <Route path="/library" element={
        <React.Suspense fallback={<LoadingFallback message="Loading library..." />}>
          <Library />
        </React.Suspense>
      } />
      <Route path="/storefront" element={
        <React.Suspense fallback={<LoadingFallback message="Loading storefront..." />}>
          <Catalog />
        </React.Suspense>
      } />
      <Route path="/checkout" element={
        <React.Suspense fallback={<LoadingFallback message="Loading checkout..." />}>
          <Checkout />
        </React.Suspense>
      } />
      <Route path="/guest-checkout" element={
        <React.Suspense fallback={<LoadingFallback message="Loading checkout..." />}>
          <GuestCheckout />
        </React.Suspense>
      } />
      <Route path="/order-confirmation" element={
        <React.Suspense fallback={<LoadingFallback message="Loading confirmation..." />}>
          <OrderConfirmation />
        </React.Suspense>
      } />
      <Route path="/admin" element={
        <React.Suspense fallback={<LoadingFallback message="Loading admin dashboard..." />}>
          <AdminDashboard />
        </React.Suspense>
      } />
      <Route path="/creator" element={
        <React.Suspense fallback={<LoadingFallback message="Loading creator dashboard..." />}>
          <CreatorDashboard />
        </React.Suspense>
      } />
      <Route path="/famous-designs" element={
        <React.Suspense fallback={<LoadingFallback message="Loading famous designs..." />}>
          <FamousDesigns />
        </React.Suspense>
      } />
      <Route path="/feed" element={
        <React.Suspense fallback={<LoadingFallback message="Loading design feed..." />}>
          <DesignFeedPage />
        </React.Suspense>
      } />
      <Route path="/gallery" element={<Navigate to="/feed" replace />} /> {/* Redirect to unified feed */}
      <Route path="/profile/:username" element={
        <React.Suspense fallback={<LoadingFallback message="Loading profile..." />}>
          <UserProfile />
        </React.Suspense>
      } />
      <Route path="/profile/edit" element={
        <React.Suspense fallback={<LoadingFallback message="Loading profile editor..." />}>
          <EditProfile />
        </React.Suspense>
      } />
      <Route path="/dev-testing" element={
        <React.Suspense fallback={<LoadingFallback message="Loading dev testing..." />}>
          <DevTesting />
        </React.Suspense>
      } />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );

  return (
    <QueryClientProvider client={queryClient}>
      {/* Only use PayPal if properly configured, otherwise run in design-only mode */}
      {activePaymentGateway === "paypal" && isPayPalConfigured ? (
        <PayPalScriptProvider options={paypalOptions}>
          <CommonProviders>
            <AppRoutes />
          </CommonProviders>
        </PayPalScriptProvider>
      ) : (
        /* Design-only mode - full functionality without payment processing */
        <CommonProviders>
          <AppRoutes />
        </CommonProviders>
      )}
    </QueryClientProvider>
  );
}

export default App;
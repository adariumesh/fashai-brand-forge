import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerComponent } from "@/components/ui/sonner";
import { PayPalScriptProvider } from "@paypal/react-paypal-js";
import { environmentValidator } from "@/lib/environmentValidation";
// import { Elements as StripeElements } from "@stripe/react-stripe-js";
// import { loadStripe } from "@stripe/stripe-js";

// Import all pages
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Design from "./pages/Design";
import Catalog from "./pages/Catalog";
import Refine from "./pages/Refine";
import Place from "./pages/Place";
import Library from "./pages/Library";
// Storefront functionality merged into Catalog
import Checkout from "./pages/Checkout";
import GuestCheckout from "./pages/GuestCheckout";
import OrderConfirmation from "./pages/OrderConfirmation";
import NotFound from "./pages/NotFound";
import DevTesting from "./pages/DevTesting";
import AdminDashboard from "./pages/AdminDashboard";
import { CreatorDashboard } from "./pages/CreatorDashboard";
import { UserProfile } from "./pages/UserProfile";
import { EditProfile } from "./pages/EditProfile";
import { FamousDesigns } from "./pages/FamousDesigns";
import DesignFeedPage from "./pages/DesignFeedPage";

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
  // Validate environment configuration in background (non-blocking)
  React.useEffect(() => {
    // Use setTimeout to ensure this doesn't block initial render
    setTimeout(() => {
      try {
        environmentValidator.logConfigurationStatus();
      } catch (error) {
        console.warn('Environment validation warning:', error);
        // Don't block the app if validation fails
      }
    }, 100);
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
      <Route path="/auth" element={<Auth />} />
      <Route path="/design" element={<Design />} />
      <Route path="/catalog" element={<Catalog />} />
      <Route path="/refine" element={<Navigate to="/design" replace />} /> {/* Integrated into design flow */}
      <Route path="/place" element={<Place />} />
      <Route path="/library" element={<Library />} />
      <Route path="/storefront" element={<Catalog />} /> {/* Redirect to unified catalog */}
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/guest-checkout" element={<GuestCheckout />} />
      <Route path="/order-confirmation" element={<OrderConfirmation />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/creator" element={<CreatorDashboard />} />
      <Route path="/famous-designs" element={<FamousDesigns />} />
      <Route path="/feed" element={<DesignFeedPage />} />
      <Route path="/gallery" element={<Navigate to="/feed" replace />} /> {/* Redirect to unified feed */}
      <Route path="/profile/:username" element={<UserProfile />} />
      <Route path="/profile/edit" element={<EditProfile />} />
      <Route path="/dev-testing" element={<DevTesting />} />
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
import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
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
import Storefront from "./pages/Storefront";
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

const queryClient = new QueryClient();

// Determine active payment gateway
const activePaymentGateway = import.meta.env.VITE_ACTIVE_PAYMENT_GATEWAY || "paypal"; // Default to PayPal

// PayPal configuration with validation
const paypalClientId = import.meta.env.VITE_PAYPAL_CLIENT_ID;

if (!paypalClientId) {
  console.warn('⚠️ PayPal Client ID not configured. Payment functionality will be limited.');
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
  // Validate environment configuration on startup
  React.useEffect(() => {
    environmentValidator.logConfigurationStatus();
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

  return (
    <QueryClientProvider client={queryClient}>
      {activePaymentGateway === "paypal" && (
        <PayPalScriptProvider options={paypalOptions}>
          <CommonProviders>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/design" element={<Design />} />
              <Route path="/catalog" element={<Catalog />} />
              <Route path="/refine" element={<Refine />} />
              <Route path="/place" element={<Place />} />
              <Route path="/library" element={<Library />} />
              <Route path="/storefront" element={<Storefront />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/guest-checkout" element={<GuestCheckout />} />
              <Route path="/order-confirmation" element={<OrderConfirmation />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/creator" element={<CreatorDashboard />} />
              <Route path="/famous-designs" element={<FamousDesigns />} />
              <Route path="/profile/:username" element={<UserProfile />} />
              <Route path="/profile/edit" element={<EditProfile />} />
              <Route path="/dev-testing" element={<DevTesting />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </CommonProviders>
        </PayPalScriptProvider>
      )}

      {activePaymentGateway === "stripe" && (
        // StripeElementsProvider would wrap CommonProviders here
        <CommonProviders>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/design" element={<Design />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/refine" element={<Refine />} />
            <Route path="/place" element={<Place />} />
            <Route path="/library" element={<Library />} />
            <Route path="/storefront" element={<Storefront />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/guest-checkout" element={<GuestCheckout />} />
            <Route path="/order-confirmation" element={<OrderConfirmation />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/creator" element={<CreatorDashboard />} />
            <Route path="/famous-designs" element={<FamousDesigns />} />
            <Route path="/profile/:username" element={<UserProfile />} />
            <Route path="/profile/edit" element={<EditProfile />} />
            <Route path="/dev-testing" element={<DevTesting />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </CommonProviders>
      )}

      {/* Fallback if no payment gateway is active or configured */}
      {activePaymentGateway !== "paypal" && activePaymentGateway !== "stripe" && (
        <CommonProviders>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/design" element={<Design />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/refine" element={<Refine />} />
            <Route path="/place" element={<Place />} />
            <Route path="/library" element={<Library />} />
            <Route path="/storefront" element={<Storefront />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/guest-checkout" element={<GuestCheckout />} />
            <Route path="/order-confirmation" element={<OrderConfirmation />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/creator" element={<CreatorDashboard />} />
            <Route path="/famous-designs" element={<FamousDesigns />} />
            <Route path="/profile/:username" element={<UserProfile />} />
            <Route path="/profile/edit" element={<EditProfile />} />
            <Route path="/dev-testing" element={<DevTesting />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </CommonProviders>
      )}
    </QueryClientProvider>
  );
}

export default App;
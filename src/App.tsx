
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { PayPalScriptProvider } from "@paypal/react-paypal-js";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Design from "./pages/Design";
// Removed intermediate pages for 60-second flow:
// import Review from "./pages/Review";
// import Placement from "./pages/Placement"; 
// import Mockup from "./pages/Mockup";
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
import CreatorDashboard from "./pages/CreatorDashboard";
import UserProfile from "./pages/UserProfile";
import EditProfile from "./pages/EditProfile";

const queryClient = new QueryClient();

// PayPal configuration
const paypalOptions = {
  clientId: import.meta.env.VITE_PAYPAL_CLIENT_ID || "test",
  currency: "USD",
  intent: "capture",
  components: "buttons",
  "enable-funding": "venmo,paylater",
  "disable-funding": "card", // Disable card funding for cleaner UI
  "data-sdk-integration-source": "button-factory"
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <PayPalScriptProvider options={paypalOptions}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/design" element={<Design />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/refine" element={<Refine />} />
            {/* Removed intermediate pages for 60-second flow: */}
            {/* <Route path="/review" element={<Review />} /> */}
            {/* <Route path="/placement" element={<Placement />} /> */}
            {/* <Route path="/mockup" element={<Mockup />} /> */}
            <Route path="/place" element={<Place />} />
            <Route path="/library" element={<Library />} />
            <Route path="/storefront" element={<Storefront />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/checkout/guest" element={<GuestCheckout />} />
            <Route path="/order-confirmation" element={<OrderConfirmation />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/creator" element={<CreatorDashboard />} />
            <Route path="/profile/:username" element={<UserProfile />} />
            <Route path="/profile/edit" element={<EditProfile />} />
            <Route path="/dev-testing" element={<DevTesting />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </PayPalScriptProvider>
  </QueryClientProvider>
);

export default App;

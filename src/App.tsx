
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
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

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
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
          <Route path="/dev-testing" element={<DevTesting />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

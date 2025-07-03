
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Design from "./pages/Design";
import Review from "./pages/Review";
import Catalog from "./pages/Catalog";
import Placement from "./pages/Placement";
import Refine from "./pages/Refine";
import Place from "./pages/Place";
import Library from "./pages/Library";
import Storefront from "./pages/Storefront";
import Checkout from "./pages/Checkout";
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
          <Route path="/review" element={<Review />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/placement" element={<Placement />} />
          <Route path="/refine" element={<Refine />} />
          <Route path="/place" element={<Place />} />
          <Route path="/library" element={<Library />} />
          <Route path="/storefront" element={<Storefront />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/dev-testing" element={<DevTesting />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

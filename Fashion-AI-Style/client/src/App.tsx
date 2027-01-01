import CommerceAdmin from "@/pages/CommerceAdmin";
import AdminModeration from "@/pages/AdminModeration";

import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Quiz from "@/pages/Quiz";
import Results from "@/pages/Results";
import StyleAdvisor from "@/pages/StyleAdvisor";
import GenerateDesign from "@/pages/GenerateDesign";
import SavedDesigns from "@/pages/SavedDesigns";
import Settings from "@/pages/Settings";
import ProfileSetup from "@/pages/ProfileSetup";
import StylistChat from "@/pages/StylistChat";
import AgentStudio from "@/pages/AgentStudio";
import Outfits from "@/pages/Outfits";
import About from "@/pages/About";
import Contact from "@/pages/Contact";
import Blog from "@/pages/Blog";
import Signup from "@/pages/Signup";
import Signin from "@/pages/Signin";
import Privacy from "@/pages/Privacy";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProfileStudio from "@/pages/ProfileStudio";
import PublicProfile from "@/pages/PublicProfile";
import Discovery from "@/pages/Discovery";
import AdminDashboard from "@/pages/AdminDashboard";
import AdminOverview from "@/pages/AdminOverview";
import Social from "@/pages/Social";
import Marketplace from "@/pages/Marketplace";
import SellerStudio from "@/pages/SellerStudio";
import SellerVerification from "@/pages/SellerVerification";
import MarketRecords from "@/pages/MarketRecords";
import BetaGate from "@/components/BetaGate";
import LabHome from "@/pages/lab/LabHome";
import LabAbout from "@/pages/lab/LabAbout";
import LabStyling from "@/pages/lab/LabStyling";
import LabAnalyzer from "@/pages/lab/LabAnalyzer";
import LabOutfits from "@/pages/lab/LabOutfits";
import LabColors from "@/pages/lab/LabColors";
import LabWardrobe from "@/pages/lab/LabWardrobe";
import LabAdvisor from "@/pages/lab/LabAdvisor";
import LabDiscover from "@/pages/lab/LabDiscover";
import LabMe from "@/pages/lab/LabMe";
import ProtectedRoute from "@/components/ProtectedRoute";
import { AuthProvider } from "@/hooks/useAuth";

function Router() {
  const [location] = useLocation();
  const isLab = location === "/lab" || location.startsWith("/lab/");
  return (
    <>
      {!isLab && <Header />}
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/lab" component={LabHome} />
        <Route path="/lab/about" component={LabAbout} />
        <Route path="/lab/styling" component={LabStyling} />
        <Route path="/lab/analyzer" component={LabAnalyzer} />
        <Route path="/lab/outfits" component={LabOutfits} />
        <Route path="/lab/colors" component={LabColors} />
        <Route path="/lab/wardrobe" component={LabWardrobe} />
        <Route path="/lab/advisor" component={LabAdvisor} />
        <Route path="/lab/discover" component={LabDiscover} />
        <Route path="/lab/me" component={LabMe} />
        <Route path="/quiz" component={Quiz} />
        <Route path="/results" component={Results} />
        <Route path="/style-advisor" component={StyleAdvisor} />
        <Route path="/generate" component={GenerateDesign} />
        <Route path="/saved" component={SavedDesigns} />
        <Route path="/settings" component={Settings} />
        <Route path="/profile/setup" component={ProfileSetup} />
        <Route path="/stylist-chat" component={StylistChat} />
        <Route path="/agents" component={AgentStudio} />
        <Route path="/outfits" component={Outfits} />
        <Route path="/marketplace" component={Marketplace} />
        <Route path="/seller" component={SellerStudio} />
        <Route path="/orders"><MarketRecords /></Route>
        <Route path="/store/:uid">{params => <MarketRecords uid={params.uid} />}</Route>
        <Route path="/social" component={Social} />
        <Route path="/about" component={About} />
        <Route path="/contact" component={Contact} />
        <Route path="/blog" component={Blog} />
        <Route path="/signup" component={Signup} />
        <Route path="/signin" component={Signin} />
        <Route path="/profile"><ProfileStudio /></Route>
        <Route path="/u/:uid" component={PublicProfile} />
        <Route path="/discover" component={Discovery} />
        <Route path="/privacy" component={Privacy} />
        <Route path="/admin/commerce"><ProtectedRoute requiredRole="admin"><CommerceAdmin /></ProtectedRoute></Route>
        <Route path="/admin/moderation"><ProtectedRoute requiredRole="admin"><AdminModeration /></ProtectedRoute></Route>
        <Route path="/admin/sellers">
          <ProtectedRoute requiredRole="admin"><SellerVerification /></ProtectedRoute>
        </Route>
        <Route path="/admin">
          <ProtectedRoute requiredRole="admin">
            <div><AdminOverview /><AdminDashboard /></div>
          </ProtectedRoute>
        </Route>
        <Route component={NotFound} />
      </Switch>
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <BetaGate>
          <Toaster />
          <Router />
          <Footer />
          </BetaGate>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;


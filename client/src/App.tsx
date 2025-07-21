import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Sidebar from "@/components/layout/sidebar";
import ColumnGenerator from "@/pages/column-generator";
import BusinessProfile from "@/pages/business-profile";
import ContentExtractor from "@/pages/content-extractor";
import SeoOptimizer from "@/pages/seo-optimizer";
import CopyGenerator from "@/pages/copy-generator";
import KeywordAnalyzer from "@/pages/keyword-analyzer";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={ColumnGenerator} />
      <Route path="/business-profile" component={BusinessProfile} />
      <Route path="/content-extractor" component={ContentExtractor} />
      <Route path="/seo-optimizer" component={SeoOptimizer} />
      <Route path="/copy-generator" component={CopyGenerator} />
      <Route path="/keyword-analyzer" component={KeywordAnalyzer} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <div className="flex h-screen overflow-hidden bg-slate-50">
          <Sidebar />
          <Router />
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

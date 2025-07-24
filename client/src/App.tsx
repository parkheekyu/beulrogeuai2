import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import Sidebar from "@/components/layout/sidebar";
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import ColumnGenerator from "@/pages/column-generator";
import BusinessProfile from "@/pages/business-profile";
import CopyGenerator from "@/pages/copy-generator";
import KeywordAnalyzer from "@/pages/keyword-analyzer";
import AdCreator from "@/pages/ad-creator";
import BlogWriter from "@/pages/blog-writer";
import SeoOptimizer from "@/pages/seo-optimizer";
import NotFound from "@/pages/not-found";

function RouterInner() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">로딩 중...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Landing />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/column-generator" component={ColumnGenerator} />
        <Route path="/business-profile" component={BusinessProfile} />
        <Route path="/copy-generator" component={CopyGenerator} />
        <Route path="/keyword-analyzer" component={KeywordAnalyzer} />
        <Route path="/ad-creator" component={AdCreator} />
        <Route path="/blog-writer" component={BlogWriter} />
        <Route path="/seo-optimizer" component={SeoOptimizer} />
        <Route component={NotFound} />
      </Switch>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <RouterInner />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

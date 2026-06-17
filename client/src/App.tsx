import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import MapPage from "./pages/MapPage";
import Dashboard from "./pages/Dashboard";
import Community from "./pages/Community";
import CreateReport from "./pages/CreateReport";
import ReportDetail from "./pages/ReportDetail";
import EditReport from "./pages/EditReport";
import MyReports from "./pages/MyReports";
import Profile from "./pages/Profile";
import AdminDashboard from "./pages/AdminDashboard";
import RoutePlanner from "./pages/RoutePlanner";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/map" component={MapPage} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/community" component={Community} />
        <Route path="/route-planner" component={RoutePlanner} />
        <Route path="/reports/create">
          <ProtectedRoute><CreateReport /></ProtectedRoute>
        </Route>
        <Route path="/reports/:id" component={ReportDetail} />
        <Route path="/reports/:id/edit">
          {(params) => <ProtectedRoute><EditReport /></ProtectedRoute>}
        </Route>
        <Route path="/my-reports">
          <ProtectedRoute><MyReports /></ProtectedRoute>
        </Route>
        <Route path="/profile">
          <ProtectedRoute><Profile /></ProtectedRoute>
        </Route>
        <Route path="/admin">
          <ProtectedRoute><AdminDashboard /></ProtectedRoute>
        </Route>
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;

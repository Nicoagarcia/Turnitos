import { Switch, Route, Router } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import LandingPage from "@/pages/index";
import BookBarbershopPage from "@/pages/book-barbershop";
import BookingFlowPage from "@/pages/booking-flow";
import BookingConfirmationPage from "@/pages/booking-confirmation";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminBarbershops from "@/pages/admin/barbershops";
import AdminBarbershopDetail from "@/pages/admin/barbershop-detail";
import AdminBranchDetail from "@/pages/admin/branch-detail";
import AdminAppointments from "@/pages/admin/appointments";
import AdminLogin from "@/pages/admin/login";
import ManageDashboard from "@/pages/manage/dashboard";
import ManageAppointments from "@/pages/manage/appointments";
import ManageServices from "@/pages/manage/services";
import ManageLogin from "@/pages/manage/login";
import { ManageAuthGuard } from "@/components/manage/auth-guard";
import { AdminAuthGuard } from "@/components/admin/auth-guard";
import { useParams } from "wouter";
import type { ComponentType } from "react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function GuardedManageDashboard() {
  const { slug } = useParams<{ slug: string }>();
  return <ManageAuthGuard slug={slug}><ManageDashboard /></ManageAuthGuard>;
}

function GuardedManageAppointments() {
  const { slug } = useParams<{ slug: string }>();
  return <ManageAuthGuard slug={slug}><ManageAppointments /></ManageAuthGuard>;
}

function GuardedManageServices() {
  const { slug } = useParams<{ slug: string }>();
  return <ManageAuthGuard slug={slug}><ManageServices /></ManageAuthGuard>;
}

function guardAdmin<P extends object>(Component: ComponentType<P>): ComponentType<P> {
  return function GuardedAdmin(props: P) {
    return (
      <AdminAuthGuard>
        <Component {...props} />
      </AdminAuthGuard>
    );
  };
}

const GuardedAdminDashboard = guardAdmin(AdminDashboard);
const GuardedAdminBarbershops = guardAdmin(AdminBarbershops);
const GuardedAdminBarbershopDetail = guardAdmin(AdminBarbershopDetail);
const GuardedAdminBranchDetail = guardAdmin(AdminBranchDetail);
const GuardedAdminAppointments = guardAdmin(AdminAppointments);

function AppRouter() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/book/:barbershopSlug" component={BookBarbershopPage} />
      <Route path="/book/:barbershopSlug/:branchId" component={BookingFlowPage} />
      <Route path="/booking-confirmation/:appointmentId" component={BookingConfirmationPage} />

      {/* Admin Routes */}
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin" component={GuardedAdminDashboard} />
      <Route path="/admin/barbershops" component={GuardedAdminBarbershops} />
      <Route path="/admin/barbershops/:id" component={GuardedAdminBarbershopDetail} />
      <Route path="/admin/branches/:id" component={GuardedAdminBranchDetail} />
      <Route path="/admin/appointments" component={GuardedAdminAppointments} />

      {/* Owner Manage Routes */}
      <Route path="/manage/:slug/login" component={ManageLogin} />
      <Route path="/manage/:slug" component={GuardedManageDashboard} />
      <Route path="/manage/:slug/appointments" component={GuardedManageAppointments} />
      <Route path="/manage/:slug/services" component={GuardedManageServices} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Router base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppRouter />
        </Router>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

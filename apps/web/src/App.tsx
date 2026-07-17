import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { BusinessProvider } from "./context/BusinessContext";
import { BusinessLayout } from "./layouts/BusinessLayout";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { DashboardHomePage } from "./pages/DashboardHomePage";
import { DashboardPage } from "./pages/business/DashboardPage";
import { ProductsListPage } from "./pages/business/ProductsListPage";
import { ProductFormPage } from "./pages/business/ProductFormPage";
import { BusinessSettingsPage } from "./pages/business/BusinessSettingsPage";
import { CustomersPage } from "./pages/business/CustomersPage";
import { OrdersPage } from "./pages/business/OrdersPage";
import { OrderFormPage } from "./pages/business/OrderFormPage";
import { OrderDetailPage } from "./pages/business/OrderDetailPage";
import { InventoryPage } from "./pages/business/InventoryPage";
import { AnalyticsPage } from "./pages/business/AnalyticsPage";
import { DocumentsPage } from "./pages/business/DocumentsPage";
import { ChatPage } from "./pages/business/ChatPage";
import { TeamPage } from "./pages/business/TeamPage";
import { ActivityLogPage } from "./pages/business/ActivityLogPage";
import { AcceptInvitePage } from "./pages/AcceptInvitePage";
import { StorefrontPage } from "./pages/storefront/StorefrontPage";

const queryClient = new QueryClient();

function RequireAuth() {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-base-900 text-base-400 text-sm">Loading...</div>;
  }
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

function BusinessScope() {
  // Wraps every /b/:businessSlug/* route with BusinessContext, then the
  // sidebar/topbar shell — every page inside just renders its own content.
  return (
    <BusinessProvider>
      <BusinessLayout />
    </BusinessProvider>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/accept-invite" element={<AcceptInvitePage />} />
            <Route path="/store/:businessSlug" element={<StorefrontPage />} />

            <Route element={<RequireAuth />}>
              <Route path="/" element={<DashboardHomePage />} />
              <Route path="/b/:businessSlug" element={<BusinessScope />}>
                <Route index element={<DashboardPage />} />
                <Route path="products" element={<ProductsListPage />} />
                <Route path="products/:productId" element={<ProductFormPage />} />
                <Route path="customers" element={<CustomersPage />} />
                <Route path="orders" element={<OrdersPage />} />
                <Route path="orders/new" element={<OrderFormPage />} />
                <Route path="orders/:orderId" element={<OrderDetailPage />} />
                <Route path="inventory" element={<InventoryPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="documents" element={<DocumentsPage />} />
                <Route path="chat" element={<ChatPage />} />
                <Route path="team" element={<TeamPage />} />
                <Route path="activity" element={<ActivityLogPage />} />
                <Route path="settings" element={<BusinessSettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

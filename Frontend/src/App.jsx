import { Navigate, Route, Routes } from "react-router-dom";
import Dashboard from "./Components/Dashboard";
import LandingPage from "./Components/LandingPage";
import Login from "./Components/Login";
import { isDemoAuthenticated } from "./demoAuth";
import { RestaurantProvider } from "./saas/context/RestaurantContext";
import { AppLayout } from "./saas/layouts/AppLayout";
import { CustomersPage } from "./saas/pages/CustomersPage";
import { DashboardPage } from "./saas/pages/DashboardPage";
import { ExpensesPage } from "./saas/pages/ExpensesPage";
import { InventoryPage } from "./saas/pages/InventoryPage";
import { KotPage } from "./saas/pages/KotPage";
import { MenuPage } from "./saas/pages/MenuPage";
import { OffersPage } from "./saas/pages/OffersPage";
import { OrdersPage } from "./saas/pages/OrdersPage";
import { PosPage } from "./saas/pages/PosPage";
import { ReportsPage } from "./saas/pages/ReportsPage";
import { SettingsPage } from "./saas/pages/SettingsPage";
import { StaffPage } from "./saas/pages/StaffPage";
import { SuppliersPage } from "./saas/pages/SuppliersPage";
import { TablesPage } from "./saas/pages/TablesPage";

function ProtectedRoute({ children }) {
  return isDemoAuthenticated() ? children : <Navigate to="/login" replace />;
}

function SaasShell() {
  return (
    <ProtectedRoute>
      <RestaurantProvider>
        <AppLayout />
      </RestaurantProvider>
    </ProtectedRoute>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route
        path="/floor-classic"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route element={<SaasShell />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/pos" element={<PosPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/kot" element={<KotPage />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/tables" element={<TablesPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/suppliers" element={<SuppliersPage />} />
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/staff" element={<StaffPage />} />
        <Route path="/offers" element={<OffersPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/expenses" element={<ExpensesPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppLayout } from './components/Layout/AppLayout';

// Lazy-loaded route components for high performance chunking
const DashboardPage = lazy(() => import('./pages/DashboardPage').then(m => ({ default: m.DashboardPage })));
const InventoryPage = lazy(() => import('./pages/InventoryPage').then(m => ({ default: m.InventoryPage })));
const FEFOPage = lazy(() => import('./pages/FEFOPage').then(m => ({ default: m.FEFOPage })));
const ConsumptionPage = lazy(() => import('./pages/ConsumptionPage').then(m => ({ default: m.ConsumptionPage })));
const WastagePage = lazy(() => import('./pages/WastagePage').then(m => ({ default: m.WastagePage })));
const MenuPage = lazy(() => import('./pages/MenuPage').then(m => ({ default: m.MenuPage })));
const ForecastsPage = lazy(() => import('./pages/ForecastsPage').then(m => ({ default: m.ForecastsPage })));
const ReordersPage = lazy(() => import('./pages/ReordersPage').then(m => ({ default: m.ReordersPage })));
const ExpiryPage = lazy(() => import('./pages/ExpiryPage').then(m => ({ default: m.ExpiryPage })));
const ImpactPage = lazy(() => import('./pages/ImpactPage').then(m => ({ default: m.ImpactPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then(m => ({ default: m.ReportsPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then(m => ({ default: m.LoginPage })));

const RouteLoadingFallback = () => (
  <div className="flex items-center justify-center min-h-[300px] text-xs text-[#8A92A0]">
    <div className="w-5 h-5 border-2 border-accent-500 border-t-transparent rounded-full animate-spin mr-2.5" />
    <span>Loading...</span>
  </div>
);

export default function App() {
  // Enforce light-only theme: clean up any legacy dark state
  useEffect(() => {
    try {
      localStorage.removeItem('kitcheniq_theme');
      document.documentElement.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
    } catch {
      // ignore
    }
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            {/* Direct root entry - immediate Dashboard, login page on /login */}
            <Route path="/" element={<Navigate to="/app/dashboard" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/launch" element={<Navigate to="/app/dashboard" replace />} />

            <Route path="/app" element={<AppLayout />}>
              <Route index element={<Navigate to="/app/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="fefo" element={<FEFOPage />} />
              <Route path="consumption" element={<ConsumptionPage />} />
              <Route path="wastage" element={<WastagePage />} />
              <Route path="menu" element={<MenuPage />} />
              <Route path="forecasts" element={<ForecastsPage />} />
              <Route path="reorders" element={<ReordersPage />} />
              <Route path="expiry" element={<ExpiryPage />} />
              <Route path="impact" element={<ImpactPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            {/* Top-level direct path aliases */}
            <Route path="/dashboard" element={<Navigate to="/app/dashboard" replace />} />
            <Route path="/inventory" element={<Navigate to="/app/inventory" replace />} />
            <Route path="/fefo" element={<Navigate to="/app/fefo" replace />} />
            <Route path="/consumption" element={<Navigate to="/app/consumption" replace />} />
            <Route path="/wastage" element={<Navigate to="/app/wastage" replace />} />
            <Route path="/menu" element={<Navigate to="/app/menu" replace />} />
            <Route path="/forecasts" element={<Navigate to="/app/forecasts" replace />} />
            <Route path="/reorders" element={<Navigate to="/app/reorders" replace />} />
            <Route path="/expiry" element={<Navigate to="/app/expiry" replace />} />
            <Route path="/impact" element={<Navigate to="/app/impact" replace />} />
            <Route path="/reports" element={<Navigate to="/app/reports" replace />} />
            <Route path="/settings" element={<Navigate to="/app/settings" replace />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export { App };

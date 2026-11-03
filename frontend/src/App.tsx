import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppLayout } from './components/Layout/AppLayout';

// Pages
import { DashboardPage } from './pages/DashboardPage';
import { InventoryPage } from './pages/InventoryPage';
import { FEFOPage } from './pages/FEFOPage';
import { ConsumptionPage } from './pages/ConsumptionPage';
import { WastagePage } from './pages/WastagePage';
import { MenuPage } from './pages/MenuPage';
import { ForecastsPage } from './pages/ForecastsPage';
import { ReordersPage } from './pages/ReordersPage';
import { ExpiryPage } from './pages/ExpiryPage';
import { ImpactPage } from './pages/ImpactPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';

export function App() {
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
        </BrowserRouter>
      </AuthProvider>
  );
}

export default App;

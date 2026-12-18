import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth, type UserRole } from './context/AuthContext';
import { AppLayout } from './components/Layout/AppLayout';
import { ForkcastLogo } from './components/ui/Logo';
import { RouteErrorBoundary } from './components/RouteErrorBoundary';
// The landing page is the first screen most visitors see, so it ships with the main
// bundle instead of waiting for a second download.
import { LandingPage } from './pages/LandingPage';

// Lazy-loaded route components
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
const StationHomePage = lazy(() => import('./pages/StationHomePage').then(m => ({ default: m.StationHomePage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then(m => ({ default: m.LoginPage })));
const SignupPage = lazy(() => import('./pages/SignupPage').then(m => ({ default: m.SignupPage })));
const ForbiddenPage = lazy(() => import('./pages/ForbiddenPage').then(m => ({ default: m.ForbiddenPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })));

const RouteLoadingFallback = () => (
  <div role="status" className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-sm text-cream-600">
    <ForkcastLogo markSize={40} wordmarkClassName="text-[22px]" />
    <span>Loading…</span>
  </div>
);

// Route Guard: Require authenticated user
interface GuardProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

const ProtectedRoute: React.FC<GuardProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, isLoading, canAccess } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <RouteLoadingFallback />;
  }

  if (!isAuthenticated) {
    const redirectParam = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirectParam}`} replace />;
  }

  if (allowedRoles && !canAccess(allowedRoles)) {
    return <ForbiddenPage />;
  }

  return <>{children}</>;
};

// Root entry: landing page for visitors, the app for signed-in users
const RootRedirect: React.FC = () => {
  const { isAuthenticated, isLoading, role } = useAuth();

  if (isLoading) {
    return <RouteLoadingFallback />;
  }

  if (!isAuthenticated) {
    return <LandingPage />;
  }

  if (role === 'store_operator') {
    return <Navigate to="/app/station" replace />;
  }

  return <Navigate to="/app/dashboard" replace />;
};

// Outermost safety net (login, sign-up, landing). Pages inside the app have their
// own boundary in AppLayout, so the sidebar stays usable when one page fails.
const RoutedErrorBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  return <RouteErrorBoundary resetKey={pathname}>{children}</RouteErrorBoundary>;
};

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
        <RoutedErrorBoundary>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            {/* Public authentication routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/login.html" element={<Navigate to="/login" replace />} />
            <Route path="/signin" element={<Navigate to="/login" replace />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forbidden" element={<ForbiddenPage />} />
            <Route path="/404" element={<NotFoundPage />} />

            {/* Smart Root Redirect */}
            <Route path="/" element={<RootRedirect />} />
            <Route path="/launch" element={<RootRedirect />} />

            {/* Protected App Routes */}
            <Route 
              path="/app" 
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              {/* Home based on role */}
              <Route index element={<RootRedirect />} />

              {/* Station Home: store_operator and administrator */}
              <Route 
                path="station" 
                element={
                  <ProtectedRoute allowedRoles={['store_operator', 'administrator', 'kitchen_manager']}>
                    <StationHomePage />
                  </ProtectedRoute>
                } 
              />

              {/* Operations open to all authenticated roles */}
              <Route 
                path="inventory" 
                element={
                  <ProtectedRoute allowedRoles={['store_operator', 'kitchen_manager', 'administrator']}>
                    <InventoryPage />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="fefo" 
                element={
                  <ProtectedRoute allowedRoles={['store_operator', 'kitchen_manager', 'administrator']}>
                    <FEFOPage />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="consumption" 
                element={
                  <ProtectedRoute allowedRoles={['store_operator', 'kitchen_manager', 'administrator']}>
                    <ConsumptionPage />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="wastage" 
                element={
                  <ProtectedRoute allowedRoles={['store_operator', 'kitchen_manager', 'administrator']}>
                    <WastagePage />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="expiry" 
                element={
                  <ProtectedRoute allowedRoles={['store_operator', 'kitchen_manager', 'administrator']}>
                    <ExpiryPage />
                  </ProtectedRoute>
                } 
              />

              {/* Management & Planning: kitchen_manager and administrator */}
              <Route 
                path="dashboard" 
                element={
                  <ProtectedRoute allowedRoles={['kitchen_manager', 'administrator']}>
                    <DashboardPage />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="menu" 
                element={
                  <ProtectedRoute allowedRoles={['kitchen_manager', 'administrator']}>
                    <MenuPage />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="forecasts" 
                element={
                  <ProtectedRoute allowedRoles={['kitchen_manager', 'administrator']}>
                    <ForecastsPage />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="reorders" 
                element={
                  <ProtectedRoute allowedRoles={['kitchen_manager', 'administrator']}>
                    <ReordersPage />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="reports" 
                element={
                  <ProtectedRoute allowedRoles={['kitchen_manager', 'administrator']}>
                    <ReportsPage />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="impact" 
                element={
                  <ProtectedRoute allowedRoles={['administrator']}>
                    <ImpactPage />
                  </ProtectedRoute>
                } 
              />

              {/* Administration: administrator only */}
              <Route 
                path="settings" 
                element={
                  <ProtectedRoute allowedRoles={['administrator']}>
                    <SettingsPage />
                  </ProtectedRoute>
                } 
              />

              {/* 403 Forbidden Route */}
              <Route path="forbidden" element={<ForbiddenPage />} />
            </Route>

            {/* Direct top-level path redirects */}
            <Route path="/dashboard" element={<Navigate to="/app/dashboard" replace />} />
            <Route path="/station" element={<Navigate to="/app/station" replace />} />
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

            {/* 404 Catch-All Fallback */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
        </RoutedErrorBoundary>
      </BrowserRouter>
    </AuthProvider>
  );
}

export { App };

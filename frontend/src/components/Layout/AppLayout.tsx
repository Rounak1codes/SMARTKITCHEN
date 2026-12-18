import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { CommandPalette } from '../CommandPalette';
import { QuickActionModals } from '../Modals/QuickActionModals';
import { ChangePasswordModal } from '../Modals/ChangePasswordModal';
import { useAuth } from '../../context/AuthContext';
import { ForkcastLogo } from '../ui/Logo';
import { RouteErrorBoundary } from '../RouteErrorBoundary';

export const AppLayout: React.FC = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<'receive_stock' | 'fefo_issue' | 'log_wastage' | null>(null);

  // Silent global search shortcut handler
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleQuickAction = (action: string) => {
    if (action === 'receive_stock' || action === 'fefo_issue' || action === 'log_wastage') {
      setActiveModal(action);
    }
  };

  return (
    <div className="min-h-screen bg-transparent relative z-0">
      {/* Sidebar */}
      <Sidebar 
        collapsed={collapsed} 
        mobileOpen={mobileOpen} 
        onNavigate={() => setMobileOpen(false)} 
        onToggle={() => setCollapsed(!collapsed)} 
      />

      {mobileOpen && (
        <button 
          aria-label="Close navigation" 
          className="fixed inset-0 z-[25] bg-[rgba(19,14,10,0.45)] md:hidden" style={{ animation: 'fc-fade 200ms ease-out both' }} 
          onClick={() => setMobileOpen(false)} 
        />
      )}

      {/* Main Content Container */}
      <div className={`app-backdrop min-h-screen transition-[padding] duration-component ease-out ${collapsed ? 'md:pl-[72px]' : 'md:pl-60'}`}>
        <Header 
          onOpenNavigation={() => setMobileOpen(true)}
          onOpenCommandPalette={() => setIsCommandOpen(true)}
          onQuickAction={handleQuickAction}
        />

        <main id="main-content" className="px-4 py-6 sm:px-8 sm:py-8 lg:px-10 max-w-[1440px] mx-auto">
          {/* Print-only monochrome brand header */}
          <div className="print-only hidden items-center justify-between">
            <ForkcastLogo markSize={28} variant="mono" wordmarkClassName="text-[18px]" />
            <span className="text-xs text-neutral-600">Stock report</span>
          </div>
          {/* A page that fails to load shows a message here; the sidebar and header keep working. */}
          <RouteErrorBoundary resetKey={pathname} homeHref="/app/dashboard">
            <Outlet context={{ triggerQuickAction: handleQuickAction }} />
          </RouteErrorBoundary>
        </main>
      </div>

      {/* Global Command Palette */}
      <CommandPalette 
        isOpen={isCommandOpen} 
        onClose={() => setIsCommandOpen(false)}
        onQuickAction={handleQuickAction}
      />

      {/* Quick Action Modals */}
      <QuickActionModals
        actionType={activeModal}
        onClose={() => setActiveModal(null)}
        onSuccess={() => {
          window.dispatchEvent(new Event('forkcast:refresh'));
        }}
      />

      {/* Forced Change Password Screen when must_change_password is true */}
      {user?.must_change_password && (
        <ChangePasswordModal
          isOpen={true}
          isForced={true}
          onClose={() => {}}
        />
      )}
    </div>
  );
};

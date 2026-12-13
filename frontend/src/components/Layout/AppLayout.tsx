import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { CommandPalette } from '../CommandPalette';
import { QuickActionModals } from '../Modals/QuickActionModals';
import { ChangePasswordModal } from '../Modals/ChangePasswordModal';
import { useAuth } from '../../context/AuthContext';
import { KitchenIQLogo } from '../ui/Logo';

export const AppLayout: React.FC = () => {
  const { user } = useAuth();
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
          className="fixed inset-0 z-20 bg-black/20 backdrop-blur-[1px] md:hidden" 
          onClick={() => setMobileOpen(false)} 
        />
      )}

      {/* Main Content Container */}
      <div className={`min-h-screen transition-all duration-200 ${collapsed ? 'md:pl-16' : 'md:pl-60'}`}>
        <Header 
          onOpenNavigation={() => setMobileOpen(true)}
          onOpenCommandPalette={() => setIsCommandOpen(true)}
          onQuickAction={handleQuickAction}
        />

        <main className="p-6 sm:p-8 lg:p-10 max-w-[1440px] mx-auto space-y-7">
          {/* Print-only monochrome brand header */}
          <div className="print-only hidden items-center justify-between">
            <KitchenIQLogo markSize={28} variant="mono" wordmarkClassName="text-[18px]" />
            <span className="text-xs text-neutral-600">Institutional Dining Operations Report</span>
          </div>
          <Outlet context={{ triggerQuickAction: handleQuickAction }} />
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
          window.dispatchEvent(new Event('kitcheniq-refresh'));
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

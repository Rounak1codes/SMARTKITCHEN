import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  Bell, Search, AlertTriangle, AlertCircle, Menu,
  Plus, ArrowDownRight, Trash2, ChevronDown, RefreshCw
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Button } from '../ui/Button';

interface HeaderProps {
  onOpenNavigation: () => void;
  onOpenCommandPalette: () => void;
  onQuickAction: (action: string) => void;
}

interface AlertItem {
  id: number;
  title: string;
  message: string;
  severity: string;
  is_read: boolean;
  created_at: string;
}

const routeContextMap: Record<string, { section: string; title: string }> = {
  '/app/dashboard': { section: 'Operations', title: 'Dashboard' },
  '/app/inventory': { section: 'Operations', title: 'Inventory Master' },
  '/app/fefo': { section: 'Operations', title: 'FEFO Issue Engine' },
  '/app/consumption': { section: 'Operations', title: 'Meal Consumption' },
  '/app/wastage': { section: 'Operations', title: 'Wastage & Loss' },
  '/app/menu': { section: 'Planning', title: 'Menu Planner' },
  '/app/forecasts': { section: 'Planning', title: 'Demand Forecast' },
  '/app/reorders': { section: 'Planning', title: 'Reorders & Purchase Orders' },
  '/app/expiry': { section: 'Planning', title: 'Expiry Kanban' },
  '/app/impact': { section: 'Administration', title: 'Evaluation Targets' },
  '/app/reports': { section: 'Administration', title: 'Reports & Export' },
  '/app/settings': { section: 'Administration', title: 'Settings' },
};

export const Header: React.FC<HeaderProps> = ({ onOpenNavigation, onOpenCommandPalette, onQuickAction }) => {
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [showActionMenu, setShowActionMenu] = useState<boolean>(false);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const actionMenuRef = useRef<HTMLDivElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);

  const currentContext = routeContextMap[location.pathname] || { section: 'Operations', title: 'Dashboard' };

  const fetchAlerts = async () => {
    try {
      const countRes = await apiFetch<{ unread_count: number; has_critical: boolean }>('/alerts/count');
      setUnreadCount(countRes.unread_count);
      const listRes = await apiFetch<AlertItem[]>('/alerts?limit=6');
      setAlerts(listRes);
    } catch {
      // silent fallback
    }
  };

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 20000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setShowActionMenu(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await apiFetch('/alerts/mark-all-read', { method: 'POST' });
      fetchAlerts();
    } catch (e) {
      console.error(e);
    }
  };

  const handleTriggerScan = async () => {
    setIsScanning(true);
    try {
      await apiFetch('/alerts/scan', { method: 'POST' });
      await fetchAlerts();
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <header className="sticky top-0 z-20 h-14 border-b border-[#E8E8E4] bg-white px-4 sm:px-8 flex items-center justify-between gap-4 select-none">
      {/* Left: Mobile Nav Button & Breadcrumb Context */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenNavigation}
          aria-label="Open navigation"
          className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-md text-[#4B5563] hover:bg-[#F3F4F6] cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        <nav className="flex items-center gap-2 text-xs">
          <span className="text-[#8A92A0] hidden sm:inline">{currentContext.section}</span>
          <span className="text-[#D1D5DB] hidden sm:inline">/</span>
          <span className="font-semibold text-[#111827] truncate">
            {currentContext.title}
          </span>
        </nav>
      </div>

      {/* Center: Search trigger with Ctrl+K */}
      <div className="flex-1 max-w-lg hidden sm:block mx-4">
        <button
          onClick={onOpenCommandPalette}
          className="w-full h-9 px-3 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] hover:bg-white hover:border-[#D1D5DB] text-[#8A92A0] hover:text-[#374151] transition-all flex items-center justify-between text-xs group cursor-pointer"
        >
          <div className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 text-[#9CA3AF] group-hover:text-[#4B5563]" />
            <span className="truncate">Search inventory, batches, actions...</span>
          </div>
          <kbd className="text-xs font-mono px-2 py-0.5 rounded bg-white border border-[#E5E7EB] text-[#5B6472] font-medium shadow-[0_1px_1px_rgba(0,0,0,0.04)]">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right: Primary Action Menu + Notifications */}
      <div className="flex items-center gap-2.5">
        {/* Single Primary Action Trigger */}
        <div ref={actionMenuRef} className="relative">
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setShowActionMenu(!showActionMenu)}
            className="pr-2.5 h-9"
          >
            <span>Action</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-80 ml-0.5" />
          </Button>

          {showActionMenu && (
            <div className="absolute right-0 mt-1.5 w-52 rounded-xl bg-white border border-[#E8E8E4] shadow-[0_4px_12px_-2px_rgba(16,24,40,0.08)] py-1.5 z-50 text-xs">
              <button
                onClick={() => { onQuickAction('receive_stock'); setShowActionMenu(false); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[#374151] hover:bg-[#F9FAFB] hover:text-[#111827] transition-colors cursor-pointer"
              >
                <div className="w-5 h-5 rounded bg-accent-50 text-accent-700 flex items-center justify-center flex-shrink-0">
                  <Plus className="w-3.5 h-3.5" />
                </div>
                <span>Receive Stock (Goods-In)</span>
              </button>
              <button
                onClick={() => { onQuickAction('fefo_issue'); setShowActionMenu(false); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[#374151] hover:bg-[#F9FAFB] hover:text-[#111827] transition-colors cursor-pointer"
              >
                <div className="w-5 h-5 rounded bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                </div>
                <span>Issue Stock (FEFO)</span>
              </button>
              <button
                onClick={() => { onQuickAction('log_wastage'); setShowActionMenu(false); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[#374151] hover:bg-[#F9FAFB] hover:text-[#111827] transition-colors cursor-pointer"
              >
                <div className="w-5 h-5 rounded bg-rose-50 text-rose-700 flex items-center justify-center flex-shrink-0">
                  <Trash2 className="w-3.5 h-3.5" />
                </div>
                <span>Log Wastage / Spoilage</span>
              </button>
            </div>
          )}
        </div>

        {/* Notifications Popover */}
        <div ref={notifMenuRef} className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative h-9 w-9 rounded-md text-[#5B6472] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors inline-flex items-center justify-center cursor-pointer"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-1.5 w-84 sm:w-92 bg-white border border-[#E8E8E4] rounded-xl shadow-[0_12px_24px_-4px_rgba(16,24,40,0.12)] p-4 z-50 text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-[#F0F0EE]">
                <div className="font-semibold text-[#111827] flex items-center gap-1.5">
                  <span>Notifications</span>
                  {unreadCount > 0 && (
                    <span className="text-xs font-medium px-1.5 py-0.2 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleTriggerScan}
                    disabled={isScanning}
                    className="p-1 rounded text-[#8A92A0] hover:text-[#111827] cursor-pointer"
                    title="Scan expiry telemetry"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                  </button>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-[12px] text-accent-600 hover:text-accent-700 font-medium cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
              </div>

              <div className="divide-y divide-[#F0F0EE] max-h-72 overflow-y-auto">
                {alerts.length === 0 ? (
                  <div className="py-6 text-center text-[#8A92A0] text-xs">
                    No active notifications
                  </div>
                ) : (
                  alerts.map((a) => (
                    <div key={a.id} className="py-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className={`font-medium flex items-center gap-1.5 ${
                          a.severity === 'critical' ? 'text-rose-700' : 'text-amber-700'
                        }`}>
                          {a.severity === 'critical' ? (
                            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                          )}
                          <span className="truncate">{a.title}</span>
                        </span>
                      </div>
                      <p className="text-[12px] text-[#5B6472] line-clamp-2 pl-5">
                        {a.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

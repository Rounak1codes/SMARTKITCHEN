import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Bell, Search, AlertTriangle, AlertCircle, Menu,
  Plus, ArrowDownRight, Trash2, ChevronDown, RefreshCw,
  User, Settings as SettingsIcon, LogOut
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Button } from '../ui/Button';
import { useAuth, type UserRole } from '../../context/AuthContext';
import { ProfileModal } from '../Modals/ProfileModal';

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
  '/app/dashboard': { section: 'Today', title: 'Dashboard' },
  '/app/station': { section: 'Today', title: 'My station' },
  '/app/inventory': { section: 'Receive & store', title: 'Inventory' },
  '/app/expiry': { section: 'Receive & store', title: 'Expiry board' },
  '/app/fefo': { section: 'Issue', title: 'FEFO issuing' },
  '/app/consumption': { section: 'Issue', title: 'Consumption' },
  '/app/wastage': { section: 'Issue', title: 'Wastage' },
  '/app/menu': { section: 'Plan & order', title: 'Menu planner' },
  '/app/forecasts': { section: 'Plan & order', title: 'Forecasts' },
  '/app/reorders': { section: 'Plan & order', title: 'Purchase orders' },
  '/app/impact': { section: 'Review', title: 'Impact targets' },
  '/app/reports': { section: 'Review', title: 'Reports' },
  '/app/settings': { section: 'Review', title: 'Settings' },
};

export const Header: React.FC<HeaderProps> = ({ onOpenNavigation, onOpenCommandPalette, onQuickAction }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, role, logout } = useAuth();

  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [showActionMenu, setShowActionMenu] = useState<boolean>(false);
  const [showUserMenu, setShowUserMenu] = useState<boolean>(false);
  const [showProfileModal, setShowProfileModal] = useState<boolean>(false);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [focusedMenuIndex, setFocusedMenuIndex] = useState<number>(-1);

  const actionMenuRef = useRef<HTMLDivElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const avatarBtnRef = useRef<HTMLButtonElement>(null);
  const menuItemsRef = useRef<(HTMLButtonElement | null)[]>([]);

  const currentContext = routeContextMap[location.pathname] || { section: 'Operations', title: 'Dashboard' };
  const currentRole = role || 'store_operator';

  const roleConfig: Record<UserRole, { label: string; badgeColor: string }> = {
    administrator: { label: 'Administrator', badgeColor: 'bg-purple-50 text-purple-700 border-purple-200' },
    kitchen_manager: { label: 'Kitchen Manager', badgeColor: 'bg-[#D8E8DD] text-[#1F5A40] border-[#B4D1BE]' },
    store_operator: { label: 'Store Operator', badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  };

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';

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

  // Click outside listener for all popovers
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setShowActionMenu(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus management when menu opens / focusedIndex changes
  useEffect(() => {
    if (showUserMenu && focusedMenuIndex >= 0 && menuItemsRef.current[focusedMenuIndex]) {
      menuItemsRef.current[focusedMenuIndex]?.focus();
    }
  }, [showUserMenu, focusedMenuIndex]);

  // Global escape key listener: closes any open header popover
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setShowNotifications(false);
      setShowActionMenu(false);
      if (showUserMenu) {
        setShowUserMenu(false);
        setFocusedMenuIndex(-1);
        avatarBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showUserMenu]);

  const handleTriggerAvatarKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setShowUserMenu(true);
      setFocusedMenuIndex(0);
    } else if (e.key === 'Escape' && showUserMenu) {
      e.preventDefault();
      setShowUserMenu(false);
      setFocusedMenuIndex(-1);
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent) => {
    const totalItems = 3; // Profile (0), Settings (1), Sign out (2)
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedMenuIndex((prev) => (prev + 1) % totalItems);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedMenuIndex((prev) => (prev <= 0 ? totalItems - 1 : prev - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setFocusedMenuIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setFocusedMenuIndex(totalItems - 1);
    } else if (e.key === 'Tab') {
      setShowUserMenu(false);
      setFocusedMenuIndex(-1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setShowUserMenu(false);
      setFocusedMenuIndex(-1);
      avatarBtnRef.current?.focus();
    }
  };

  const handleOpenProfile = () => {
    setShowUserMenu(false);
    setFocusedMenuIndex(-1);
    setShowProfileModal(true);
  };

  const handleOpenSettings = () => {
    setShowUserMenu(false);
    setFocusedMenuIndex(-1);
    navigate('/app/settings');
  };

  const handleLogout = async () => {
    setShowUserMenu(false);
    setFocusedMenuIndex(-1);
    await logout();
    navigate('/login');
  };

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
    <>
      <header className="sticky top-0 z-20 h-16 border-b border-[var(--glass-stroke)] bg-[#EEF1EA]/95 shadow-dropdown px-4 sm:px-8 flex items-center justify-between gap-4 select-none">
        {/* Left: Mobile Nav Button & Title (Deduplicated on desktop to prevent repeating page H1) */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onOpenNavigation}
            aria-label="Open navigation"
            className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#515B52] hover:bg-white/70 cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          <span className="md:hidden font-semibold text-sm text-[#17201B] truncate">
            {currentContext.title}
          </span>
        </div>

        {/* Center: Search trigger filling full width */}
        <div className="flex-1 min-w-0 max-w-lg hidden sm:block mx-2 lg:mx-4">
          <button
            onClick={onOpenCommandPalette}
            className="w-full h-9 px-3.5 rounded-xl border border-[var(--glass-stroke)] bg-white/60 hover:bg-white/90 hover:border-slate-300 text-[#5F6A60] hover:text-[#3C453E] transition-all flex items-center gap-2.5 text-xs group cursor-pointer shadow-xs"
            title="Search inventory, batches, actions..."
          >
            <Search className="w-3.5 h-3.5 text-[#5F6A60] group-hover:text-[#515B52] flex-shrink-0" />
            <span className="truncate flex-1 text-left">Search inventory, batches, actions...</span>
          </button>
        </div>

        {/* Right: Quick Actions Menu + Notifications + 32px User Avatar (8px scale) */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Quick Actions Trigger */}
          <div ref={actionMenuRef} className="relative">
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setShowActionMenu(!showActionMenu)}
              className="pr-2.5 h-9 whitespace-nowrap"
              aria-label="Quick actions"
            >
              <span className="hidden sm:inline">Quick actions</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-80 ml-0.5" />
            </Button>

            {showActionMenu && (
              <div className="absolute right-0 mt-1.5 w-60 rounded-2xl glass-card-strong border border-[var(--glass-stroke)] shadow-dropdown py-2 z-50 text-xs">
                <button
                  onClick={() => { onQuickAction('receive_stock'); setShowActionMenu(false); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[#3C453E] hover:bg-white/80 hover:text-[#17201B] transition-colors cursor-pointer"
                >
                  <div className="w-6 h-6 rounded-lg bg-[#D8E8DD] text-[#1F5A40] flex items-center justify-center flex-shrink-0 shadow-xs">
                    <Plus className="w-3.5 h-3.5" />
                  </div>
                  <span>Receive stock (goods-in)</span>
                </button>
                <button
                  onClick={() => { onQuickAction('fefo_issue'); setShowActionMenu(false); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[#3C453E] hover:bg-white/80 hover:text-[#17201B] transition-colors cursor-pointer"
                >
                  <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 shadow-xs">
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  </div>
                  <span>Issue stock (FEFO)</span>
                </button>
                <button
                  onClick={() => { onQuickAction('log_wastage'); setShowActionMenu(false); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[#3C453E] hover:bg-white/80 hover:text-[#17201B] transition-colors cursor-pointer"
                >
                  <div className="w-6 h-6 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center flex-shrink-0 shadow-xs">
                    <Trash2 className="w-3.5 h-3.5" />
                  </div>
                  <span>Log wastage</span>
                </button>
              </div>
            )}
          </div>

          {/* Notifications Popover */}
          <div ref={notifMenuRef} className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative h-9 w-9 rounded-xl text-[#515B52] hover:text-[#17201B] hover:bg-white/70 transition-colors inline-flex items-center justify-center cursor-pointer border border-transparent hover:border-slate-200/50"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-1.5 w-84 sm:w-92 glass-card-strong border border-[var(--glass-stroke)] rounded-2xl shadow-dropdown p-4 z-50 text-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200/60">
                  <div className="font-semibold text-[#17201B] flex items-center gap-1.5">
                    <span>Notifications</span>
                    {unreadCount > 0 && (
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200/70">
                        {unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={handleTriggerScan}
                      disabled={isScanning}
                      className="p-1 rounded-lg text-[#646F66] hover:text-[#17201B] hover:bg-white/60 cursor-pointer"
                      title="Scan expiry telemetry"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                    </button>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-[12px] text-[#1F5A40] hover:text-[#184A35] font-semibold cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {alerts.length === 0 ? (
                    <div className="py-6 text-center text-[#646F66] text-xs">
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
                        <p className="text-[12px] text-[#515B52] line-clamp-2 pl-5 leading-relaxed">
                          {a.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile Block: 32px Circular Avatar & Right-Aligned Dropdown */}
          <div ref={userMenuRef} className="relative">
            <button
              ref={avatarBtnRef}
              type="button"
              id="user-menu-button"
              aria-label={`User account menu for ${user?.name || 'Staff'}`}
              aria-haspopup="menu"
              aria-expanded={showUserMenu}
              onClick={() => {
                setShowUserMenu(!showUserMenu);
                if (!showUserMenu) setFocusedMenuIndex(0);
              }}
              onKeyDown={handleTriggerAvatarKeyDown}
              className="w-8 h-8 rounded-full bg-[#D8E8DD] text-[#1F5A40] border border-[#B4D1BE] flex items-center justify-center text-xs font-semibold hover:bg-[#DEE3DA] active:bg-[#C4CCC1] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5A40]/40 focus-visible:ring-offset-2 flex-shrink-0 cursor-pointer select-none"
              title={`${user?.name || 'User'} (${roleConfig[currentRole]?.label})`}
            >
              {userInitial}
            </button>

            {/* Right-aligned Dropdown below avatar */}
            {showUserMenu && (
              <div
                id="user-menu-dropdown"
                role="menu"
                aria-orientation="vertical"
                aria-labelledby="user-menu-button"
                onKeyDown={handleMenuKeyDown}
                className="absolute right-0 mt-2 w-56 rounded-2xl glass-card-strong border border-[var(--glass-stroke)] shadow-dropdown p-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-100"
              >
                {/* Header: User Name + Role */}
                <div className="px-3 py-2.5 border-b border-slate-200/60 select-none">
                  <div className="font-semibold text-[#17201B] truncate leading-tight">
                    {user?.name || 'Authorized Staff'}
                  </div>
                  <div className="text-[11px] text-[#515B52] truncate mt-0.5">
                    {user?.email || 'Signed in'}
                  </div>
                  {user?.organization_name && (
                    <div className="text-[11px] font-medium text-[#1F5A40] truncate mt-1" title="Your organization">
                      {user.organization_name}
                    </div>
                  )}
                  <div className="mt-1.5">
                    <span className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded-full border ${roleConfig[currentRole]?.badgeColor}`}>
                      {roleConfig[currentRole]?.label}
                    </span>
                  </div>
                </div>

                {/* Menu items */}
                <div className="pt-1 space-y-0.5">
                  {/* Profile */}
                  <button
                    ref={(el) => { menuItemsRef.current[0] = el; }}
                    role="menuitem"
                    tabIndex={focusedMenuIndex === 0 ? 0 : -1}
                    onClick={handleOpenProfile}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#3C453E] hover:bg-white/80 hover:text-[#17201B] focus:bg-white/80 focus:text-[#17201B] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#1F5A40]/30 transition-colors text-left cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-[#515B52]" />
                    <span>Profile</span>
                  </button>

                  {/* Settings */}
                  <button
                    ref={(el) => { menuItemsRef.current[1] = el; }}
                    role="menuitem"
                    tabIndex={focusedMenuIndex === 1 ? 0 : -1}
                    onClick={handleOpenSettings}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#3C453E] hover:bg-white/80 hover:text-[#17201B] focus:bg-white/80 focus:text-[#17201B] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#1F5A40]/30 transition-colors text-left cursor-pointer"
                  >
                    <SettingsIcon className="w-3.5 h-3.5 text-[#515B52]" />
                    <span>Settings</span>
                  </button>

                  {/* Divider */}
                  <div className="h-px bg-slate-200/60 my-1" />

                  {/* Sign out */}
                  <button
                    ref={(el) => { menuItemsRef.current[2] = el; }}
                    role="menuitem"
                    tabIndex={focusedMenuIndex === 2 ? 0 : -1}
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50/80 hover:text-rose-700 focus:bg-rose-50/80 focus:text-rose-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-rose-400/40 transition-colors text-left cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-rose-500" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Profile Modal */}
      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onLogout={handleLogout}
      />
    </>
  );
};

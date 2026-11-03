import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { 
  LayoutDashboard, Package, ArrowDownRight, Utensils, 
  Trash2, Calendar, TrendingUp, ShoppingCart, Clock, Award, 
  FileText, Settings, ChevronLeft, ChevronRight, ChevronsUpDown,
  Building2, Check
} from 'lucide-react';
import { useAuth, type UserRole } from '../../context/AuthContext';

interface Props {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onNavigate: () => void;
}

export const Sidebar: React.FC<Props> = ({ collapsed, onToggle, mobileOpen, onNavigate }) => {
  const { user, role, switchDemoRole } = useAuth();
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const roleMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target as Node)) {
        setShowRoleMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navSections = [
    {
      title: 'Operations',
      items: [
        { name: 'Dashboard', path: '/app/dashboard', icon: LayoutDashboard },
        { name: 'Inventory Master', path: '/app/inventory', icon: Package },
        { name: 'FEFO Engine', path: '/app/fefo', icon: ArrowDownRight },
        { name: 'Meal Consumption', path: '/app/consumption', icon: Utensils },
        { name: 'Wastage & Loss', path: '/app/wastage', icon: Trash2 },
      ]
    },
    {
      title: 'Planning & Supply',
      items: [
        { name: 'Menu Planner', path: '/app/menu', icon: Calendar },
        { name: 'Demand Forecast', path: '/app/forecasts', icon: TrendingUp },
        { name: 'Reorder & POs', path: '/app/reorders', icon: ShoppingCart },
        { name: 'Expiry Kanban', path: '/app/expiry', icon: Clock },
      ]
    },
    {
      title: 'Administration',
      items: [
        { name: 'Evaluation Targets', path: '/app/impact', icon: Award },
        { name: 'Reports & Export', path: '/app/reports', icon: FileText },
        { name: 'Settings', path: '/app/settings', icon: Settings },
      ]
    }
  ];

  const roleConfig: Record<UserRole, { label: string; badge: string }> = {
    admin: { label: 'Administrator', badge: 'Admin' },
    kitchen_manager: { label: 'Kitchen Manager', badge: 'Manager' },
    store_staff: { label: 'Store Operator', badge: 'Staff' },
  };

  return (
    <aside
      className={`fixed top-0 left-0 z-30 h-dvh flex flex-col justify-between border-r border-[#E8E8E4] bg-white transition-all duration-200 select-none ${
        collapsed ? 'w-16' : 'w-60'
      } ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
    >
      {/* Top Brand & Workspace Header */}
      <div>
        <div className="h-14 border-b border-[#E8E8E4] flex items-center justify-between px-3.5">
          <Link
            to="/app/dashboard"
            onClick={onNavigate}
            className="flex items-center gap-2.5 min-w-0 overflow-hidden group py-1"
          >
            {/* Clean, well-drawn logo mark */}
            <div className="w-7 h-7 rounded-lg bg-accent-500 text-white flex items-center justify-center flex-shrink-0 shadow-xs border border-accent-600/30">
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
              </svg>
            </div>
            {!collapsed && (
              <div className="min-w-0 leading-tight">
                <div className="text-[13px] font-semibold text-[#111827] tracking-tight truncate flex items-center gap-1.5">
                  KitchenIQ
                  <span className="text-xs font-medium px-1.5 py-0.2 rounded bg-[#F3F4F6] text-[#5B6472]">v2</span>
                </div>
                <div className="text-xs text-[#8A92A0] truncate flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-[#9CA3AF]" />
                  <span>BMSIT&M Dining</span>
                </div>
              </div>
            )}
          </Link>

          <button
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={onToggle}
            className="hidden md:inline-flex p-1.5 rounded-md text-[#8A92A0] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Groups */}
        <div className="py-4 px-2 space-y-5 overflow-y-auto max-h-[calc(100vh-130px)]">
          {navSections.map((section, idx) => (
            <div key={idx} className="space-y-1">
              {!collapsed && (
                <div className="px-2.5 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#8A92A0]">
                  {section.title}
                </div>
              )}
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 h-9 rounded-md text-[13px] transition-colors group px-2.5 ${
                        isActive
                          ? 'bg-accent-50 text-accent-700 font-semibold'
                          : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6]'
                      } ${collapsed ? 'justify-center px-0' : ''}`
                    }
                    title={collapsed ? item.name : undefined}
                  >
                    {({ isActive }) => (
                      <>
                        <Icon className={`w-4 h-4 flex-shrink-0 ${
                          isActive
                            ? 'text-accent-600'
                            : 'text-[#6B7280] group-hover:text-[#111827]'
                        }`} strokeWidth={1.75} />
                        {!collapsed && <span className="truncate">{item.name}</span>}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* User Footer with Role Dropdown */}
      <div ref={roleMenuRef} className="relative border-t border-[#E8E8E4] p-2 bg-white">
        {/* Role Menu Popover */}
        {showRoleMenu && (
          <div className="absolute bottom-full left-2 right-2 mb-2 p-1.5 rounded-xl bg-white border border-[#E8E8E4] shadow-[0_4px_12px_-2px_rgba(16,24,40,0.08)] text-xs space-y-1 z-50">
            <div className="px-2.5 py-1 text-xs font-semibold text-[#8A92A0] uppercase tracking-wider">
              Switch Operational Role
            </div>
            <button
              onClick={() => { switchDemoRole('admin'); setShowRoleMenu(false); }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-left transition-colors cursor-pointer ${
                role === 'admin' ? 'bg-accent-50 font-semibold text-accent-700' : 'text-[#4B5563] hover:bg-[#F9FAFB]'
              }`}
            >
              <span>Administrator</span>
              {role === 'admin' && <Check className="w-3.5 h-3.5 text-accent-600" />}
            </button>
            <button
              onClick={() => { switchDemoRole('manager'); setShowRoleMenu(false); }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-left transition-colors cursor-pointer ${
                role === 'kitchen_manager' ? 'bg-accent-50 font-semibold text-accent-700' : 'text-[#4B5563] hover:bg-[#F9FAFB]'
              }`}
            >
              <span>Kitchen Manager</span>
              {role === 'kitchen_manager' && <Check className="w-3.5 h-3.5 text-accent-600" />}
            </button>
            <button
              onClick={() => { switchDemoRole('staff'); setShowRoleMenu(false); }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-left transition-colors cursor-pointer ${
                role === 'store_staff' ? 'bg-accent-50 font-semibold text-accent-700' : 'text-[#4B5563] hover:bg-[#F9FAFB]'
              }`}
            >
              <span>Store Operator</span>
              {role === 'store_staff' && <Check className="w-3.5 h-3.5 text-accent-600" />}
            </button>
          </div>
        )}

        {/* User Card Trigger */}
        <button
          onClick={() => setShowRoleMenu(!showRoleMenu)}
          className={`w-full flex items-center gap-2.5 p-2 rounded-md hover:bg-[#F3F4F6] transition-colors text-left cursor-pointer ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
          title={collapsed ? `${user?.name} (${roleConfig[role]?.label})` : undefined}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-md bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB] flex items-center justify-center text-xs font-semibold flex-shrink-0">
              {user?.name?.charAt(0) || 'U'}
            </div>
            {!collapsed && (
              <div className="min-w-0 truncate leading-tight">
                <div className="text-xs font-medium text-[#111827] truncate">
                  {user?.name || 'Store Staff'}
                </div>
                <div className="text-xs text-[#5B6472] truncate">
                  {roleConfig[role]?.badge}
                </div>
              </div>
            )}
          </div>
          {!collapsed && (
            <ChevronsUpDown className="w-3.5 h-3.5 text-[#8A92A0] flex-shrink-0" />
          )}
        </button>
      </div>
    </aside>
  );
};

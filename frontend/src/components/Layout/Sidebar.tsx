import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { 
  LayoutDashboard, Package, ArrowDownRight, Utensils, 
  Trash2, Calendar, TrendingUp, ShoppingCart, Clock, Award, 
  FileText, Settings, ChevronLeft, ChevronRight, Home
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { KitchenIQLogo, KitchenIQLogoMark } from '../ui/Logo';

interface Props {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onNavigate: () => void;
}

export const Sidebar: React.FC<Props> = ({ collapsed, onToggle, mobileOpen, onNavigate }) => {
  const { role } = useAuth();
  const currentRole = role || 'store_operator';

  // Navigation Items per role authorization (Sentence case, consistent terminology)
  const navSections = [
    {
      title: 'Operations',
      roles: ['administrator', 'kitchen_manager', 'store_operator'],
      items: [
        ...(currentRole === 'store_operator'
          ? [{ name: 'Station home', path: '/app/station', icon: Home, roles: ['store_operator'] }]
          : [{ name: 'Dashboard', path: '/app/dashboard', icon: LayoutDashboard, roles: ['administrator', 'kitchen_manager'] }]),
        { name: 'Inventory master', path: '/app/inventory', icon: Package, roles: ['administrator', 'kitchen_manager', 'store_operator'] },
        { name: 'FEFO engine', path: '/app/fefo', icon: ArrowDownRight, roles: ['administrator', 'kitchen_manager', 'store_operator'] },
        { name: 'Meal consumption', path: '/app/consumption', icon: Utensils, roles: ['administrator', 'kitchen_manager', 'store_operator'] },
        { name: 'Wastage', path: '/app/wastage', icon: Trash2, roles: ['administrator', 'kitchen_manager', 'store_operator'] },
      ]
    },
    {
      title: 'Planning & supply',
      roles: ['administrator', 'kitchen_manager', 'store_operator'],
      items: [
        { name: 'Menu planner', path: '/app/menu', icon: Calendar, roles: ['administrator', 'kitchen_manager'] },
        { name: 'Demand forecast', path: '/app/forecasts', icon: TrendingUp, roles: ['administrator', 'kitchen_manager'] },
        { name: 'Purchase orders', path: '/app/reorders', icon: ShoppingCart, roles: ['administrator', 'kitchen_manager'] },
        { name: 'Expiry kanban', path: '/app/expiry', icon: Clock, roles: ['administrator', 'kitchen_manager', 'store_operator'] },
      ]
    },
    {
      title: 'Administration',
      roles: ['administrator', 'kitchen_manager'],
      items: [
        { name: 'Evaluation targets', path: '/app/impact', icon: Award, roles: ['administrator'] },
        { name: 'Reports & export', path: '/app/reports', icon: FileText, roles: ['administrator', 'kitchen_manager'] },
        { name: 'Settings', path: '/app/settings', icon: Settings, roles: ['administrator'] },
      ]
    }
  ];

  // Filter sections and items based on server role
  const visibleSections = navSections
    .map((sec) => ({
      ...sec,
      items: sec.items.filter((item) => item.roles.includes(currentRole)),
    }))
    .filter((sec) => sec.items.length > 0);

  return (
    <aside
      className={`fixed top-0 left-0 z-30 h-dvh flex flex-col border-r border-[var(--glass-stroke)] bg-white/[0.42] backdrop-blur-[18px] saturate-[140%] shadow-[var(--glass-shadow)] transition-all duration-200 select-none ${
        collapsed ? 'w-16' : 'w-60'
      } ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
    >
      {/* Top Brand & Workspace Header (64px tall, 16px horizontal padding, hairline bottom border) */}
      <div className="h-16 border-b border-[var(--glass-stroke)] flex items-center px-4 relative select-none flex-shrink-0">
        {!collapsed ? (
          <div className="flex items-center justify-between w-full">
            <Link
              to="/app/dashboard"
              onClick={onNavigate}
              className="flex items-center group rounded-lg focus-visible:outline-2 focus-visible:outline-[#5C3A28] focus-visible:outline-offset-2 transition-opacity hover:opacity-90"
              title="KitchenIQ Dashboard"
              aria-label="KitchenIQ"
            >
              <KitchenIQLogo markSize={32} wordmarkClassName="text-[18px]" />
            </Link>

            <button
              type="button"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              onClick={onToggle}
              className="hidden md:inline-flex w-7 h-7 rounded-lg items-center justify-center text-[#64748B] hover:text-[#0F172A] hover:bg-white/70 active:scale-95 transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="w-full flex items-center justify-center relative group/expand h-full">
            <Link
              to="/app/dashboard"
              onClick={onNavigate}
              className="flex items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-[#5C3A28] focus-visible:outline-offset-2 transition-opacity hover:opacity-90"
              title="KitchenIQ Dashboard"
            >
              <KitchenIQLogoMark size={32} />
            </Link>

            {/* Expand button appears on hover over the header */}
            <button
              type="button"
              title="Expand sidebar"
              aria-label="Expand sidebar"
              onClick={onToggle}
              className="hidden md:flex absolute inset-0 w-full h-full items-center justify-center bg-white/80 backdrop-blur-[4px] opacity-0 group-hover/expand:opacity-100 transition-opacity text-[#0F172A] cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-white border border-slate-200/80 shadow-xs flex items-center justify-center text-[#0F172A]">
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Navigation Groups - cleanly occupies the freed space */}
      <div className="flex-1 py-4 px-2 space-y-4 overflow-y-auto min-h-0">
        {visibleSections.map((section, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && (
              <div className="h-px w-full bg-gradient-to-r from-transparent via-slate-300/50 to-transparent my-2" />
            )}
            <div className="space-y-1">
              {!collapsed && (
                <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E625A]">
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
                      `flex items-center gap-2.5 h-9 rounded-xl text-[13px] transition-all group px-2.5 relative ${
                        isActive
                          ? 'bg-white/95 text-[#5C3A28] font-semibold shadow-xs border border-white/95 ring-1 ring-[#5C3A28]/15 shadow-[0_0_12px_rgba(92,58,40,0.10)]'
                          : 'text-[#5F544D] hover:text-[#1F1A17] hover:bg-white/60 border border-transparent'
                      } ${collapsed ? 'justify-center px-0' : ''}`
                    }
                    title={collapsed ? item.name : undefined}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <div className="absolute left-1 top-2 bottom-2 w-1 rounded-full bg-[#5C3A28] shadow-[0_0_8px_rgba(92,58,40,0.5)]" />
                        )}
                        <Icon className={`w-4 h-4 flex-shrink-0 ${
                          isActive
                            ? 'text-[#5C3A28]'
                            : 'text-[#6E625A] group-hover:text-[#1F1A17]'
                        }`} strokeWidth={1.75} />
                        {!collapsed && <span className="truncate">{item.name}</span>}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </React.Fragment>
        ))}
      </div>
    </aside>
  );
};

import React, { useLayoutEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Package, ArrowDownRight, Utensils, Trash2, Calendar, TrendingUp,
  ShoppingCart, Clock, Award, FileText, Settings, ChevronsLeft, ChevronsRight, Home,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ForkcastLogo, ForkcastLogoMark } from '../ui/Logo';

interface Props {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onNavigate: () => void;
}

type NavItem = { name: string; path: string; icon: React.ElementType; roles: string[] };

const ALL = ['administrator', 'kitchen_manager', 'store_operator'];
const MANAGERS = ['administrator', 'kitchen_manager'];

export const Sidebar: React.FC<Props> = ({ collapsed, onToggle, mobileOpen, onNavigate }) => {
  const { role } = useAuth();
  const currentRole = role || 'store_operator';
  const location = useLocation();

  // Grouped the way stock moves through the store room.
  const navSections: { title: string; items: NavItem[] }[] = [
    {
      title: 'Today',
      items: [
        currentRole === 'store_operator'
          ? { name: 'Station home', path: '/app/station', icon: Home, roles: ['store_operator'] }
          : { name: 'Dashboard', path: '/app/dashboard', icon: LayoutDashboard, roles: MANAGERS },
      ],
    },
    {
      title: 'Receive & store',
      items: [
        { name: 'Inventory', path: '/app/inventory', icon: Package, roles: ALL },
        { name: 'Expiry board', path: '/app/expiry', icon: Clock, roles: ALL },
      ],
    },
    {
      title: 'Issue',
      items: [
        { name: 'FEFO issuing', path: '/app/fefo', icon: ArrowDownRight, roles: ALL },
        { name: 'Consumption', path: '/app/consumption', icon: Utensils, roles: ALL },
        { name: 'Wastage', path: '/app/wastage', icon: Trash2, roles: ALL },
      ],
    },
    {
      title: 'Plan & order',
      items: [
        { name: 'Menu planner', path: '/app/menu', icon: Calendar, roles: MANAGERS },
        { name: 'Forecasts', path: '/app/forecasts', icon: TrendingUp, roles: MANAGERS },
        { name: 'Purchase orders', path: '/app/reorders', icon: ShoppingCart, roles: MANAGERS },
      ],
    },
    {
      title: 'Review',
      items: [
        { name: 'Impact targets', path: '/app/impact', icon: Award, roles: ['administrator'] },
        { name: 'Reports', path: '/app/reports', icon: FileText, roles: MANAGERS },
        { name: 'Settings', path: '/app/settings', icon: Settings, roles: ['administrator'] },
      ],
    },
  ];

  const visibleSections = navSections
    .map((sec) => ({ ...sec, items: sec.items.filter((item) => item.roles.includes(currentRole)) }))
    .filter((sec) => sec.items.length > 0);

  // One pill that slides to the active link
  const navRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ top: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>('a[aria-current="page"]');
    if (nav && active) {
      setPill({ top: active.offsetTop, height: active.offsetHeight });
    } else {
      setPill(null);
    }
  }, [location.pathname, collapsed, currentRole]);

  const home = currentRole === 'store_operator' ? '/app/station' : '/app/dashboard';

  return (
    <aside
      aria-label="Main navigation"
      className={`fixed top-0 left-0 z-30 h-dvh flex flex-col bg-[#22160F] bg-[linear-gradient(180deg,#2D1D13_0%,#22160F_42%,#1A100A_100%)] shadow-[inset_-1px_0_0_rgba(251,245,234,0.07)] text-[#ECDDD0] transition-[width,transform] duration-component ease-out select-none ${
        collapsed ? 'w-[72px]' : 'w-60'
      } ${mobileOpen ? 'translate-x-0 shadow-modal' : '-translate-x-full md:translate-x-0'}`}
    >
      <div className={`h-16 flex items-center flex-shrink-0 ${collapsed ? 'justify-center px-2' : 'px-5'}`}>
        <Link to={home} onClick={onNavigate} className="rounded-lg" aria-label="Forkcast home">
          {collapsed ? (
            <ForkcastLogoMark size={34} variant="dark" />
          ) : (
            <ForkcastLogo markSize={32} variant="dark" wordmarkClassName="text-[19px]" />
          )}
        </Link>
      </div>

      <div ref={navRef} className="relative flex-1 overflow-y-auto overflow-x-hidden min-h-0 px-3 pb-4 pt-2">
        {pill && (
          <span
            aria-hidden="true"
            className="absolute left-3 right-3 rounded-[10px] bg-gradient-to-b from-[#FFFBF4] to-[#F0E2CF] shadow-[0_8px_18px_-10px_rgba(0,0,0,0.7),inset_0_1px_0_#fff] transition-[transform,height] duration-component ease-out"
            style={{ top: 0, transform: `translateY(${pill.top}px)`, height: pill.height }}
          />
        )}
        {visibleSections.map((section, idx) => (
          <div key={section.title} className={idx > 0 ? 'mt-5' : ''}>
            {collapsed ? (
              idx > 0 && <div className="mx-auto mb-3 h-px w-6 bg-white/10" aria-hidden="true" />
            ) : (
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#BF9677]/80">{section.title}</p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      onClick={onNavigate}
                      title={collapsed ? item.name : undefined}
                      className={({ isActive }) =>
                        `relative z-[1] flex items-center gap-3 h-10 rounded-[10px] text-[14px] transition-colors duration-micro ${
                          collapsed ? 'justify-center' : 'px-3'
                        } ${
                          isActive
                            ? 'text-[#22160F] font-semibold'
                            : 'text-[#D9BEA7] hover:text-white hover:bg-white/[0.07]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon className={`w-[18px] h-[18px] flex-shrink-0 ${isActive ? 'text-[#5C3B26]' : ''}`} strokeWidth={1.9} />
                          {!collapsed && <span className="truncate">{item.name}</span>}
                          {collapsed && <span className="sr-only">{item.name}</span>}
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="hidden md:block flex-shrink-0 border-t border-white/10 p-3">
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          className={`w-full h-10 rounded-[10px] flex items-center gap-3 text-[13px] text-[#D9BEA7] hover:text-white hover:bg-white/[0.07] transition-colors duration-micro ${
            collapsed ? 'justify-center' : 'px-3'
          }`}
        >
          {collapsed ? <ChevronsRight className="w-[18px] h-[18px]" /> : <ChevronsLeft className="w-[18px] h-[18px]" />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
};

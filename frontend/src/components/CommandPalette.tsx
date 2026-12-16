import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, LayoutDashboard, Package, ArrowDownRight, Utensils, 
  Trash2, Calendar, TrendingUp, ShoppingCart, Clock, Award, 
  FileText, Settings, X, PlusCircle, ChevronRight, CornerDownLeft 
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { IngredientIcon } from './ui';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onQuickAction: (action: string) => void;
}

interface ItemResult {
  id: number;
  name: string;
  category: string;
  code: string;
  usable_stock: number;
  unit: string;
}

export const CommandPalette: React.FC<Props> = ({ isOpen, onClose, onQuickAction }) => {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<ItemResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch items when palette is opened
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      apiFetch<ItemResult[]>('/items')
        .then(setItems)
        .catch(() => {});
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const navItems = [
    { title: 'Dashboard', path: '/app/dashboard', icon: LayoutDashboard, category: 'Pages' },
    { title: 'Inventory Master', path: '/app/inventory', icon: Package, category: 'Pages' },
    { title: 'FEFO Issuing & Pick List', path: '/app/fefo', icon: ArrowDownRight, category: 'Pages' },
    { title: 'Meal Consumption Logger', path: '/app/consumption', icon: Utensils, category: 'Pages' },
    { title: 'Wastage Analytics & Logs', path: '/app/wastage', icon: Trash2, category: 'Pages' },
    { title: 'Weekly Menu Planner', path: '/app/menu', icon: Calendar, category: 'Pages' },
    { title: 'ML Demand Forecasting', path: '/app/forecasts', icon: TrendingUp, category: 'Pages' },
    { title: 'Reorders & Purchase Orders', path: '/app/reorders', icon: ShoppingCart, category: 'Pages' },
    { title: 'Expiry Kanban Board', path: '/app/expiry', icon: Clock, category: 'Pages' },
    { title: 'Evaluation Targets & SDG Impact', path: '/app/impact', icon: Award, category: 'Pages' },
    { title: 'Reports & Compliance Exports', path: '/app/reports', icon: FileText, category: 'Pages' },
    { title: 'Settings & Administration', path: '/app/settings', icon: Settings, category: 'Pages' },
  ];

  const quickActions = [
    { title: 'Receive Stock (Goods-In)', action: 'receive_stock', icon: PlusCircle, subtitle: 'Register incoming delivery batch' },
    { title: 'Issue Stock (FEFO)', action: 'fefo_issue', icon: ArrowDownRight, subtitle: 'Deduct earliest expiring lots' },
    { title: 'Log Food Wastage', action: 'log_wastage', icon: Trash2, subtitle: 'Record spoilage or trimming write-off' },
  ];

  const filteredNav = navItems.filter(i => 
    i.title.toLowerCase().includes(query.toLowerCase())
  );
  const filteredActions = quickActions.filter(i => 
    i.title.toLowerCase().includes(query.toLowerCase()) || 
    i.subtitle.toLowerCase().includes(query.toLowerCase())
  );
  const filteredItems = query.trim() ? items.filter(it => 
    it.name.toLowerCase().includes(query.toLowerCase()) || 
    (it.code && it.code.toLowerCase().includes(query.toLowerCase())) ||
    it.category.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 6) : [];

  // Combine all interactive options for keyboard navigation (memoized)
  const allOptions = useMemo(() => [
    ...filteredActions.map(a => ({ type: 'action' as const, ...a })),
    ...filteredNav.map(n => ({ type: 'nav' as const, ...n })),
    ...filteredItems.map(it => ({ type: 'item' as const, ...it })),
  ], [filteredActions, filteredNav, filteredItems]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % Math.max(1, allOptions.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + allOptions.length) % Math.max(1, allOptions.length));
      } else if (e.key === 'Enter' && allOptions[selectedIndex]) {
        e.preventDefault();
        const selected = allOptions[selectedIndex];
        if (selected.type === 'action') {
          onClose();
          onQuickAction(selected.action);
        } else if (selected.type === 'nav') {
          onClose();
          navigate(selected.path);
        } else if (selected.type === 'item') {
          onClose();
          navigate(`/app/inventory`);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, allOptions, onClose, navigate, onQuickAction]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/20 backdrop-blur-[2px] p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-xl bg-white border border-neutral-200/90 rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-neutral-100">
          <Search className="w-4 h-4 text-neutral-400" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a page, command, or ingredient... (Esc to exit)"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            className="w-full bg-transparent text-sm font-medium text-neutral-900 placeholder-neutral-400 focus:outline-none"
          />
          <button 
            onClick={onClose}
            className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results Container */}
        <div className="max-h-96 overflow-y-auto p-2.5 space-y-3.5">
          {/* Quick Actions */}
          {filteredActions.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-neutral-500 uppercase tracking-wider px-2.5 py-1">
                Quick Actions
              </div>
              <div className="space-y-0.5 mt-0.5">
                {filteredActions.map((action, idx) => {
                  const Icon = action.icon;
                  const isCurrent = allOptions[selectedIndex]?.type === 'action' && 
                    (allOptions[selectedIndex] as any).action === action.action;

                  return (
                    <button
                      key={action.action}
                      onClick={() => {
                        onClose();
                        onQuickAction(action.action);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-medium transition-colors cursor-pointer ${
                        isCurrent ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-accent-50 text-accent-700 border border-accent-100 flex items-center justify-center">
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div className="font-semibold text-neutral-900">{action.title}</div>
                          <div className="text-xs text-neutral-500">{action.subtitle}</div>
                        </div>
                      </div>
                      <CornerDownLeft className="w-3.5 h-3.5 text-neutral-400" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Searched Items */}
          {filteredItems.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-neutral-500 uppercase tracking-wider px-2.5 py-1">
                Ingredients & Inventory Catalog
              </div>
              <div className="space-y-0.5 mt-0.5">
                {filteredItems.map((item) => {
                  const isCurrent = allOptions[selectedIndex]?.type === 'item' && 
                    (allOptions[selectedIndex] as any).id === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onClose();
                        navigate('/app/inventory');
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-medium transition-colors cursor-pointer ${
                        isCurrent ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <IngredientIcon name={item.name} category={item.category} size="md" />
                        <div>
                          <div className="font-semibold text-neutral-900">{item.name}</div>
                          <div className="text-xs text-neutral-500 flex items-center gap-2">
                            <span className="font-mono text-neutral-400">{item.code || `ITM-${item.id}`}</span>
                            <span>•</span>
                            <span className="capitalize">{item.category}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-semibold text-neutral-900 tabular-nums">
                          {item.usable_stock} {item.unit}
                        </span>
                        <div className="text-xs text-neutral-400">Usable Stock</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Navigation Links */}
          {filteredNav.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-neutral-500 uppercase tracking-wider px-2.5 py-1">
                Pages & Workflows
              </div>
              <div className="space-y-0.5 mt-0.5">
                {filteredNav.map((item) => {
                  const Icon = item.icon;
                  const isCurrent = allOptions[selectedIndex]?.type === 'nav' && 
                    (allOptions[selectedIndex] as any).path === item.path;

                  return (
                    <button
                      key={item.path}
                      onClick={() => {
                        onClose();
                        navigate(item.path);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-medium transition-colors cursor-pointer ${
                        isCurrent ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-neutral-100 text-neutral-600 border border-neutral-200/60 flex items-center justify-center">
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span className="font-medium text-neutral-900">{item.title}</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {allOptions.length === 0 && (
            <div className="py-12 text-center text-xs text-neutral-400 font-medium">
              No matching pages, commands, or ingredients found.
            </div>
          )}
        </div>

        {/* Footer Hint Bar */}
        <div className="px-4 py-2 bg-neutral-50 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
          <div className="flex items-center gap-3">
            <span><kbd className="px-1.5 py-0.5 rounded bg-white border border-neutral-200 text-neutral-600 font-mono text-xs">↑↓</kbd> Navigate</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-white border border-neutral-200 text-neutral-600 font-mono text-xs">Enter</kbd> Select</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-white border border-neutral-200 text-neutral-600 font-mono text-xs">Esc</kbd> Exit</span>
          </div>
        </div>
      </div>
    </div>
  );
};

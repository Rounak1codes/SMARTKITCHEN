import React from 'react';

export interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  badge?: React.ReactNode;
  primaryAction?: React.ReactNode;
  secondaryActions?: React.ReactNode;
  filterSlot?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  breadcrumbs,
  badge,
  primaryAction,
  secondaryActions,
  filterSlot,
  className = '',
}) => {
  return (
    <div className={`relative overflow-hidden py-1 px-0.5 space-y-2.5 ${className}`}>
      {/* Soft concentric arcs at right edge (8% opacity, warm stroke) sitting directly on backdrop */}
      <svg
        className="absolute right-0 top-1/2 -translate-y-1/2 h-28 w-64 pointer-events-none opacity-[0.08] text-[#C26432]"
        viewBox="0 0 240 100"
        fill="none"
      >
        <circle cx="240" cy="50" r="30" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="240" cy="50" r="55" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="240" cy="50" r="80" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="240" cy="50" r="105" stroke="currentColor" strokeWidth="1.5" />
      </svg>

      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav className="flex items-center gap-1.5 text-xs text-[#8F837A] select-none relative z-10">
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <span className="text-[#C26432]/30">/</span>}
              {crumb.href ? (
                <a href={crumb.href} className="hover:text-[#1F1A17] transition-colors">
                  {crumb.label}
                </a>
              ) : (
                <span className="text-[#6B5F57] font-medium">{crumb.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-[30px] font-semibold tracking-[-0.02em] leading-tight text-[#1F1A17]">
              {title}
            </h1>
            {badge}
          </div>
          {description && (
            <p className="text-xs text-[#5F544D]">
              {description}
            </p>
          )}
        </div>

        {(primaryAction || secondaryActions || filterSlot) && (
          <div className="flex flex-wrap items-center gap-2.5">
            {filterSlot}
            {secondaryActions}
            {primaryAction}
          </div>
        )}
      </div>
    </div>
  );
};

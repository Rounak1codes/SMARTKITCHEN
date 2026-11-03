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
    <div className={`space-y-3 pb-5 border-b border-[#E8E8E4] ${className}`}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav className="flex items-center gap-1.5 text-xs text-[#8A92A0] select-none">
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <span className="text-[#D1D5DB]">/</span>}
              {crumb.href ? (
                <a href={crumb.href} className="hover:text-[#111827] transition-colors">
                  {crumb.label}
                </a>
              ) : (
                <span className="text-[#374151] font-medium">{crumb.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[#111827]">
              {title}
            </h1>
            {badge}
          </div>
          {description && (
            <p className="text-sm text-[#5B6472]">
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

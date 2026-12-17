import React, { useEffect } from 'react';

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
  useEffect(() => {
    document.title = `${title} · Forkcast`;
  }, [title]);

  return (
    <div className={`space-y-2 card-entrance ${className}`}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-cream-500">
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <span aria-hidden="true">/</span>}
              {crumb.href ? (
                <a href={crumb.href} className="hover:text-cream-900 transition-colors">
                  {crumb.label}
                </a>
              ) : (
                <span className="text-cream-700 font-medium">{crumb.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-[28px] sm:text-[32px] font-bold tracking-[-0.032em] leading-[1.08] text-cream-900">
              {title}
            </h1>
            {badge}
          </div>
          {description && <p className="mt-1.5 max-w-[70ch] text-[15px] leading-relaxed text-cream-600">{description}</p>}
        </div>

        {(primaryAction || secondaryActions || filterSlot) && (
          <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
            {filterSlot}
            {secondaryActions}
            {primaryAction}
          </div>
        )}
      </div>
    </div>
  );
};

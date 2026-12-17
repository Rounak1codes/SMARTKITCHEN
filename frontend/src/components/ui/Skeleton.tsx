import React from 'react';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '', ...props }) => (
  <div
    className={`animate-pulse rounded bg-[#DEE3DA] ${className}`}
    {...props}
  />
);

export const TableSkeleton: React.FC<{ rows?: number; columns?: number }> = ({ rows = 5, columns = 6 }) => (
  <div className="w-full space-y-2 p-5 bg-white rounded-xl border border-[#DEE3DA]">
    <div className="flex gap-4 pb-3 border-b border-[#EDF0EA]">
      {Array.from({ length: columns }).map((_, i) => (
        <Skeleton key={i} className="h-4 w-24" />
      ))}
    </div>
    {Array.from({ length: rows }).map((_, r) => (
      <div key={r} className="flex gap-4 py-3 border-b border-[#EDF0EA]/60">
        {Array.from({ length: columns }).map((_, c) => (
          <Skeleton key={c} className="h-4 flex-1" />
        ))}
      </div>
    ))}
  </div>
);

export const CardSkeleton: React.FC = () => (
  <div className="p-5 rounded-xl bg-white border border-[#DEE3DA] space-y-3">
    <Skeleton className="h-3.5 w-28" />
    <Skeleton className="h-8 w-36" />
    <Skeleton className="h-3.5 w-20" />
  </div>
);

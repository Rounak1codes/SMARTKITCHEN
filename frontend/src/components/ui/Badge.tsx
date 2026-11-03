import React from 'react';

export type StatusType = 'healthy' | 'warning' | 'critical' | 'neutral' | 'accent';

export interface StatusDotProps {
  status: StatusType;
  pulse?: boolean;
  className?: string;
}

export const StatusDot: React.FC<StatusDotProps> = ({ status, pulse = false, className = '' }) => {
  const dotColor = {
    healthy: 'bg-emerald-600',
    warning: 'bg-amber-600',
    critical: 'bg-red-600',
    neutral: 'bg-slate-400',
    accent: 'bg-accent-600',
  }[status];

  return (
    <span className={`relative inline-flex h-2 w-2 flex-shrink-0 items-center justify-center ${className}`}>
      {pulse && (
        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${dotColor}`} />
      )}
      <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${dotColor}`} />
    </span>
  );
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status?: StatusType;
  variant?: 'subtle' | 'outline' | 'dot';
  children: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  status = 'neutral',
  variant = 'subtle',
  children,
  className = '',
  ...props
}) => {
  const statusStyles = {
    healthy: {
      subtle: 'bg-[#F0FDF4] text-[#166534] border-[#DCFCE7]',
      outline: 'border-[#DCFCE7] text-[#166534]',
      dot: 'text-[#166534]',
    },
    warning: {
      subtle: 'bg-[#FFFBEB] text-[#92400E] border-[#FEF3C7]',
      outline: 'border-[#FEF3C7] text-[#92400E]',
      dot: 'text-[#92400E]',
    },
    critical: {
      subtle: 'bg-[#FEF2F2] text-[#991B1B] border-[#FEE2E2]',
      outline: 'border-[#FEE2E2] text-[#991B1B]',
      dot: 'text-[#991B1B]',
    },
    neutral: {
      subtle: 'bg-[#F9FAFB] text-[#4B5563] border-[#E5E7EB]',
      outline: 'border-[#E5E7EB] text-[#4B5563]',
      dot: 'text-[#4B5563]',
    },
    accent: {
      subtle: 'bg-[#F0F5FE] text-[#2448D8] border-[#E1EBFC]',
      outline: 'border-[#E1EBFC] text-[#2448D8]',
      dot: 'text-[#2448D8]',
    },
  }[status];

  if (variant === 'dot') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusStyles.dot} ${className}`}
        {...props}
      >
        <StatusDot status={status} />
        {children}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium border select-none ${
        variant === 'outline' ? statusStyles.outline : statusStyles.subtle
      } ${className}`}
      {...props}
    >
      <StatusDot status={status} />
      {children}
    </span>
  );
};

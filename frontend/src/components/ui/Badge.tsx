import React from 'react';

export type StatusType = 'healthy' | 'warning' | 'critical' | 'neutral' | 'accent';

export interface StatusDotProps {
  status: StatusType;
  pulse?: boolean;
  className?: string;
}

export const StatusDot: React.FC<StatusDotProps> = ({ status, pulse = false, className = '' }) => {
  const dotColor = {
    healthy: 'bg-[#15803D]',
    warning: 'bg-[#B45309]',
    critical: 'bg-[#B91C1C]',
    neutral: 'bg-[#8F837A]',
    accent: 'bg-[#5C3A28]',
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
      subtle: 'bg-white/75 text-[#15803D] border-[#15803D]/35 shadow-xs',
      outline: 'border-[#15803D]/40 text-[#15803D]',
      dot: 'text-[#15803D]',
    },
    warning: {
      subtle: 'bg-white/75 text-[#B45309] border-[#B45309]/35 shadow-xs',
      outline: 'border-[#B45309]/40 text-[#B45309]',
      dot: 'text-[#B45309]',
    },
    critical: {
      subtle: 'bg-white/75 text-[#B91C1C] border-[#B91C1C]/35 shadow-xs',
      outline: 'border-[#B91C1C]/40 text-[#B91C1C]',
      dot: 'text-[#B91C1C]',
    },
    neutral: {
      subtle: 'bg-white/75 text-[#6B5F57] border-[#6B5F57]/30 shadow-xs',
      outline: 'border-[#6B5F57]/35 text-[#6B5F57]',
      dot: 'text-[#6B5F57]',
    },
    accent: {
      subtle: 'bg-white/75 text-[#5C3A28] border-[#5C3A28]/35 shadow-xs',
      outline: 'border-[#5C3A28]/40 text-[#5C3A28]',
      dot: 'text-[#5C3A28]',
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

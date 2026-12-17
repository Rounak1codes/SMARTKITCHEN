import React from 'react';

export type StatusType = 'healthy' | 'warning' | 'critical' | 'neutral' | 'accent';

export interface StatusDotProps {
  status: StatusType;
  pulse?: boolean;
  className?: string;
}

export const StatusDot: React.FC<StatusDotProps> = ({ status, pulse = false, className = '' }) => {
  const dotColor = {
    healthy: 'bg-[#2E7329]',
    warning: 'bg-[#7E530C]',
    critical: 'bg-[#C13D20]',
    neutral: 'bg-[#646F66]',
    accent: 'bg-[#1F5A40]',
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
      subtle: 'bg-white/75 text-[#2E7329] border-[#2E7329]/35 shadow-xs',
      outline: 'border-[#2E7329]/40 text-[#2E7329]',
      dot: 'text-[#2E7329]',
    },
    warning: {
      subtle: 'bg-white/75 text-[#7E530C] border-[#7E530C]/35 shadow-xs',
      outline: 'border-[#7E530C]/40 text-[#7E530C]',
      dot: 'text-[#7E530C]',
    },
    critical: {
      subtle: 'bg-white/75 text-[#C13D20] border-[#C13D20]/35 shadow-xs',
      outline: 'border-[#C13D20]/40 text-[#C13D20]',
      dot: 'text-[#C13D20]',
    },
    neutral: {
      subtle: 'bg-white/75 text-[#515B52] border-[#515B52]/30 shadow-xs',
      outline: 'border-[#515B52]/35 text-[#515B52]',
      dot: 'text-[#515B52]',
    },
    accent: {
      subtle: 'bg-white/75 text-[#1F5A40] border-[#1F5A40]/35 shadow-xs',
      outline: 'border-[#1F5A40]/40 text-[#1F5A40]',
      dot: 'text-[#1F5A40]',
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

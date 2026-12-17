import React from 'react';

export type StatusType = 'healthy' | 'warning' | 'critical' | 'neutral' | 'accent';

export interface StatusDotProps {
  status: StatusType;
  pulse?: boolean;
  className?: string;
}

export const StatusDot: React.FC<StatusDotProps> = ({ status, pulse = false, className = '' }) => {
  const dotColor = {
    healthy: 'bg-[#5C3B26]',
    warning: 'bg-[#7E530C]',
    critical: 'bg-[#C13D20]',
    neutral: 'bg-[#74644F]',
    accent: 'bg-[#5C3B26]',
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
  // Tinted fills (biscuit / turmeric / coral) so status reads by colour at a glance;
  // text colours are the dark end of each hue and pass 4.5:1 on their fill.
  const statusStyles = {
    healthy: {
      subtle: 'bg-[#F1E4D6] text-[#4A2F1E] border-[#DCC3A9]',
      outline: 'border-[#5C3B26]/40 text-[#5C3B26]',
      dot: 'text-[#5C3B26]',
    },
    warning: {
      subtle: 'bg-[#FBEDC8] text-[#6B470B] border-[#F0D58F]',
      outline: 'border-[#7E530C]/40 text-[#7E530C]',
      dot: 'text-[#7E530C]',
    },
    critical: {
      subtle: 'bg-[#FFE6DE] text-[#8E2C17] border-[#FBC3B2]',
      outline: 'border-[#C13D20]/40 text-[#C13D20]',
      dot: 'text-[#C13D20]',
    },
    neutral: {
      subtle: 'bg-[#F5EDE0] text-[#463B2F] border-[#E6D9C5]',
      outline: 'border-[#5E5040]/35 text-[#5E5040]',
      dot: 'text-[#5E5040]',
    },
    accent: {
      subtle: 'bg-[#5C3B26] text-[#FBF5EA] border-[#4A2F1E]',
      outline: 'border-[#5C3B26]/40 text-[#5C3B26]',
      dot: 'text-[#5C3B26]',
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
      className={`inline-flex items-center gap-1.5 px-2.5 py-[3px] rounded-full text-xs font-semibold border whitespace-nowrap select-none ${
        variant === 'outline' ? statusStyles.outline : statusStyles.subtle
      } ${className}`}
      {...props}
    >
      <StatusDot status={status} className={status === 'accent' && variant !== 'outline' ? '[&>span]:!bg-[#F16C4B]' : ''} />
      {children}
    </span>
  );
};

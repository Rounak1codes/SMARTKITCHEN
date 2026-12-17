import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { useCountUp } from '../../hooks/useCountUp';
import { StatusDot } from './Badge';

export interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  delta?: {
    value: string | number;
    trend?: 'up' | 'down' | 'neutral';
    label?: string;
    invertColor?: boolean;
  };
  secondaryText?: string;
  statusDot?: 'healthy' | 'warning' | 'critical' | 'neutral';
  icon?: React.ReactNode;
  /** Accepted for compatibility; no longer drawn. */
  ghostIcon?: React.ReactNode;
  className?: string;
  animateValue?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  unit,
  delta,
  secondaryText,
  statusDot,
  icon,
  className = '',
  animateValue = true,
}) => {
  const animatedValue = useCountUp(animateValue ? value : null, 600);
  const displayValue = animateValue ? animatedValue : value;

  // Words (e.g. a model name) get a smaller size so they wrap instead of clipping
  const isWordy = typeof value === 'string' && /[a-z]{4,}/i.test(value) && value.length > 8;

  const good = delta?.invertColor ? delta?.trend === 'down' : delta?.trend === 'up';
  const bad = delta?.invertColor ? delta?.trend === 'up' : delta?.trend === 'down';
  const deltaColor = good ? 'text-cocoa-700' : bad ? 'text-coral-700' : 'text-cream-600';

  return (
    <div data-tone={statusDot} className={`stat-card flex flex-col justify-between h-full min-h-[128px] ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-cream-600">{label}</span>
        <span className="flex items-center gap-1.5 flex-shrink-0">
          {icon && (
            <span className="w-7 h-7 rounded-lg bg-gradient-to-b from-[#6E4A33] to-[#4F321F] text-[#FBF5EA] grid place-items-center shadow-[inset_0_1px_0_rgba(255,241,222,0.18)] [&>svg]:w-3.5 [&>svg]:h-3.5">
              {icon}
            </span>
          )}
          {statusDot && <StatusDot status={statusDot} />}
        </span>
      </div>

      <div className="flex items-baseline gap-1.5 my-2 min-w-0">
        <span
          className={`font-display font-bold text-cream-900 tabular-nums ${
            isWordy
              ? 'text-[23px] leading-tight tracking-[-0.025em] break-words'
              : 'text-[36px] leading-none tracking-[-0.04em] whitespace-nowrap'
          }`}
        >
          {displayValue}
        </span>
        {unit && <span className="text-[13px] text-cream-500 whitespace-nowrap">{unit}</span>}
      </div>

      <div className="flex items-center gap-1.5 flex-wrap text-[12.5px] text-cream-600 min-h-[18px]">
        {delta && (
          <span className={`inline-flex items-center gap-0.5 font-semibold tabular-nums ${deltaColor}`}>
            {delta.trend === 'up' ? <TrendingUp className="w-3.5 h-3.5" /> : delta.trend === 'down' ? <TrendingDown className="w-3.5 h-3.5" /> : null}
            {delta.value}
          </span>
        )}
        {secondaryText && <span className="leading-snug">{secondaryText}</span>}
      </div>
    </div>
  );
};

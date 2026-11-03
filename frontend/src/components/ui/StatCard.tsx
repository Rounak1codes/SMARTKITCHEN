import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { useCountUp } from '../../hooks/useCountUp';

export interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  delta?: {
    value: string | number;
    trend?: 'up' | 'down' | 'neutral';
    label?: string;
  };
  secondaryText?: string;
  statusDot?: 'healthy' | 'warning' | 'critical' | 'neutral';
  icon?: React.ReactNode;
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
  const animatedValue = useCountUp(animateValue ? value : null, 450);
  const displayValue = animateValue ? animatedValue : value;

  return (
    <div className={`p-5 rounded-xl bg-white border border-[#E8E8E4] shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between h-full min-h-[120px] transition-all hover:border-[#D1D5DB] active:scale-[0.99] ${className}`}>
      {/* Header row: Label + optional icon / status dot */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#5B6472] tracking-tight">
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          {icon && (
            <div className="w-6 h-6 rounded-md bg-[#F3F4F6] text-[#4B5563] flex items-center justify-center">
              {icon}
            </div>
          )}
          {statusDot && (
            <span
              className={`w-2 h-2 rounded-full ${
                statusDot === 'healthy'
                  ? 'bg-emerald-500 ring-2 ring-emerald-100'
                  : statusDot === 'warning'
                  ? 'bg-amber-500 ring-2 ring-amber-100'
                  : statusDot === 'critical'
                  ? 'bg-red-500 ring-2 ring-red-100'
                  : 'bg-slate-400'
              }`}
            />
          )}
        </div>
      </div>

      {/* Primary Value: 28-30px semi-bold tabular-nums */}
      <div className="flex items-baseline gap-1.5 my-1.5">
        <span className="text-[28px] leading-tight font-semibold tracking-tight text-[#111827] tabular-nums">
          {displayValue}
        </span>
        {unit && (
          <span className="text-xs font-medium text-[#5B6472]">
            {unit}
          </span>
        )}
      </div>

      {/* Helper Line / Delta */}
      <div className="flex items-center gap-1.5 text-xs text-[#5B6472] min-h-[18px]">
        {delta && (
          <span
            className={`inline-flex items-center gap-0.5 font-medium tabular-nums ${
              delta.trend === 'up'
                ? 'text-emerald-700'
                : delta.trend === 'down'
                ? 'text-rose-700'
                : 'text-[#5B6472]'
            }`}
          >
            {delta.trend === 'up' ? (
              <TrendingUp className="w-3.5 h-3.5" />
            ) : delta.trend === 'down' ? (
              <TrendingDown className="w-3.5 h-3.5" />
            ) : null}
            {delta.value}
          </span>
        )}
        {secondaryText && (
          <span className="truncate text-[#5B6472]">
            {secondaryText}
          </span>
        )}
      </div>
    </div>
  );
};

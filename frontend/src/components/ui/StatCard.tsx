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
    invertColor?: boolean;
  };
  secondaryText?: string;
  statusDot?: 'healthy' | 'warning' | 'critical' | 'neutral';
  icon?: React.ReactNode;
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
  ghostIcon,
  className = '',
  animateValue = true,
}) => {
  const animatedValue = useCountUp(animateValue ? value : null, 450);
  const displayValue = animateValue ? animatedValue : value;

  // Compute effective sentiment: when invertColor is true (e.g. wastage), decrease is healthy/green, increase is critical/red
  const isHealthy = React.useMemo(() => {
    if (statusDot === 'healthy') return true;
    if (delta?.invertColor) {
      return delta.trend === 'down';
    }
    return delta?.trend === 'up';
  }, [statusDot, delta]);

  const isCritical = React.useMemo(() => {
    if (statusDot === 'critical') return true;
    if (delta?.invertColor) {
      return delta.trend === 'up';
    }
    return delta?.trend === 'down';
  }, [statusDot, delta]);

  // Corner glow at 12-14% opacity in status color
  const glowBg = React.useMemo(() => {
    if (isHealthy) return 'rgba(21, 128, 61, 0.13)'; // emerald
    if (statusDot === 'warning') return 'rgba(180, 83, 9, 0.13)'; // amber
    if (isCritical) return 'rgba(185, 28, 28, 0.13)'; // red
    return 'rgba(255, 150, 100, 0.14)'; // warm peach/terracotta
  }, [isHealthy, isCritical, statusDot]);

  const sparklineStroke = React.useMemo(() => {
    if (isHealthy) return '#15803D';
    if (statusDot === 'warning') return '#B45309';
    if (isCritical) return '#B91C1C';
    return '#5C3A28';
  }, [isHealthy, isCritical, statusDot]);

  const deltaTextColor = React.useMemo(() => {
    if (isHealthy) return 'text-[#15803D]';
    if (isCritical) return 'text-[#B91C1C]';
    return 'text-[#5F544D]';
  }, [isHealthy, isCritical]);

  return (
    <div className={`p-4 sm:p-5 rounded-2xl stat-card backdrop-blur-[18px] saturate-[140%] relative overflow-hidden flex flex-col justify-between h-full min-h-[132px] transition-all duration-150 ${className}`}>
      {/* Corner glow (12-14% opacity in status color) */}
      <div 
        className="absolute -top-7 -right-7 w-24 h-24 rounded-full blur-xl pointer-events-none transition-colors"
        style={{ backgroundColor: glowBg }}
      />

      {/* Ghost metric icon at 5% opacity in bottom-right corner */}
      {ghostIcon && (
        <div className="absolute -bottom-2 -right-2 text-[#1F1A17] opacity-[0.05] pointer-events-none select-none">
          {ghostIcon}
        </div>
      )}

      {/* Header row: Card label 13px/500 + optional icon / status dot */}
      <div className="flex items-center justify-between gap-2 relative z-10">
        <span className="text-[13px] font-medium text-[#5F544D] tracking-tight">
          {label}
        </span>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {icon && (
            <div className="w-6 h-6 rounded-lg bg-white/80 border border-slate-200/50 text-[#5F544D] flex items-center justify-center shadow-xs">
              {icon}
            </div>
          )}
          {statusDot && (
            <span
              className={`w-2 h-2 rounded-full ${
                statusDot === 'healthy'
                  ? 'bg-[#15803D] ring-2 ring-emerald-100'
                  : statusDot === 'warning'
                  ? 'bg-[#B45309] ring-2 ring-amber-100'
                  : statusDot === 'critical'
                  ? 'bg-[#B91C1C] ring-2 ring-rose-100'
                  : 'bg-stone-400'
              }`}
            />
          )}
        </div>
      </div>

      {/* Primary KPI Value: 34px / 600 / -0.02em / line-height 1.2 in Inter (tabular-nums) */}
      <div className="flex items-baseline gap-1.5 my-2 relative z-10">
        <span className="font-sans text-[34px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#1F1A17] tabular-nums whitespace-nowrap">
          {displayValue}
        </span>
        {unit && (
          <span className="font-sans text-[12px] font-normal text-[#5F544D] tabular-nums whitespace-nowrap">
            {unit}
          </span>
        )}
      </div>

      {/* Helper Line / Delta + Subtle Status Sparkline */}
      <div className="flex items-center justify-between gap-1 text-[12px] text-[#5F544D] min-h-[18px] relative z-10">
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          {delta && (
            <span
              className={`inline-flex items-center gap-0.5 font-semibold tabular-nums flex-shrink-0 text-[12px] ${deltaTextColor}`}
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
            <span className="text-[#5F544D] text-[12px] leading-tight break-words font-normal">
              {secondaryText}
            </span>
          )}
        </div>

        {/* Small subtle sparkline in card status color on bottom right */}
        <svg className="w-8 h-3.5 opacity-60 flex-shrink-0 ml-1" viewBox="0 0 32 14" fill="none">
          <path
            d={
              isCritical
                ? "M2 3 L11 7 L21 6 L30 11"
                : isHealthy
                ? "M2 11 L11 6 L21 7 L30 3"
                : "M2 9 L11 5 L21 8 L30 4"
            }
            stroke={sparklineStroke}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
};

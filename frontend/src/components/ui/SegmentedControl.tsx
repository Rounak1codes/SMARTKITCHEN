import React from 'react';

export interface SegmentOption<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

export interface SegmentedControlProps<T extends string = string> {
  options: (SegmentOption<T> | T)[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  className?: string;
}

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  size = 'md',
  className = '',
}: SegmentedControlProps<T>) {
  const heightClass = size === 'sm' ? 'h-8 text-xs' : 'h-9 text-xs';

  return (
    <div className={`inline-flex items-center p-1 rounded-xl bg-white/50 backdrop-blur-sm border border-[var(--glass-stroke)] ${heightClass} ${className}`}>
      {options.map((opt) => {
        const optValue = typeof opt === 'string' ? opt : opt.value;
        const optLabel = typeof opt === 'string' ? opt : opt.label;
        const optCount = typeof opt === 'string' ? undefined : opt.count;
        const isSelected = value === optValue;

        return (
          <button
            key={optValue}
            type="button"
            onClick={() => onChange(optValue)}
            className={`h-full px-3 rounded-lg font-medium transition-all flex items-center gap-1.5 whitespace-nowrap select-none cursor-pointer ${
              isSelected
                ? 'bg-white text-[#5C3A28] shadow-xs font-semibold ring-1 ring-[#5C3A28]/20'
                : 'text-[#6B5F57] hover:text-[#1F1A17] hover:bg-white/40'
            }`}
          >
            <span>{optLabel}</span>
            {optCount !== undefined && (
              <span className={`text-xs px-1.5 py-0.2 rounded-full tabular-nums ${
                isSelected ? 'bg-[#F0E3DA] text-[#5C3A28]' : 'text-[#8F837A]'
              }`}>
                {optCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

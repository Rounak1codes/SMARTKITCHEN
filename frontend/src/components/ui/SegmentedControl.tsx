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
    <div className={`inline-flex max-w-full overflow-x-auto items-center p-1 rounded-xl bg-white/50 border border-[var(--glass-stroke)] ${heightClass} ${className}`}>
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
                ? 'bg-white text-[#5C3B26] shadow-xs font-semibold ring-1 ring-[#5C3B26]/20'
                : 'text-[#5E5040] hover:text-[#221A13] hover:bg-white/40'
            }`}
          >
            <span>{optLabel}</span>
            {optCount !== undefined && (
              <span className={`text-xs px-1.5 py-0.2 rounded-full tabular-nums ${
                isSelected ? 'bg-[#ECDDD0] text-[#5C3B26]' : 'text-[#74644F]'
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

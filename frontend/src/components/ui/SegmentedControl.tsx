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
    <div className={`inline-flex items-center p-1 rounded-md bg-[#F3F4F6] border border-[#E5E7EB] ${heightClass} ${className}`}>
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
            className={`h-full px-3 rounded font-medium transition-all flex items-center gap-1.5 whitespace-nowrap select-none cursor-pointer ${
              isSelected
                ? 'bg-white text-[#111827] shadow-[0_1px_2px_rgba(16,24,40,0.06)] font-semibold'
                : 'text-[#5B6472] hover:text-[#111827] hover:bg-black/[0.02]'
            }`}
          >
            <span>{optLabel}</span>
            {optCount !== undefined && (
              <span className={`text-xs px-1.5 py-0.2 rounded-full tabular-nums ${
                isSelected ? 'bg-[#F3F4F6] text-[#374151]' : 'text-[#8A92A0]'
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

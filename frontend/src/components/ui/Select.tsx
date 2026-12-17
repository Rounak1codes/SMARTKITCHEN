import React from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(({
  label,
  error,
  hint,
  className = '',
  containerClassName = '',
  children,
  id,
  ...props
}, ref) => {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className={`space-y-1.5 ${containerClassName || 'w-full'}`}>
      {label && (
        <label htmlFor={selectId} className="block text-xs font-medium text-[#463B2F]">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          ref={ref}
          className={`w-full h-9 rounded-md border text-xs bg-white text-[#221A13] pr-8 pl-3 appearance-none transition-all focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-500 disabled:opacity-50 cursor-pointer ${
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
              : 'border-[#EADFCD] hover:border-[#D6C6AE]'
          } ${className}`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="w-4 h-4 text-cream-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>
      {error ? (
        <p className="text-[12px] text-red-600 font-medium">{error}</p>
      ) : hint ? (
        <p className="text-[12px] text-[#74644F]">{hint}</p>
      ) : null}
    </div>
  );
});

Select.displayName = 'Select';

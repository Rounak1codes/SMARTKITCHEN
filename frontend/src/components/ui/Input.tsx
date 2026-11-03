import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
  actionRight?: React.ReactNode;
  containerClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({
  label,
  error,
  hint,
  icon,
  actionRight,
  className = '',
  containerClassName = '',
  id,
  ...props
}, ref) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className={`space-y-1.5 ${containerClassName || 'w-full'}`}>
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-[#374151]">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <div className="absolute left-3 flex items-center pointer-events-none text-[#9CA3AF]">
            {icon}
          </div>
        )}
        <input
          id={inputId}
          ref={ref}
          className={`w-full h-9 rounded-md border text-xs bg-white text-[#111827] placeholder-[#9CA3AF] transition-all focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-500 disabled:opacity-50 disabled:bg-[#F9FAFB] ${
            icon ? 'pl-9' : 'pl-3'
          } ${actionRight ? 'pr-9' : 'pr-3'} ${
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
              : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
          } ${className}`}
          {...props}
        />
        {actionRight && (
          <div className="absolute right-3 flex items-center">
            {actionRight}
          </div>
        )}
      </div>
      {error ? (
        <p className="text-[12px] text-red-600 font-medium">{error}</p>
      ) : hint ? (
        <p className="text-[12px] text-[#6B7280]">{hint}</p>
      ) : null}
    </div>
  );
});

Input.displayName = 'Input';

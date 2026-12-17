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
        <label htmlFor={inputId} className="block text-xs font-medium text-[#463B2F]">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <div className="absolute left-3 flex items-center pointer-events-none text-cream-500">
            {icon}
          </div>
        )}
        <input
          id={inputId}
          ref={ref}
          className={`w-full h-9 rounded-md border text-xs bg-white text-[#221A13] placeholder-[#AD9A80] transition-all focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-500 disabled:opacity-50 disabled:bg-[#FCF8F1] ${
            icon ? 'pl-9' : 'pl-3'
          } ${actionRight ? 'pr-9' : 'pr-3'} ${
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
              : 'border-[#EADFCD] hover:border-[#D6C6AE]'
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
        <p className="text-[12px] text-[#74644F]">{hint}</p>
      ) : null}
    </div>
  );
});

Input.displayName = 'Input';

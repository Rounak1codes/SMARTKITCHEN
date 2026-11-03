import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({
  children,
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  className = '',
  disabled,
  ...props
}, ref) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-md transition-all duration-150 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/25 focus-visible:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.99] cursor-pointer';

  const sizeStyles = {
    sm: 'h-8 px-2.5 text-xs gap-1.5',
    md: 'h-9 px-3.5 text-xs gap-2',
    lg: 'h-10 px-4 text-sm gap-2',
  }[size];

  const variantStyles = {
    primary: 'bg-accent-500 hover:bg-accent-600 active:bg-accent-700 text-white shadow-xs',
    secondary: 'bg-white hover:bg-[#F9FAFB] active:bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB] shadow-[0_1px_2px_rgba(16,24,40,0.04)]',
    ghost: 'hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#111827]',
    destructive: 'bg-red-600 hover:bg-red-700 active:bg-red-800 text-white shadow-xs',
    outline: 'border border-[#E5E7EB] hover:bg-[#F9FAFB] text-[#374151]',
  }[variant];

  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={`${baseStyles} ${sizeStyles} ${variantStyles} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : icon ? (
        <span className="flex-shrink-0">{icon}</span>
      ) : null}
      {children}
    </button>
  );
});

Button.displayName = 'Button';

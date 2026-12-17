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
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-xl transition-all duration-150 select-none focus:outline-none focus-visible:ring-3 focus-visible:ring-[#5C3B26]/28 focus-visible:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.99] cursor-pointer';

  const sizeStyles = {
    sm: 'h-8 px-2.5 text-xs gap-1.5',
    md: 'h-9 px-3.5 text-xs gap-2',
    lg: 'h-10 px-4 text-sm gap-2',
  }[size];

  const variantStyles = {
    primary: 'bg-gradient-to-b from-[#7A5137] to-[#5C3B26] text-white border border-[#4A2F1E] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_8px_rgba(56,35,23,0.30)] hover:from-[#4A2F1E] hover:to-[#4A2F1E] active:bg-[#382317] active:from-[#382317] active:to-[#382317]',
    secondary: 'bg-white/70 border border-[var(--glass-stroke)] border-t-white/90 text-[#221A13] hover:bg-white/90 hover:border-[rgba(92,59,38,0.20)] shadow-xs',
    ghost: 'hover:bg-white/60 text-[#5E5040] hover:text-[#221A13]',
    destructive: 'bg-gradient-to-b from-red-500 to-red-600 text-white border border-red-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_8px_rgba(220,38,38,0.25)] hover:from-red-600 hover:to-red-700',
    outline: 'bg-white/60 border border-[var(--glass-stroke)] border-t-white/80 hover:bg-white/90 text-[#221A13]',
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

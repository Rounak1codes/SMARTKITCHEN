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
    primary: 'bg-gradient-to-b from-[#6E4A33] via-[#5C3B26] to-[#4F321F] text-[#FBF5EA] border border-[#382317] shadow-[inset_0_1px_0_rgba(255,241,222,0.18),0_6px_14px_-8px_rgba(38,24,16,0.6),0_1px_2px_rgba(38,24,16,0.25)] hover:from-[#5F3E2A] hover:via-[#4A2F1E] hover:to-[#4A2F1E] active:from-[#382317] active:via-[#382317] active:to-[#382317]',
    secondary: 'bg-gradient-to-b from-white to-[#FCF8F1] border border-[#D6C6AE] text-[#221A13] hover:from-[#F7F0EA] hover:to-[#F7F0EA] hover:border-[#BF9677] hover:text-[#382317] shadow-[0_1px_2px_rgba(34,22,15,0.06),inset_0_1px_0_#fff]',
    ghost: 'hover:bg-[rgba(34,26,19,0.06)] text-[#5E5040] hover:text-[#221A13]',
    destructive: 'bg-gradient-to-b from-[#D2492A] to-[#B0381D] text-white border border-[#8E2C17] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_6px_14px_-8px_rgba(142,44,23,0.6)] hover:from-[#B0381D] hover:to-[#9C311A]',
    outline: 'bg-white/70 border border-[#D6C6AE] hover:bg-white hover:border-[#BF9677] text-[#221A13]',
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

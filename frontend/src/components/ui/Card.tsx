import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  subtle?: boolean;
  strong?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(({
  subtle = false,
  strong = false,
  className = '',
  children,
  ...props
}, ref) => {
  const cardStyle = strong 
    ? 'glass-card-strong' 
    : subtle 
    ? 'glass-card-subtle' 
    : 'glass-card';

  return (
    <div
      ref={ref}
      className={`rounded-2xl backdrop-blur-[18px] saturate-[140%] transition-all duration-150 ${cardStyle} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
});

Card.displayName = 'Card';

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', children, ...props }) => (
  <div className={`px-5 py-4 flex items-center justify-between gap-3 border-b border-slate-200/60 ${className}`} {...props}>
    {children}
  </div>
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({ className = '', children, ...props }) => (
  <h3 className={`text-sm font-semibold text-[#0F172A] tracking-tight ${className}`} {...props}>
    {children}
  </h3>
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({ className = '', children, ...props }) => (
  <p className={`text-xs text-[#64748B] ${className}`} {...props}>
    {children}
  </p>
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', children, ...props }) => (
  <div className={`p-5 ${className}`} {...props}>
    {children}
  </div>
);

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', children, ...props }) => (
  <div className={`px-5 py-3.5 border-t border-slate-200/60 flex items-center justify-between text-xs text-[#64748B] ${className}`} {...props}>
    {children}
  </div>
);

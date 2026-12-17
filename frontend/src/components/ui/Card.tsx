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
      className={`rounded-2xl ${cardStyle} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
});

Card.displayName = 'Card';

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', children, ...props }) => (
  <div className={`px-5 py-4 flex items-center justify-between gap-3 border-b border-cream-200 bg-gradient-to-b from-[#FFFDF9] to-transparent rounded-t-[inherit] ${className}`} {...props}>
    {children}
  </div>
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({ className = '', children, ...props }) => (
  <h3 className={`font-display text-[16.5px] font-bold text-cream-900 tracking-[-0.022em] leading-tight ${className}`} {...props}>
    {children}
  </h3>
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({ className = '', children, ...props }) => (
  <p className={`text-[13px] text-cream-600 mt-0.5 ${className}`} {...props}>
    {children}
  </p>
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', children, ...props }) => (
  <div className={`p-5 ${className}`} {...props}>
    {children}
  </div>
);

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', children, ...props }) => (
  <div className={`px-5 py-3.5 border-t border-cream-200 flex items-center justify-between text-xs text-[#74644F] ${className}`} {...props}>
    {children}
  </div>
);

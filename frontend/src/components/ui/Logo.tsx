import React from 'react';

interface LogoMarkProps {
  size?: number;
  variant?: 'default' | 'dark' | 'mono';
  className?: string;
  /** Rise the tines in like a forecast drawing itself (respects reduced motion via CSS). */
  animated?: boolean;
}

/**
 * Forkcast mark: a fork whose three tines rise like forecast bars, the
 * tallest one in coral. Master asset: frontend/assets/brand/logo.svg.
 */
export const ForkcastLogoMark: React.FC<LogoMarkProps> = ({
  size = 32,
  variant = 'default',
  className = '',
  animated = false,
}) => {
  const isMono = variant === 'mono';
  const isDark = variant === 'dark';
  const tile = isMono ? 'currentColor' : isDark ? '#F4F6EF' : '#1F5A40';
  const fork = isMono ? '#FFFFFF' : isDark ? '#1F5A40' : '#F4F6EF';
  const peak = isMono ? '#FFFFFF' : '#F16C4B';
  const tine = (delay: number): React.CSSProperties | undefined =>
    animated
      ? {
          transformBox: 'fill-box',
          transformOrigin: 'bottom',
          animation: `fc-grow-y 700ms cubic-bezier(0.16,1,0.3,1) ${delay}ms both`,
        }
      : undefined;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label="Forkcast"
      className={`flex-shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <rect width="64" height="64" rx="15" fill={tile} />
      <rect x="18.25" y="19" width="5" height="14" rx="2.5" fill={fork} style={tine(0)} />
      <rect x="25.75" y="15.5" width="5" height="17.5" rx="2.5" fill={fork} style={tine(70)} />
      <rect x="33.25" y="12" width="5" height="21" rx="2.5" fill={fork} style={tine(140)} />
      <rect x="40.75" y="8.5" width="5" height="24.5" rx="2.5" fill={peak} style={tine(210)} />
      <path
        d="M18.25 30h27.5v2.5a8.5 8.5 0 0 1-8.5 8.5H34.5v12.5a2.5 2.5 0 0 1-5 0V41h-2.75a8.5 8.5 0 0 1-8.5-8.5z"
        fill={fork}
      />
    </svg>
  );
};

interface LogoProps {
  markSize?: number;
  variant?: 'default' | 'dark' | 'mono';
  wordmarkClassName?: string;
  className?: string;
  animated?: boolean;
}

export const ForkcastLogo: React.FC<LogoProps> = ({
  markSize = 32,
  variant = 'default',
  wordmarkClassName = 'text-[19px]',
  className = '',
  animated = false,
}) => {
  const color = variant === 'mono' ? 'currentColor' : variant === 'dark' ? '#F4F6EF' : '#123A2A';
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <ForkcastLogoMark size={markSize} variant={variant} animated={animated} />
      <span
        className={`font-display font-bold leading-none whitespace-nowrap ${wordmarkClassName}`}
        style={{ color, letterSpacing: '-0.035em' }}
      >
        Forkcast
      </span>
    </span>
  );
};

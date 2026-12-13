import React from 'react';

interface LogoMarkProps {
  size?: number;
  variant?: 'default' | 'dark' | 'mono';
  className?: string;
}

/**
 * Single shared KitchenIQ brand mark (110x110 cooking pot with lid, handles, and amber steam).
 * Matches master asset frontend/assets/brand/logo.svg.
 */
export const KitchenIQLogoMark: React.FC<LogoMarkProps> = ({
  size = 32,
  variant = 'default',
  className = '',
}) => {
  const isMono = variant === 'mono';
  const isDark = variant === 'dark';

  const bgFill = isMono ? 'currentColor' : isDark ? '#8b5938' : '#7c4d2e';
  const potFill = isMono ? '#ffffff' : '#fbf3e8';
  const steamStroke = isMono ? '#ffffff' : '#f5af65';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 110 110"
      width={size}
      height={size}
      role="img"
      aria-label="KitchenIQ"
      className={`kiq-logo flex-shrink-0 ${className}`}
      style={{ width: `${size}px`, height: `${size}px`, minWidth: '16px', minHeight: '16px' }}
    >
      <rect width="110" height="110" rx="26" fill={bgFill} />
      {isDark && (
        <rect
          x="1"
          y="1"
          width="108"
          height="108"
          rx="25"
          fill="none"
          stroke="#fbf3e8"
          strokeOpacity="0.38"
          strokeWidth="2"
        />
      )}
      <path d="M30 60H80V72Q80 84 68 84H42Q30 84 30 72Z" fill={potFill} />
      <rect x="27" y="54" width="56" height="8" rx="4" fill={potFill} />
      <rect x="19" y="62" width="9" height="5" rx="2.5" fill={potFill} />
      <rect x="82" y="62" width="9" height="5" rx="2.5" fill={potFill} />
      <path
        d="M43 46Q39 40 43 34Q47 28 43 22M55 46Q51 40 55 34Q59 28 55 22M67 46Q63 40 67 34Q71 28 67 22"
        fill="none"
        stroke={steamStroke}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
};

interface LogoProps {
  markSize?: number;
  variant?: 'default' | 'dark' | 'mono';
  wordmarkClassName?: string;
  className?: string;
  iqGradient?: boolean;
}

export const KitchenIQLogo: React.FC<LogoProps> = ({
  markSize = 32,
  variant = 'default',
  wordmarkClassName = 'text-[18px]',
  className = '',
  iqGradient = true,
}) => {
  const isMono = variant === 'mono';
  const isDark = variant === 'dark';

  const kitchenColor = isMono ? 'currentColor' : isDark ? '#fbf3e8' : '#3b2415';

  return (
    <div className={`kiq-logo-lockup inline-flex items-center gap-[10px] select-none ${className}`}>
      <KitchenIQLogoMark size={markSize} variant={variant} />
      <span
        className={`font-semibold tracking-[-0.02em] whitespace-nowrap leading-none flex items-center ${wordmarkClassName}`}
        style={{ fontFamily: "'Outfit', var(--font-sans)" }}
      >
        <span style={{ color: kitchenColor, fontWeight: 700 }}>Kitchen</span>
        {iqGradient && !isMono ? (
          <span
            style={{
              fontWeight: 800,
              background: isDark
                ? 'linear-gradient(135deg, #f5af65 0%, #c9843f 100%)'
                : 'linear-gradient(135deg, #c9843f 0%, #7c4d2e 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              marginLeft: '1px',
            }}
          >
            IQ
          </span>
        ) : (
          <span style={{ color: isMono ? 'currentColor' : '#85553C', fontWeight: 800 }}>IQ</span>
        )}
      </span>
    </div>
  );
};

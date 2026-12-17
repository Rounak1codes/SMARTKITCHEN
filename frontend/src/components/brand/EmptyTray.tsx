import React from 'react';

/** A small store-room tray with empty, dashed cells. Used on 403/404 and empty states. */
export const EmptyTray: React.FC<{ locked?: boolean; className?: string }> = ({ locked = false, className = '' }) => (
  <svg viewBox="0 0 220 120" className={className} role="img" aria-hidden="true">
    <rect x="4" y="10" width="212" height="104" rx="16" fill="#EFE5D6" />
    {Array.from({ length: 12 }).map((_, i) => {
      const x = 16 + (i % 6) * 33;
      const y = 22 + Math.floor(i / 6) * 46;
      const filled = !locked && (i === 1 || i === 8);
      return (
        <g key={i} style={{ animation: `fc-rise 520ms cubic-bezier(0.16,1,0.3,1) ${i * 35}ms both` }}>
          <rect
            x={x}
            y={y}
            width="27"
            height="38"
            rx="6"
            fill={filled ? '#FCF8F1' : 'none'}
            stroke={filled ? 'none' : '#C9B69C'}
            strokeDasharray={filled ? undefined : '3 3'}
          />
          {filled && <rect x={x} y={y + 38 - 14} width="27" height="14" rx="4" fill={i === 1 ? '#BF9677' : '#7A5137'} />}
        </g>
      );
    })}
    {locked && (
      <g transform="translate(92 34)">
        <rect x="0" y="16" width="36" height="28" rx="7" fill="#5C3B26" />
        <path d="M8 16v-5a10 10 0 0 1 20 0v5" fill="none" stroke="#5C3B26" strokeWidth="5" strokeLinecap="round" />
        <circle cx="18" cy="30" r="4" fill="#FBF5EA" />
      </g>
    )}
  </svg>
);

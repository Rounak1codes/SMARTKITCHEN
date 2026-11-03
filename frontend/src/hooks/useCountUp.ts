import { useState, useEffect } from 'react';

/**
 * Animated counter hook that smoothly interpolates numbers from 0 to target.
 * Respects prefers-reduced-motion: if reduced motion is requested, returns target immediately.
 */
export function useCountUp(
  target: number | string | undefined | null,
  durationMs: number = 500
): string {
  const [displayValue, setDisplayValue] = useState<string>(() => {
    return target !== undefined && target !== null ? String(target) : '';
  });

  useEffect(() => {
    if (target === undefined || target === null) {
      setDisplayValue('');
      return;
    }

    const strTarget = String(target).trim();
    // Check if user prefers reduced motion
    const prefersReducedMotion = 
      typeof window !== 'undefined' && 
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setDisplayValue(strTarget);
      return;
    }

    // Try to extract prefix, numeric value, and suffix
    // Matches e.g. "₹3,58,300", "93.9%", "42 kg", "15"
    const match = strTarget.match(/^([^\d.-]*)([\d,]+(?:\.\d+)?)(.*)$/);
    if (!match) {
      setDisplayValue(strTarget);
      return;
    }

    const prefix = match[1];
    const numStr = match[2].replace(/,/g, '');
    const suffix = match[3];
    const targetNum = parseFloat(numStr);

    if (isNaN(targetNum)) {
      setDisplayValue(strTarget);
      return;
    }

    const hasDecimal = match[2].includes('.');
    const decimalPlaces = hasDecimal ? match[2].split('.')[1].length : 0;
    const hasCommas = match[2].includes(',');

    let startTime: number | null = null;
    let animFrameId: number;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / durationMs);

      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = targetNum * eased;

      let formattedNum = hasDecimal 
        ? current.toFixed(decimalPlaces) 
        : Math.round(current).toString();

      if (hasCommas) {
        // Format with Indian grouping if currency prefix, else standard
        if (prefix.includes('₹')) {
          const parts = formattedNum.split('.');
          const intPart = parseInt(parts[0], 10) || 0;
          formattedNum = intPart.toLocaleString('en-IN') + (parts[1] ? '.' + parts[1] : '');
        } else {
          const parts = formattedNum.split('.');
          const intPart = parseInt(parts[0], 10) || 0;
          formattedNum = intPart.toLocaleString('en-IN') + (parts[1] ? '.' + parts[1] : '');
        }
      }

      setDisplayValue(`${prefix}${formattedNum}${suffix}`);

      if (progress < 1) {
        animFrameId = requestAnimationFrame(animate);
      } else {
        setDisplayValue(strTarget);
      }
    };

    animFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameId);
    };
  }, [target, durationMs]);

  return displayValue;
}


import { useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface RollingNumberProps {
  value: number;
  durationMs?: number;
  format: (val: number) => string;
  className?: string;
}

export function RollingNumber({
  value,
  durationMs = 850,
  format,
  className = '',
}: RollingNumberProps) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState<number>(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced || durationMs <= 0) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const from = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, prefersReduced]);

  return <span className={`font-mono-num ${className}`}>{format(display)}</span>;
}

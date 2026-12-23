import { useEffect, useRef, useState } from 'react';

interface CountUpNumberProps {
  value: number;
}

/**
 * One-time numeric roll-up used exclusively in the Home overview strip.
 * Respects prefers-reduced-motion and snaps cleanly on subsequent live updates.
 */
export function CountUpNumber({ value }: CountUpNumberProps) {
  const [display, setDisplay] = useState(value);
  const animatedOnceRef = useRef(false);

  useEffect(() => {
    if (animatedOnceRef.current) {
      setDisplay(value);
      return;
    }
    animatedOnceRef.current = true;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || value <= 0) {
      setDisplay(value);
      return;
    }

    let frameId = 0;
    const durationMs = 450;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - (1 - progress) ** 3;
      setDisplay(Math.round(eased * value));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return <>{display}</>;
}

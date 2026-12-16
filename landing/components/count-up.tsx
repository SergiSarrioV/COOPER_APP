'use client';

/*
 * COOPER — Landing · CountUp
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 *
 * Animates a number to its target the first time it scrolls into view.
 * Formats with Spanish locale (1.240,50). Respects prefers-reduced-motion.
 */
import { useEffect, useRef, useState } from 'react';

type CountUpProps = {
  to: number;
  decimals?: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
  className?: string;
};

const fmt = (n: number, decimals: number, locale: string) =>
  n.toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

export function CountUp({
  to,
  decimals = 0,
  duration = 1600,
  prefix = '',
  suffix = '',
  locale = 'en-US',
  className,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting || started.current) return;
        started.current = true;
        io.disconnect();

        if (reduce) {
          setValue(to);
          return;
        }

        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          // easeOutExpo — snappy finish
          const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
          setValue(to * eased);
          if (t < 1) requestAnimationFrame(tick);
          else setValue(to);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [to, duration]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {fmt(value, decimals, locale)}
      {suffix}
    </span>
  );
}

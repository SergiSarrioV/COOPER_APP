'use client';

/*
 * COOPER — Landing · Reveal-on-scroll
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 *
 * Lightweight IntersectionObserver wrapper — no animation library.
 * Adds [data-reveal] and flips it to "shown" once the element enters view.
 */
import { useEffect, useRef, type ElementType, type ReactNode } from 'react';

type RevealProps = {
  children: ReactNode;
  as?: ElementType;
  delay?: number;
  className?: string;
  once?: boolean;
};

export function Reveal({
  children,
  as: Tag = 'div',
  delay = 0,
  className,
  once = true,
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-reveal', 'shown');
            if (once) io.unobserve(entry.target);
          } else if (!once) {
            entry.target.setAttribute('data-reveal', '');
          }
        }
      },
      { threshold: 0.16, rootMargin: '0px 0px -8% 0px' },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [once]);

  return (
    <Tag
      ref={ref}
      data-reveal=""
      className={className}
      style={{ '--reveal-delay': `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}

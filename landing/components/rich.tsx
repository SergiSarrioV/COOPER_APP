/*
 * COOPER — Landing · Rich-text renderers for i18n segments
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import type { CSSProperties } from 'react';
import type { Seg } from '@/lib/i18n/dictionaries';

/** A headline where any segment can carry the orange gradient accent. */
export function Headline({
  segments,
  className = '',
  style,
}: {
  segments: Seg[];
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <h2 className={`headline ${className}`} style={style}>
      {segments.map((s, i) =>
        s.accent ? (
          <span key={i} className="grad-accent">
            {s.t}
          </span>
        ) : (
          <span key={i}>{s.t}</span>
        ),
      )}
    </h2>
  );
}

/** Inline rich text (used for the hero lead): bold runs stand out in warm-white. */
export function RichText({ segments }: { segments: Seg[] }) {
  return (
    <>
      {segments.map((s, i) =>
        s.bold ? (
          <b key={i} style={{ color: 'var(--color-warm-white)' }}>
            {s.t}
          </b>
        ) : (
          <span key={i}>{s.t}</span>
        ),
      )}
    </>
  );
}

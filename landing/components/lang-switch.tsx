'use client';

/*
 * COOPER — Landing · Language switch (EN ↔ ES)
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 *
 * English lives at `/`, Spanish at `/es` — separate root layouts, so switching
 * is a full navigation (correct <html lang> per locale). Preserves the section.
 */
import { useEffect, useState } from 'react';
import { locales, localePath, type Lang } from '@/lib/i18n/dictionaries';
import { withBase } from '@/lib/site';
import { Globe } from './icons';

export function LangSwitch({
  current,
  label,
  paths,
}: {
  current: Lang;
  label: string;
  /** Explicit target per locale (legal pages). Defaults to the landing pages. */
  paths?: Record<Lang, string>;
}) {
  const [hash, setHash] = useState('');
  useEffect(() => {
    // Only the landing has sections worth preserving across a locale switch.
    if (!paths) setHash(window.location.hash);
  }, [paths]);

  return (
    <div className="lang-switch" role="group" aria-label={label}>
      <Globe style={{ width: 15, height: 15, opacity: 0.6 }} />
      {locales.map((l) => (
        <a
          key={l}
          href={withBase(paths ? paths[l] : `${localePath(l) || '/'}${hash}`)}
          className={l === current ? 'is-active' : ''}
          aria-current={l === current ? 'true' : undefined}
          hrefLang={l}
        >
          {l.toUpperCase()}
        </a>
      ))}
    </div>
  );
}

'use client';

/*
 * COOPER — Landing · Navigation
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import { useEffect, useState } from 'react';
import { Logo, Arrow } from './icons';
import { LangSwitch } from './lang-switch';
import type { Dict, Lang } from '@/lib/i18n/dictionaries';

export function Nav({ t, lang }: { t: Dict['nav']; lang: Lang }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The open mobile menu (nav-sheet) lives inside this header, so the header
  // must be opaque while it is open — otherwise, at the top of the page (before
  // any scroll) its transparent background lets the sheet links overlap the hero.
  const solid = scrolled || open;

  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        transition: 'background .3s ease, border-color .3s ease, backdrop-filter .3s',
        background: open ? 'rgba(0,0,0,0.94)' : scrolled ? 'rgba(0,0,0,0.72)' : 'transparent',
        backdropFilter: solid ? 'saturate(160%) blur(16px)' : 'none',
        WebkitBackdropFilter: solid ? 'saturate(160%) blur(16px)' : 'none',
        borderBottom: `1px solid ${solid ? 'var(--hairline)' : 'transparent'}`,
      }}
    >
      <nav
        className="shell"
        style={{ display: 'flex', alignItems: 'center', gap: '1rem', height: 68 }}
        aria-label={lang === 'es' ? 'Principal' : 'Main'}
      >
        <a href="#top" style={{ display: 'flex', alignItems: 'center', gap: 9, fontFamily: 'var(--font-rounded)', fontWeight: 800, fontSize: '1.2rem', letterSpacing: '-0.01em' }}>
          <Logo />
          COOPER
        </a>

        <ul
          style={{ display: 'flex', gap: '1.6rem', marginLeft: 'auto', listStyle: 'none', padding: 0, fontSize: '0.94rem', fontWeight: 600 }}
          className="nav-desktop"
        >
          {t.links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="nav-link">
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="nav-lang">
          <LangSwitch current={lang} label={t.cta} />
        </div>

        <a href="#descargar" className="btn btn--primary nav-cta" style={{ minHeight: 44, padding: '0 1.1rem' }}>
          {t.cta} <Arrow style={{ width: 18, height: 18 }} />
        </a>

        <button
          type="button"
          aria-label={open ? t.menuClose : t.menuOpen}
          aria-expanded={open}
          className="nav-burger"
          onClick={() => setOpen((v) => !v)}
        >
          <span data-open={open} />
          <span data-open={open} />
          <span data-open={open} />
        </button>
      </nav>

      {open && (
        <div className="nav-sheet shell" onClick={() => setOpen(false)}>
          {t.links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginTop: 8 }}>
            <LangSwitch current={lang} label={t.cta} />
            <a href="#descargar" className="btn btn--primary" style={{ flex: 1 }}>
              {t.ctaFull}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

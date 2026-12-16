'use client';

/*
 * COOPER — Landing · Light / Dark showcase
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import { useState } from 'react';
import { Reveal } from './reveal';
import { Headline } from './rich';
import { Phone, DashboardScreen } from './screens';
import { Sun, Moon } from './icons';
import type { Dict } from '@/lib/i18n/dictionaries';

export function ThemeShowcase({ t }: { t: Dict }) {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  return (
    <section className="section">
      <div className="shell ts-grid">
        <Reveal>
          <span className="eyebrow">{t.theme.eyebrow}</span>
          <Headline segments={t.theme.title} style={{ maxWidth: '15ch' }} />
          <p className="lede" style={{ marginTop: '0.9rem' }}>
            {t.theme.lead}
          </p>

          <div className="ts-toggle" role="tablist" aria-label={t.theme.toggleAria} style={{ marginTop: '1.5rem' }}>
            <button
              type="button"
              role="tab"
              aria-selected={theme === 'dark'}
              className={theme === 'dark' ? 'is-active' : ''}
              onClick={() => setTheme('dark')}
            >
              <Moon style={{ width: 18, height: 18 }} /> {t.theme.dark}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={theme === 'light'}
              className={theme === 'light' ? 'is-active' : ''}
              onClick={() => setTheme('light')}
            >
              <Sun style={{ width: 18, height: 18 }} /> {t.theme.light}
            </button>
          </div>
        </Reveal>

        <Reveal delay={120} className="ts-stage">
          <div className="floaty">
            <Phone key={theme}>
              <DashboardScreen t={t.screens.dashboard} theme={theme} />
            </Phone>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

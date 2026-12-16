/*
 * COOPER — Landing · Hero
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import { Reveal } from './reveal';
import { Headline, RichText } from './rich';
import { Phone, DashboardScreen } from './screens';
import { AppStoreBadge } from './app-store-badge';
import { Bolt, Offline, FaceId, Shield, Arrow, Sparkle } from './icons';
import type { Dict, Lang } from '@/lib/i18n/dictionaries';

const BADGE_ICONS = [<Bolt key="1" />, <Offline key="2" />, <FaceId key="3" />, <Shield key="4" />];

export function Hero({ t, lang }: { t: Dict; lang: Lang }) {
  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  return (
    <section id="top" className="section" style={{ paddingTop: 'clamp(6.5rem, 12vw, 9rem)' }}>
      <div className="shell hero-grid">
        <div>
          <Reveal>
            <span className="badge badge--accent">
              <Sparkle /> {t.hero.eyebrow}
            </span>
          </Reveal>

          <Reveal delay={80}>
            <Headline segments={t.hero.title} style={{ maxWidth: '15ch' }} />
          </Reveal>

          <Reveal delay={160}>
            <p className="lede" style={{ marginTop: '1.1rem', maxWidth: '46ch' }}>
              <RichText segments={t.hero.lead} />
            </p>
          </Reveal>

          <Reveal delay={240}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginTop: '1.8rem' }}>
              <AppStoreBadge t={t.appStore} />
              <a href="#como" className="btn btn--ghost">
                {t.hero.ctaSecondary} <Arrow style={{ width: 18, height: 18 }} />
              </a>
            </div>
          </Reveal>

          <Reveal delay={320}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '1.8rem' }}>
              {t.hero.badges.map((label, i) => (
                <span className="badge" key={label}>
                  {BADGE_ICONS[i]}
                  {label}
                </span>
              ))}
            </div>
          </Reveal>
        </div>

        <Reveal delay={200} className="hero-stage">
          <div className="hero-phone floaty">
            <Phone live>
              <DashboardScreen t={t.screens.dashboard} theme="dark" live locale={locale} />
            </Phone>
          </div>

          <span className="hero-chip hero-chip--tl floaty-2">
            <b style={{ color: 'var(--color-good)' }}>{t.hero.chipAmount}</b> {t.hero.chipIncome}
          </span>
          <span className="hero-chip hero-chip--br floaty">
            {t.hero.chipLadder} <b>{t.hero.chipLevel}</b>
          </span>
          <span className="hero-halo" aria-hidden />
        </Reveal>
      </div>
    </section>
  );
}

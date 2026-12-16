/*
 * COOPER — Landing · Intro sections (marquee, pillars, how-it-works)
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import { Reveal } from './reveal';
import { Headline } from './rich';
import { Bolt, Shield, Globe, Ladder, Ledger, Chart } from './icons';
import type { Dict } from '@/lib/i18n/dictionaries';

/* ------------------------------ Marquee ------------------------------ */
export function TrustMarquee({ t }: { t: Dict }) {
  const items = t.marquee;
  return (
    <div
      style={{
        borderBlock: '1px solid var(--hairline)',
        paddingBlock: '1.1rem',
        overflow: 'hidden',
        maskImage: 'linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)',
        WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)',
      }}
      aria-hidden
    >
      <div className="marquee">
        {[...items, ...items].map((label, i) => (
          <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: '2.5rem', whiteSpace: 'nowrap', fontFamily: 'var(--font-rounded)', fontWeight: 700, fontSize: '1.05rem', color: 'var(--color-warm-mute)' }}>
            {label}
            <span style={{ width: 6, height: 6, borderRadius: 999, background: 'var(--color-accent)' }} />
          </span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------ Pillars ------------------------------ */
const PILLAR_ICONS = [<Bolt key="0" />, <Shield key="1" />, <Ladder key="2" />, <Globe key="3" />];

export function Pillars({ t }: { t: Dict }) {
  return (
    <section className="section" style={{ paddingTop: 'clamp(3rem, 6vw, 4.5rem)' }}>
      <div className="shell">
        <Reveal>
          <span className="eyebrow">{t.pillars.eyebrow}</span>
          <Headline segments={t.pillars.title} style={{ maxWidth: '18ch' }} />
        </Reveal>

        <div className="grid-4" style={{ marginTop: '2.5rem' }}>
          {t.pillars.items.map((p, i) => (
            <Reveal key={p.title} delay={i * 90}>
              <article className="card card--hover" style={{ height: '100%' }}>
                <div className="card__icon">{PILLAR_ICONS[i]}</div>
                <h3 style={{ margin: '0 0 0.5rem', fontFamily: 'var(--font-rounded)', fontWeight: 800, fontSize: '1.22rem' }}>
                  {p.title}
                </h3>
                <p style={{ margin: 0, color: 'var(--color-warm-mute)', fontSize: '0.96rem', lineHeight: 1.6 }}>
                  {p.text}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------- How it works ---------------------------- */
const STEP_ICONS = [<Ledger key="0" />, <Chart key="1" />, <Ladder key="2" />];

export function HowItWorks({ t }: { t: Dict }) {
  return (
    <section id="como" className="section">
      <div className="shell">
        <Reveal>
          <span className="eyebrow">{t.how.eyebrow}</span>
          <Headline segments={t.how.title} style={{ maxWidth: '16ch' }} />
        </Reveal>

        <div className="steps">
          {t.how.steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 120}>
              <article className="step">
                <span className="step__n font-rounded">{`0${i + 1}`}</span>
                <div className="card__icon">{STEP_ICONS[i]}</div>
                <h3 style={{ margin: '0 0 0.4rem', fontFamily: 'var(--font-rounded)', fontWeight: 800, fontSize: '1.35rem' }}>
                  {s.title}
                </h3>
                <p style={{ margin: 0, color: 'var(--color-warm-mute)', fontSize: '0.98rem', lineHeight: 1.6 }}>
                  {s.text}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

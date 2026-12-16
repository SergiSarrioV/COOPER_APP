/*
 * COOPER — Landing · Pricing (freemium: free app + COOPER Pro one-time IAP)
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import { Reveal } from './reveal';
import { Headline } from './rich';
import { AppStoreBadge } from './app-store-badge';
import { Check, Bolt, Sparkle } from './icons';
import type { Dict } from '@/lib/i18n/dictionaries';

function Included({ items }: { items: readonly string[] }) {
  return (
    <ul className="price-list">
      {items.map((item) => (
        <li key={item}>
          <span className="price-list__c">
            <Check />
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

export function Pricing({ t }: { t: Dict }) {
  const p = t.pricing;
  return (
    <section id="precio" className="section">
      <div className="shell">
        <Reveal>
          <span className="eyebrow">{p.eyebrow}</span>
          <Headline segments={p.title} style={{ maxWidth: '18ch' }} />
          <p className="lede" style={{ marginTop: '0.9rem' }}>
            {p.lead}
          </p>
        </Reveal>

        <div className="price-grid">
          <Reveal className="price-card price-card--free">
            <span className="price-card__flag price-card__flag--plain">
              <Bolt style={{ width: 15, height: 15 }} /> {p.freeFlag}
            </span>
            <div className="price-card__amounts">
              <span className="price-card__now font-rounded">{p.freePrice}</span>
            </div>
            <p style={{ color: 'var(--color-warm-mute)', margin: '0 0 1.3rem' }}>{p.freeNote}</p>

            <AppStoreBadge t={t.appStore} />

            <Included items={p.freeIncluded} />
          </Reveal>

          <Reveal delay={100} className="price-card">
            <span className="price-card__flag">
              <Sparkle style={{ width: 15, height: 15 }} /> {p.proFlag}
            </span>
            <div className="price-card__amounts">
              <span className="price-card__now font-rounded tnum">{p.proPrice}</span>
            </div>
            <p style={{ color: 'var(--color-warm-mute)', margin: '0 0 1.3rem' }}>{p.proNote}</p>

            <Included items={p.proIncluded} />
          </Reveal>

          <Reveal delay={160} className="price-compare">
            <h3 className="font-rounded" style={{ margin: '0 0 1rem', fontSize: '1.3rem', fontWeight: 800 }}>
              {p.compareTitle}
            </h3>
            <div className="cmp">
              <div className="cmp__row cmp__row--good">
                <span>{p.cooperLabel}</span>
                <b className="tnum">{p.cooperValue}</b>
              </div>
              <div className="cmp__bar cmp__bar--good" style={{ width: '6%' }} />
              <div className="cmp__row">
                <span>{p.rivalLabel}</span>
                <b className="tnum">{p.rivalValue}</b>
              </div>
              <div className="cmp__bar" style={{ width: '100%' }} />
            </div>
            <p style={{ color: 'var(--color-warm-mute)', marginTop: '1.2rem', lineHeight: 1.6, fontSize: '0.96rem' }}>
              {p.compareNote}
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

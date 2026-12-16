'use client';

/*
 * COOPER — Landing · La Escalera / The Ladder (interactive showcase)
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import { useState } from 'react';
import { Reveal } from './reveal';
import { Headline } from './rich';
import { Coins, Ladder, Sparkle, Check } from './icons';
import type { Dict } from '@/lib/i18n/dictionaries';

const CARD_ICONS = [<Coins key="0" />, <Sparkle key="1" />];

export function Escalera({ t }: { t: Dict }) {
  const e = t.escalera;
  const [active, setActive] = useState(2); // → Level 3
  const lvl = e.levels[active];

  return (
    <section id="escalera" className="section">
      <div className="shell">
        <Reveal>
          <span className="eyebrow">
            <Ladder /> {e.eyebrow}
          </span>
          <Headline segments={e.title} style={{ maxWidth: '17ch' }} />
          <p className="lede" style={{ marginTop: '0.9rem', maxWidth: '52ch' }}>
            {e.lead}
          </p>
        </Reveal>

        <div className="esc-grid">
          <Reveal className="esc-list">
            {e.levels.map((l, i) => {
              const state = i < active ? 'done' : i === active ? 'now' : 'lock';
              return (
                <button
                  key={l.title}
                  type="button"
                  className={`esc-step esc-step--${state}`}
                  aria-pressed={i === active}
                  onClick={() => setActive(i)}
                >
                  <span className="esc-step__n font-rounded">{i + 1}</span>
                  <span className="esc-step__t">{l.title}</span>
                  {state === 'done' ? (
                    <span className="esc-step__c">
                      <Check />
                    </span>
                  ) : (
                    <span className="esc-step__tag">{l.tag}</span>
                  )}
                </button>
              );
            })}
          </Reveal>

          <Reveal delay={100} className="esc-detail">
            <div className="esc-detail__head">
              <span className="esc-detail__badge font-rounded">
                {e.detailBadge} {active + 1}
              </span>
              <h3 className="font-rounded" style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800 }}>
                {lvl.title}
              </h3>
            </div>
            <p style={{ color: 'var(--color-warm-white)', lineHeight: 1.65, fontSize: '1.02rem' }}>
              {lvl.what}
            </p>
            <div className="esc-detail__cooper">
              <Sparkle style={{ width: 18, height: 18, color: 'var(--color-accent)', flex: 'none', marginTop: 2 }} />
              <span style={{ color: 'var(--color-warm-mute)', fontSize: '0.96rem', lineHeight: 1.55 }}>
                <b style={{ color: 'var(--color-warm-white)' }}>{e.cooperLabel}</b> {lvl.cooper}
              </span>
            </div>
          </Reveal>
        </div>

        <div className="grid-2" style={{ marginTop: '1.2rem' }}>
          {e.cards.map((c, i) => (
            <Reveal key={c.title} delay={i * 90}>
              <article className="card card--hover" style={{ height: '100%' }}>
                <div className="card__icon">{CARD_ICONS[i]}</div>
                <h3 style={{ margin: '0 0 0.4rem', fontFamily: 'var(--font-rounded)', fontWeight: 800, fontSize: '1.2rem' }}>
                  {c.title}
                </h3>
                <p style={{ margin: 0, color: 'var(--color-warm-mute)', lineHeight: 1.6 }}>
                  {c.text}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/*
 * COOPER — Landing · Privacy
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import { Reveal } from './reveal';
import { Headline } from './rich';
import { Shield, FaceId, Offline, Lock, Check, Import } from './icons';
import type { Dict } from '@/lib/i18n/dictionaries';

const POINT_ICONS = [
  <Offline key="0" />,
  <Shield key="1" />,
  <Lock key="2" />,
  <FaceId key="3" />,
  <Import key="4" />,
  <Check key="5" />,
];

export function Privacy({ t }: { t: Dict }) {
  const p = t.privacy;
  return (
    <section id="privacidad" className="section">
      <div className="shell">
        <div className="priv-grid">
          <Reveal>
            <span className="eyebrow">
              <Shield /> {p.eyebrow}
            </span>
            <Headline segments={p.title} style={{ maxWidth: '14ch' }} />
            <p className="lede" style={{ marginTop: '0.9rem' }}>
              {p.lead}
            </p>

            <div className="priv-seal">
              <div className="priv-seal__icon">
                <Lock />
              </div>
              <div>
                <b className="font-rounded" style={{ fontSize: '1.05rem' }}>{p.sealTitle}</b>
                <div style={{ color: 'var(--color-warm-mute)', fontSize: '0.88rem' }}>{p.sealSub}</div>
              </div>
            </div>
          </Reveal>

          <div className="priv-list">
            {p.points.map((point, i) => (
              <Reveal key={point.t} delay={i * 70}>
                <div className="priv-item">
                  <span className="priv-item__ico">{POINT_ICONS[i]}</span>
                  <div>
                    <b style={{ fontFamily: 'var(--font-rounded)', fontSize: '1.02rem' }}>{point.t}</b>
                    <p style={{ margin: '0.2rem 0 0', color: 'var(--color-warm-mute)', fontSize: '0.92rem', lineHeight: 1.5 }}>
                      {point.s}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

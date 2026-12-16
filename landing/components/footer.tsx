/*
 * COOPER — Landing · Footer
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import { Logo, Instagram } from './icons';
import { LangSwitch } from './lang-switch';
import { withBase, SOCIAL_LINKS, type SocialId } from '@/lib/site';
import type { Dict, Lang } from '@/lib/i18n/dictionaries';

/** id → icon. Add an entry here when a network is added to SOCIAL_LINKS. */
const SOCIAL_ICON: Record<SocialId, typeof Instagram> = { instagram: Instagram };

export function Footer({
  t,
  lang,
  homeHref = '#top',
  langPaths,
}: {
  t: Dict;
  lang: Lang;
  /** '#top' on the landing; the landing URL when the footer sits on a doc page. */
  homeHref?: string;
  langPaths?: Record<Lang, string>;
}) {
  const f = t.footer;
  return (
    <footer style={{ borderTop: '1px solid var(--hairline)', paddingBlock: '3.5rem 2.5rem' }}>
      <div className="shell foot-grid">
        <div>
          <a href={withBase(homeHref)} style={{ display: 'inline-flex', alignItems: 'center', gap: 9, fontFamily: 'var(--font-rounded)', fontWeight: 800, fontSize: '1.25rem' }}>
            <Logo />
            COOPER
          </a>
          <p style={{ color: 'var(--color-warm-mute)', maxWidth: '34ch', marginTop: '0.9rem', lineHeight: 1.6 }}>
            {f.tagline}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginTop: '1.1rem', flexWrap: 'wrap' }}>
            <span className="badge">{f.madeIn}</span>
            <LangSwitch current={lang} label={f.langLabel} paths={langPaths} />
          </div>

          {SOCIAL_LINKS.length > 0 && (
            <ul className="foot-social" aria-label={f.social.label}>
              {SOCIAL_LINKS.map(({ id, href }) => {
                const Icon = SOCIAL_ICON[id];
                return (
                  <li key={id}>
                    <a href={href} className="soc" target="_blank" rel="me noopener" aria-label={f.social[id]}>
                      <Icon />
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {f.cols.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h3 className="foot-title">{col.title}</h3>
            <ul className="foot-list">
              {col.links.map((link) => (
                <li key={link.label}>
                  <a href={withBase(link.href)}>{link.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="shell foot-bottom">
        <p style={{ margin: 0 }}>{f.copyright}</p>
        <p style={{ margin: 0, color: 'var(--color-warm-mute)' }}>{f.trademark}</p>
      </div>
    </footer>
  );
}

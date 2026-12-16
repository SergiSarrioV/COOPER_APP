/*
 * COOPER — Landing · Legal document page (privacy · terms · legal notice)
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 *
 * One renderer for the three documents: the copy lives entirely in the
 * dictionaries, so both languages stay structurally identical.
 */
import { Footer } from './footer';
import { LangSwitch } from './lang-switch';
import { Logo, Arrow } from './icons';
import { OWNER, CONTACT_EMAIL, withBase } from '@/lib/site';
import {
  LEGAL_PATHS,
  legalPath,
  localePath,
  type Dict,
  type Lang,
  type LegalDoc,
} from '@/lib/i18n/dictionaries';

const DOCS: LegalDoc[] = ['privacy', 'terms', 'notice'];

export function LegalDocPage({ t, lang, doc }: { t: Dict; lang: Lang; doc: LegalDoc }) {
  const l = t.legal;
  const d = l[doc];
  const home = localePath(lang) || '/';
  const langPaths = LEGAL_PATHS[doc];

  const identity: { label: string; value: string }[] = [
    { label: l.labels.owner, value: OWNER.name },
    { label: l.labels.taxId, value: OWNER.taxId },
    { label: l.labels.address, value: OWNER.address },
    { label: l.labels.country, value: OWNER.country },
    { label: l.labels.email, value: CONTACT_EMAIL },
  ].filter((row) => row.value !== '');

  return (
    <>
      <header className="doc-bar">
        <div className="shell doc-bar__inner">
          <a href={withBase(home)} className="doc-bar__home">
            <Logo />
            COOPER
          </a>
          <div className="doc-bar__side">
            <a href={withBase(home)} className="doc-back">
              <Arrow style={{ width: 16, height: 16, transform: 'rotate(180deg)' }} />
              {l.back}
            </a>
            <LangSwitch current={lang} label={t.footer.langLabel} paths={langPaths} />
          </div>
        </div>
      </header>

      <main className="shell doc">
        <p className="doc__updated">
          {l.updatedLabel}: {l.updated}
        </p>
        <h1 className="doc__title font-rounded">{d.title}</h1>
        <p className="doc__summary">{d.summary}</p>

        {doc === 'notice' && identity.length > 0 && (
          <section className="doc-identity">
            <h2 className="doc-identity__title">{l.identityTitle}</h2>
            <dl className="doc-identity__list">
              {identity.map((row) => (
                <div key={row.label} className="doc-identity__row">
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {d.sections.map((s) => (
          <section key={s.h} className="doc__section">
            <h2>{s.h}</h2>
            {s.p.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {s.list.length > 0 && (
              <ul>
                {s.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            {s.tail.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </section>
        ))}

        <section className="doc__section">
          <h2>{l.contactTitle}</h2>
          <p>
            {l.contactLead}{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="doc__link">
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>

        <nav className="doc-others" aria-label={l.otherDocs}>
          <h2 className="doc-others__title">{l.otherDocs}</h2>
          <ul>
            {DOCS.filter((other) => other !== doc).map((other) => (
              <li key={other}>
                <a href={withBase(legalPath(other, lang))}>{l[other].title}</a>
              </li>
            ))}
          </ul>
        </nav>
      </main>

      <Footer t={t} lang={lang} homeHref={home} langPaths={langPaths} />
    </>
  );
}

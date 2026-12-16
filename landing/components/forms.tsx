'use client';

/*
 * COOPER — Landing · Forms (suggestions + launch notify)
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 *
 * No backend. Submissions go to your inbox via a free form relay (Formspree /
 * Web3Forms). Set NEXT_PUBLIC_FORMSPREE_ID to your form id; without it, the
 * form gracefully falls back to a prefilled mailto: to CONTACT_EMAIL.
 *
 * Both values live in lib/site.ts, so the destination inbox is a deploy-time
 * variable rather than a code edit.
 */
import { useState, type FormEvent } from 'react';
import { Reveal } from './reveal';
import { Headline } from './rich';
import { AppStoreBadge } from './app-store-badge';
import { Arrow, Check, Sparkle, Bell } from './icons';
import { APP_STORE_URL, CONTACT_EMAIL, FORM_ENDPOINT as ENDPOINT } from '@/lib/site';
import type { Dict } from '@/lib/i18n/dictionaries';

type Status = 'idle' | 'sending' | 'ok' | 'error';

async function relay(payload: Record<string, string>): Promise<boolean> {
  if (!ENDPOINT) {
    const subject = encodeURIComponent(payload._subject || 'Message for COOPER');
    const body = encodeURIComponent(
      Object.entries(payload)
        .filter(([k]) => !k.startsWith('_'))
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n'),
    );
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    return true;
  }
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.ok;
}

/* --------------------------- Suggestions ----------------------------- */
export function Suggestions({ t }: { t: Dict }) {
  const s = t.suggestions;
  const [status, setStatus] = useState<Status>('idle');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const idea = String(data.get('idea') || '').trim();
    if (!idea) return;

    setStatus('sending');
    try {
      const ok = await relay({
        _subject: 'Suggestion for COOPER',
        name: String(data.get('nombre') || 'Anonymous'),
        email: String(data.get('email') || 'no email'),
        idea,
      });
      setStatus(ok ? 'ok' : 'error');
      if (ok) form.reset();
    } catch {
      setStatus('error');
    }
  }

  return (
    <section id="sugerencias" className="section">
      <div className="shell sug-grid">
        <Reveal>
          <span className="eyebrow">
            <Sparkle /> {s.eyebrow}
          </span>
          <Headline segments={s.title} style={{ maxWidth: '15ch' }} />
          <p className="lede" style={{ marginTop: '0.9rem' }}>
            {s.lead}
          </p>
          <ul className="sug-notes">
            {s.notes.map((note) => (
              <li key={note}>
                <Check /> {note}
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={120}>
          {status === 'ok' ? (
            <div className="sug-card sug-done" role="status" aria-live="polite">
              <span className="sug-done__c">
                <Check />
              </span>
              <h3 className="font-rounded" style={{ margin: '0.8rem 0 0.3rem', fontSize: '1.4rem' }}>
                {s.doneTitle}
              </h3>
              <p style={{ color: 'var(--color-warm-mute)', margin: 0 }}>{s.doneText}</p>
              <button type="button" className="btn btn--ghost" style={{ marginTop: '1.2rem' }} onClick={() => setStatus('idle')}>
                {s.doneAgain}
              </button>
            </div>
          ) : (
            <form className="sug-card" onSubmit={onSubmit} noValidate>
              <div className="field-row">
                <label className="field">
                  <span>{s.nameLabel} <em>{s.optional}</em></span>
                  <input name="nombre" type="text" autoComplete="name" placeholder={s.namePh} />
                </label>
                <label className="field">
                  <span>{s.emailLabel} <em>{s.optional}</em></span>
                  <input name="email" type="email" autoComplete="email" placeholder={s.emailPh} />
                </label>
              </div>
              <label className="field">
                <span>{s.ideaLabel} <em aria-hidden>*</em></span>
                <textarea name="idea" required rows={5} placeholder={s.ideaPh} />
              </label>

              <button type="submit" className="btn btn--primary" disabled={status === 'sending'} style={{ width: '100%' }}>
                {status === 'sending' ? s.sending : (<>{s.submit} <Arrow style={{ width: 18, height: 18 }} /></>)}
              </button>

              {status === 'error' && (
                <p role="alert" style={{ color: 'var(--color-danger)', fontSize: '0.9rem', margin: '0.4rem 0 0' }}>
                  {s.errorMsg} {CONTACT_EMAIL}.
                </p>
              )}
              <p style={{ color: 'var(--color-warm-mute)', fontSize: '0.82rem', margin: '0.3rem 0 0' }}>
                {s.privacyNote} {CONTACT_EMAIL}{s.privacyNote2}
              </p>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------- Launch notify CTA ------------------------- */
export function FinalCta({ t }: { t: Dict }) {
  const c = t.finalCta;
  const [status, setStatus] = useState<Status>('idle');
  // Once the app is live there is no launch to wait for: the badge is the CTA.
  const live = Boolean(APP_STORE_URL);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = String(new FormData(form).get('email') || '').trim();
    if (!email) return;
    setStatus('sending');
    try {
      const ok = await relay({ _subject: 'COOPER launch notify', email, list: 'waitlist' });
      setStatus(ok ? 'ok' : 'error');
      if (ok) form.reset();
    } catch {
      setStatus('error');
    }
  }

  return (
    <section id="descargar" className="section">
      <div className="shell">
        <div className="cta-final">
          <span className="cta-glow" aria-hidden />
          <Reveal>
            <span className="badge badge--accent"><Bell /> {live ? c.badgeLive : c.badge}</span>
            <Headline segments={c.title} style={{ maxWidth: '18ch', marginInline: 'auto', textAlign: 'center' }} />
            <p className="lede" style={{ margin: '0.9rem auto 0', textAlign: 'center' }}>
              {live ? c.leadLive : c.lead}
            </p>
          </Reveal>

          <Reveal delay={120} className="cta-actions">
            <AppStoreBadge t={t.appStore} />
            {live ? null : status === 'ok' ? (
              <p className="cta-ok" role="status" aria-live="polite">
                <Check style={{ width: 18, height: 18 }} /> {c.notifyDone}
              </p>
            ) : (
              <form className="cta-form" onSubmit={onSubmit} noValidate>
                <label className="sr-only" htmlFor="cta-email">{c.srLabel}</label>
                <input id="cta-email" name="email" type="email" required placeholder={c.emailPh} autoComplete="email" />
                <button type="submit" className="btn btn--primary" disabled={status === 'sending'}>
                  {status === 'sending' ? c.sending : (<>{c.notify} <Arrow style={{ width: 18, height: 18 }} /></>)}
                </button>
              </form>
            )}
          </Reveal>
          {status === 'error' && (
            <p role="alert" style={{ color: 'var(--color-danger)', textAlign: 'center', marginTop: '0.6rem' }}>
              {c.errorMsg} {CONTACT_EMAIL}.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

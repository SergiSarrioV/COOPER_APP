/*
 * COOPER — Landing · Faithful app-screen recreations
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 *
 * These are NOT stock screenshots — they are rebuilt from the app's real
 * design tokens (src/constants/theme.ts) so they scale crisply and animate.
 * All copy comes from the i18n dictionary, so the mockups match the page locale.
 */
import type { ReactNode } from 'react';
import { CountUp } from './count-up';
import { Settings, Calendar, Wallet, Coins, Ledger, Check, Bolt } from './icons';
import type { Dict } from '@/lib/i18n/dictionaries';

type Theme = 'light' | 'dark';

export function Phone({
  children,
  live = false,
  className = '',
}: {
  children: ReactNode;
  live?: boolean;
  className?: string;
}) {
  return (
    <div className={`phone ${live ? 'phone--live' : ''} ${className}`}>
      <div className="phone__screen">
        <div className="phone__island" />
        {children}
      </div>
    </div>
  );
}

const Chevron = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M9 6l6 6-6 6" />
  </svg>
);

const ROW_ICONS = [<Wallet key="w" />, <Ledger key="l" />, <Coins key="c" />, <Bolt key="b" />];

/* ----------------------------- Dashboard ----------------------------- */
export function DashboardScreen({
  t,
  theme = 'dark',
  live = false,
  locale = 'en-US',
}: {
  t: Dict['screens']['dashboard'];
  theme?: Theme;
  live?: boolean;
  locale?: string;
}) {
  const legendColors = [
    'var(--color-chart-1)',
    'var(--color-chart-2)',
    'var(--color-chart-3)',
    'var(--color-chart-4)',
  ];
  return (
    <div className={`screen ${theme}`}>
      <div className="screen__top">
        <div className="screen__title">{t.title}</div>
        <div className="screen__dot">
          <Settings />
        </div>
      </div>

      <div className="a-card a-card--accent">
        <div className="a-label">{t.remainingLabel}</div>
        <div className="a-hero a-hero--lg tnum">
          {live ? <CountUp to={1240.5} decimals={2} suffix=" €" locale={locale} /> : t.amount}
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          <span className="a-chip">{t.budgetChip}</span>
          <span className="a-chip">{t.onTrackChip}</span>
        </div>
        <div className="a-track" style={{ marginTop: 9 }}>
          <div className="a-fill" style={{ ['--v' as string]: '68%' }} />
        </div>
      </div>

      <div className="a-duo">
        <div className="a-card">
          <div className="a-label">{t.income}</div>
          <div className="a-num" style={{ color: 'var(--color-good)' }}>
            {t.incomeVal}
          </div>
        </div>
        <div className="a-card">
          <div className="a-label">{t.expenses}</div>
          <div className="a-num">{t.expensesVal}</div>
        </div>
      </div>

      <div className="a-card">
        <div className="a-label" style={{ marginBottom: 8 }}>
          {t.shareTitle}
        </div>
        <div className="a-share">
          <span style={{ flex: 42, background: 'var(--color-chart-1)' }} />
          <span style={{ flex: 24, background: 'var(--color-chart-2)' }} />
          <span style={{ flex: 18, background: 'var(--color-chart-3)' }} />
          <span style={{ flex: 16, background: 'var(--color-chart-4)' }} />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', marginTop: 9 }}>
          {t.legend.map((label, i) => (
            <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10.5, color: 'var(--text2)' }}>
              <i style={{ width: 8, height: 8, borderRadius: 999, background: legendColors[i] }} />
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ----------------------------- Registro ------------------------------ */
export function RegistroScreen({
  t,
  theme = 'dark',
}: {
  t: Dict['screens']['registro'];
  theme?: Theme;
}) {
  return (
    <div className={`screen ${theme}`}>
      <div className="screen__top">
        <div className="screen__title">{t.title}</div>
        <div className="screen__dot">
          <Calendar />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 2 }}>
        {t.periods.map((p, i) => (
          <span
            key={p}
            className="a-chip"
            style={i === 0 ? { background: 'var(--color-accent)', color: 'var(--color-on-accent)' } : undefined}
          >
            {p}
          </span>
        ))}
      </div>

      <div className="a-label" style={{ marginTop: 4 }}>{t.today}</div>
      <div className="a-card" style={{ paddingBlock: 4 }}>
        {t.rows.map((r, i) => (
          <div className="a-row" key={r.t}>
            <span className="a-ico">{ROW_ICONS[i]}</span>
            <div className="a-row__main">
              <div className="a-row__t">{r.t}</div>
              <div className="a-row__s">{r.s}</div>
            </div>
            <div className={`a-amt a-amt--${r.amt.startsWith('+') ? 'in' : 'out'}`}>{r.amt}</div>
          </div>
        ))}
      </div>

      <div className="a-card a-card--accent" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 22, fontWeight: 800 }}>+</span>
        <div>
          <div style={{ fontSize: 13, fontWeight: 800 }}>{t.addTitle}</div>
          <div className="a-label">{t.addSub}</div>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------- Escalera ------------------------------ */
export function EscaleraScreen({
  t,
  theme = 'dark',
}: {
  t: Dict['screens']['escalera'];
  theme?: Theme;
}) {
  const states: ('done' | 'now' | 'lock')[] = ['done', 'done', 'now', 'lock', 'lock'];
  return (
    <div className={`screen ${theme}`}>
      <div className="screen__top">
        <div className="screen__title">{t.title}</div>
        <div className="screen__dot">
          <Settings />
        </div>
      </div>

      <div className="a-ring__wrap">
        <div className="a-ring" style={{ ['--p' as string]: 62 }} />
        <div className="a-ring__mid">
          <div>
            <b className="tnum">{t.pct}</b>
            <span>{t.levelOf}</span>
          </div>
        </div>
      </div>

      <div className="a-ladder">
        {t.steps.map((title, i) => {
          const state = states[i];
          return (
            <div
              key={title}
              className={`a-step ${state === 'now' ? 'a-step--now' : ''} ${state === 'done' ? 'a-step--done' : ''}`}
              style={state === 'lock' ? { opacity: 0.5 } : undefined}
            >
              <span className="a-step__n">{i + 1}</span>
              <span className="a-step__t">{title}</span>
              <span className="a-step__c">{state === 'done' ? <Check /> : null}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ----------------------------- Conversor ----------------------------- */
export function ConverterScreen({
  t,
  theme = 'dark',
}: {
  t: Dict['screens']['converter'];
  theme?: Theme;
}) {
  return (
    <div className={`screen ${theme}`}>
      <div className="screen__top">
        <div className="screen__title">{t.title}</div>
        <div className="screen__dot">
          <Coins />
        </div>
      </div>

      <div className="a-conv" style={{ marginTop: 6 }}>
        <div className="a-conv__row">
          <div className="a-conv__cur">
            <span className="a-conv__flag">🇪🇺</span> EUR
          </div>
          <div className="a-conv__val tnum">{t.eur}</div>
        </div>
        <div style={{ display: 'grid', placeItems: 'center' }}>
          <span style={{ width: 34, height: 34, borderRadius: 999, background: 'var(--color-accent)', color: 'var(--color-on-accent)', display: 'grid', placeItems: 'center', fontWeight: 800 }}>⇅</span>
        </div>
        <div className="a-conv__row">
          <div className="a-conv__cur">
            <span className="a-conv__flag">🇺🇸</span> USD
          </div>
          <div className="a-conv__val tnum">{t.usd}</div>
        </div>
      </div>

      <div className="a-card" style={{ marginTop: 8 }}>
        <div className="a-label">{t.rateLabel}</div>
        <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>{t.rateVal}</div>
        <div className="a-label" style={{ marginTop: 4 }}>{t.rateNote}</div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
        {['EUR', 'USD', 'GBP', 'NOK', 'MXN', 'CHF'].map((c) => (
          <span key={c} className="a-chip">{c}</span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------ Ajustes ------------------------------ */
export function AjustesScreen({
  t,
  theme = 'dark',
}: {
  t: Dict['screens']['ajustes'];
  theme?: Theme;
}) {
  return (
    <div className={`screen ${theme}`}>
      <div className="screen__top">
        <div className="screen__title">{t.title}</div>
        <div className="screen__dot">
          <Settings />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
        <div className="a-set">
          <span className="a-ico"><Wallet /></span>
          <span className="a-set__t">{t.faceId}</span>
          <span className="a-switch" />
        </div>
        <div className="a-set">
          <span className="a-ico"><Ledger /></span>
          <span className="a-set__t">{t.backup}</span>
          <span style={{ color: 'var(--text2)' }}><Chevron /></span>
        </div>
        <div className="a-set">
          <span className="a-ico"><Coins /></span>
          <span className="a-set__t">{t.secondaryCurrency}</span>
          <span className="a-chip">USD</span>
        </div>
        <div className="a-set">
          <span className="a-ico"><Settings /></span>
          <span className="a-set__t">{t.theme}</span>
          <span className="a-chip">{t.themeVal}</span>
        </div>
        <div className="a-set">
          <span className="a-ico"><Calendar /></span>
          <span className="a-set__t">{t.reminder}</span>
          <span className="a-switch a-switch--off" />
        </div>
      </div>

      <div className="a-card a-card--accent" style={{ marginTop: 'auto' }}>
        <div style={{ fontSize: 13, fontWeight: 800 }}>{t.sealTitle}</div>
        <div className="a-label">{t.sealSub}</div>
      </div>
    </div>
  );
}

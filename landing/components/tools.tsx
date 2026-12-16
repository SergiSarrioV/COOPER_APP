/*
 * COOPER — Landing · Tools deep-dive
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 *
 * Every COOPER tool explained in detail, each with a faithful screen and a
 * step-by-step "how to use it". Copy comes from the i18n dictionary.
 */
import type { ReactNode } from 'react';
import { Reveal } from './reveal';
import { Headline } from './rich';
import {
  Phone,
  RegistroScreen,
  DashboardScreen,
  ConverterScreen,
  AjustesScreen,
} from './screens';
import {
  Chart,
  Coins,
  Widget,
  Wallet,
  Calendar,
  CheckList,
  Check,
  Bell,
  Lock,
  FaceId,
  Import,
  Globe,
  Sun,
  Ledger,
} from './icons';
import type { Dict } from '@/lib/i18n/dictionaries';

type ToolItem = Dict['tools']['items'][keyof Dict['tools']['items']];

const FEATURE_ICONS: Record<string, ReactNode[]> = {
  registro: [<Wallet key="0" />, <Calendar key="1" />, <Check key="2" />, <Ledger key="3" />],
  dashboard: [
    <Wallet key="0" />,
    <Chart key="1" />,
    <Chart key="2" />,
    <Calendar key="3" />,
    <CheckList key="4" />,
    <Coins key="5" />,
  ],
  conversor: [<Coins key="0" />, <Globe key="1" />, <Wallet key="2" />],
  ajustes: [<FaceId key="0" />, <Import key="1" />, <Bell key="2" />, <Sun key="3" />, <Lock key="4" />],
};

function ToolRow({
  id,
  item,
  visual,
  flip,
}: {
  id: string;
  item: ToolItem;
  visual: ReactNode;
  flip?: boolean;
}) {
  const icons = FEATURE_ICONS[id];
  return (
    <div id={id} className={`tool ${flip ? 'tool--flip' : ''}`}>
      <Reveal className="tool__visual">{visual}</Reveal>

      <Reveal delay={120} className="tool__body">
        <span className="eyebrow">{item.eyebrow}</span>
        <h3 className="tool__title">{item.title}</h3>
        <p style={{ color: 'var(--color-warm-mute)', fontSize: '1.03rem', lineHeight: 1.65, margin: '0.5rem 0 1.3rem' }}>
          {item.lead}
        </p>

        <ol className="howto">
          {item.steps.map((s, i) => (
            <li key={i}>
              <span className="howto__n font-rounded">{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1.3rem' }}>
          {item.features.map((f, i) => (
            <span className="badge" key={f}>
              {icons[i]}
              {f}
            </span>
          ))}
        </div>
      </Reveal>
    </div>
  );
}

function WidgetsBand({ t }: { t: Dict }) {
  const w = t.tools.widgets;
  const s = t.screens.widget;
  return (
    <div id="widgets" className="section" style={{ paddingBlock: '2.5rem 0' }}>
      <div className="shell">
        <div className="widgets-band">
          <Reveal className="widgets-copy">
            <span className="eyebrow">
              <Widget /> {w.eyebrow}
            </span>
            <h3 className="tool__title" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>
              {w.title}
            </h3>
            <p style={{ color: 'var(--color-warm-mute)', lineHeight: 1.65, margin: '0.5rem 0 1rem' }}>
              {w.lead}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span className="badge"><Wallet /> {w.features[0]}</span>
              <span className="badge"><Widget /> {w.features[1]}</span>
            </div>
          </Reveal>

          <Reveal delay={120} className="widgets-visual">
            <div className="wgrid">
              <div className="wg wg--sm">
                <div className="a-label">{s.left}</div>
                <div className="wg__hero tnum">{s.leftVal}</div>
                <div className="a-track" style={{ marginTop: 8 }}>
                  <div className="a-fill" style={{ ['--v' as string]: '68%' }} />
                </div>
              </div>
              <div className="wg wg--md">
                <div className="a-label">{s.ladder}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 6 }}>
                  <div className="a-ring" style={{ ['--p' as string]: 62, width: 64, height: 64, margin: 0 }} />
                  <div>
                    <div className="wg__hero tnum" style={{ fontSize: 22 }}>{s.level}</div>
                    <div className="a-label">{s.sub}</div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}

export function Tools({ t }: { t: Dict }) {
  const items = t.tools.items;
  return (
    <section id="herramientas" className="section">
      <div className="shell">
        <Reveal>
          <span className="eyebrow">{t.tools.eyebrow}</span>
          <Headline segments={t.tools.title} style={{ maxWidth: '20ch' }} />
          <p className="lede" style={{ marginTop: '0.9rem' }}>
            {t.tools.lead}
          </p>
        </Reveal>
      </div>

      <div className="shell" style={{ marginTop: '1rem' }}>
        <ToolRow id="registro" item={items.registro} visual={<Phone><RegistroScreen t={t.screens.registro} /></Phone>} />
        <ToolRow id="dashboard" item={items.dashboard} visual={<Phone><DashboardScreen t={t.screens.dashboard} /></Phone>} flip />
        <ToolRow id="conversor" item={items.conversor} visual={<Phone><ConverterScreen t={t.screens.converter} /></Phone>} />
        <ToolRow id="ajustes" item={items.ajustes} visual={<Phone><AjustesScreen t={t.screens.ajustes} /></Phone>} flip />
      </div>

      <WidgetsBand t={t} />
    </section>
  );
}

/*
 * COOPER — Landing · App Store badge
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 *
 * COOPER is live, so APP_STORE_URL now defaults to the real listing and the
 * badge reads "Download on the App Store" pointing at it. If APP_STORE_URL is
 * ever emptied, the badge falls back to "Coming soon" and the notify-me capture.
 */
import { Apple } from './icons';
import { APP_STORE_URL } from '@/lib/site';
import type { Dict } from '@/lib/i18n/dictionaries';

export function AppStoreBadge({
  t,
  href = APP_STORE_URL || '#descargar',
  soon = !APP_STORE_URL,
}: {
  t: Dict['appStore'];
  href?: string;
  soon?: boolean;
}) {
  const external = href.startsWith('http');
  return (
    <a
      href={href}
      className="asb"
      aria-label={soon ? t.soonAria : t.liveAria}
      {...(external ? { target: '_blank', rel: 'noopener' } : null)}
    >
      <Apple style={{ width: 26, height: 26 }} />
      <span className="asb__txt">
        <small>{soon ? t.soonLine : t.liveLine}</small>
        <b>{t.store}</b>
      </span>
      {soon && <span className="asb__flag">{t.flag}</span>}
    </a>
  );
}

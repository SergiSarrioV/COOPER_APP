/*
 * COOPER — Landing · English root layout (served at /)
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import '../globals.css';
import { buildMetadata } from '@/lib/metadata';

export const metadata = buildMetadata('en');
export { viewport } from '@/lib/metadata';

export default function EnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* Without JS, reveal-on-scroll would hide everything — force it visible. */}
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}

/*
 * COOPER — Landing · Spanish root layout (served at /es)
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import '../globals.css';
import { buildMetadata } from '@/lib/metadata';

export const metadata = buildMetadata('es');
export { viewport } from '@/lib/metadata';

export default function EsRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        {/* Sin JS, el reveal-on-scroll ocultaría todo — forzamos que se vea. */}
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}

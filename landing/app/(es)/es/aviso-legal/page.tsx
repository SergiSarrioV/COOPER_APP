/*
 * COOPER — Landing · Aviso legal, español (/es/aviso-legal)
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import { LegalDocPage } from '@/components/legal-doc';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { buildDocMetadata } from '@/lib/metadata';

export const metadata = buildDocMetadata('es', 'notice');

export default function Page() {
  return <LegalDocPage t={getDictionary('es')} lang="es" doc="notice" />;
}

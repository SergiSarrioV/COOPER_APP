/*
 * COOPER — Landing · Terms of Use, English (/terms)
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import { LegalDocPage } from '@/components/legal-doc';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { buildDocMetadata } from '@/lib/metadata';

export const metadata = buildDocMetadata('en', 'terms');

export default function Page() {
  return <LegalDocPage t={getDictionary('en')} lang="en" doc="terms" />;
}
